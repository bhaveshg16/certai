import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Octokit } from '@octokit/rest';
import { createAppAuth } from '@octokit/auth-app';

async function processRepositoryEvent(payload: any, eventType: string) {
  try {
    const repository = payload.repository;
    const installation = payload.installation;
    
    if (!repository || !installation) {
      console.log('Missing repository or installation data in payload');
      return;
    }

    const owner = repository.owner.login;
    const repo = repository.name;
    const installationId = installation.id;
    
    // Determine the commit SHA based on event type
    let commitSha: string;
    if (eventType === 'push') {
      commitSha = payload.after;
    } else if (eventType === 'pull_request') {
      commitSha = payload.pull_request.head.sha;
    } else if (eventType === 'installation_repositories') {
      // For installation_repositories events, we can't fetch a specific commit
      // as they don't contain commit information. Skip repository fetching.
      console.log(`Installation repositories event - skipping repository fetch (no commit SHA available)`);
      return;
    } else {
      console.log(`Unsupported event type for repo fetching: ${eventType}`);
      return;
    }

    console.log(`\n🔄 Processing ${eventType} event for ${owner}/${repo} at commit ${commitSha}`);

    // Generate GitHub App installation token
    const appId = process.env.GITHUB_APP_ID;
    const privateKeyPath = process.env.GITHUB_APP_PRIVATE_KEY_PATH;

    if (!appId || !privateKeyPath) {
      console.error('❌ Missing GitHub App configuration (GITHUB_APP_ID or GITHUB_APP_PRIVATE_KEY_PATH)');
      return;
    }

    // Read the private key
    const privateKeyFullPath = path.resolve(privateKeyPath);
    if (!fs.existsSync(privateKeyFullPath)) {
      console.error(`❌ Private key file not found: ${privateKeyFullPath}`);
      return;
    }

    const privateKey = fs.readFileSync(privateKeyFullPath, 'utf8');

    // Create authenticated Octokit instance
    const octokit = new Octokit({
      authStrategy: createAppAuth,
      auth: {
        appId: parseInt(appId),
        privateKey: privateKey,
        installationId: installationId,
      },
    });

    console.log('✅ GitHub App authentication successful');

    // Fetch the repository as a tarball
    console.log(`📦 Fetching repository tarball for ${owner}/${repo} at ${commitSha}...`);
    
    const tarballResponse = await octokit.rest.repos.downloadTarballArchive({
      owner: owner,
      repo: repo,
      ref: commitSha,
    });

    // The response contains the tarball data
    const tarballData = tarballResponse.data as ArrayBuffer;
    const tarballBuffer = Buffer.from(tarballData);
    const tarballSize = tarballBuffer.length;

    console.log(`✅ Repository tarball downloaded successfully!`);
    console.log(`📊 Size: ${(tarballSize / 1024 / 1024).toFixed(2)} MB`);
    
    // Here you would typically save the tarball to disk or process it
    // For now, we'll just log that it's ready for the verification pipeline
    console.log(`🚀 Repository ${owner}/${repo} (${commitSha}) is ready for verification pipeline`);
    
    // Save tarball to disk
    const tarballPath = path.join(process.cwd(), 'downloads', `${owner}-${repo}-${commitSha.substring(0, 7)}.tar.gz`);
    const downloadDir = path.dirname(tarballPath);
    
    if (!fs.existsSync(downloadDir)) {
      fs.mkdirSync(downloadDir, { recursive: true });
    }
    
    fs.writeFileSync(tarballPath, tarballBuffer);
    console.log(`💾 Tarball saved to: ${tarballPath}`);

    // Create pipeline run for this repository
    try {
      const { pipelineService } = await import('@/lib/services/pipeline-service');
      
      const pipelineRunId = await pipelineService.createPipelineRun({
        name: repository.full_name,
        domain: repository.homepage || `https://${owner}.github.io/${repo}`,
        description: repository.description || `Repository: ${repository.full_name}`,
        repository_url: repository.clone_url,
        commit_sha: commitSha,
        github_webhook_payload: {
          event_type: eventType,
          repository: {
            id: repository.id,
            full_name: repository.full_name,
            description: repository.description,
            homepage: repository.homepage,
            clone_url: repository.clone_url,
            default_branch: repository.default_branch
          },
          commit_sha: commitSha,
          tarball_path: tarballPath
        },
        created_by: 'github-webhook'
      });

      console.log(`✅ Created pipeline run: ${pipelineRunId} for ${repository.full_name}`);

      // Start the pipeline if it's a push event
      if (eventType === 'push') {
        await pipelineService.startPipelineRun(pipelineRunId);
        console.log(`🚀 Started pipeline execution for: ${pipelineRunId}`);
      }

    } catch (error) {
      console.error('❌ Failed to create pipeline run:', error);
      // Don't throw here to avoid breaking the webhook processing
    }

  } catch (error) {
    console.error('❌ Error processing repository event:', error);
    
    if (error instanceof Error) {
      console.error('Error details:', error.message);
      
      // Specific error handling for common issues
      if (error.message.includes('Bad credentials')) {
        console.error('💡 Check your GitHub App configuration and private key');
      } else if (error.message.includes('Not Found')) {
        console.error('💡 Check if the GitHub App has access to this repository');
      }
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    // Get the raw body for signature verification
    const rawBody = await request.text();
    
    // Get the signature from headers
    const signature = request.headers.get('x-hub-signature-256');
    const eventType = request.headers.get('x-github-event');
    
    if (!signature) {
      console.error('Missing GitHub signature header');
      return NextResponse.json(
        { error: 'Missing signature' },
        { status: 401 }
      );
    }
    
    // Verify the signature
    const webhookSecret = process.env.WEBHOOK_SECRET;
    if (!webhookSecret) {
      console.error('WEBHOOK_SECRET environment variable not set');
      return NextResponse.json(
        { error: 'Webhook secret not configured' },
        { status: 500 }
      );
    }
    
    // Create expected signature
    const expectedSignature = 'sha256=' + crypto
      .createHmac('sha256', webhookSecret)
      .update(rawBody, 'utf8')
      .digest('hex');
    
    // Compare signatures using timing-safe comparison
    const isValidSignature = crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
    
    if (!isValidSignature) {
      console.error('Invalid GitHub webhook signature');
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 401 }
      );
    }
    
    // Parse the payload
    let payload;
    try {
      payload = JSON.parse(rawBody);
    } catch (error) {
      console.error('Failed to parse webhook payload:', error);
      return NextResponse.json(
        { error: 'Invalid JSON payload' },
        { status: 400 }
      );
      }
      
      // Log the event type and payload
    console.log('GitHub Webhook Event:', {
      eventType,
      timestamp: new Date().toISOString(),
      payload: {
        action: payload.action,
        repository: payload.repository?.full_name,
        sender: payload.sender?.login,
        installationId: payload.installation?.id,
        // Log only essential fields to avoid cluttering console
        ...(payload.pull_request && { 
          pull_request: { 
            number: payload.pull_request.number,
            title: payload.pull_request.title,
            state: payload.pull_request.state,
            head_sha: payload.pull_request.head?.sha
          }
        }),
        ...(payload.issue && { 
          issue: { 
            number: payload.issue.number,
            title: payload.issue.title,
            state: payload.issue.state
          }
        }),
        ...(eventType === 'push' && { 
          push: { 
            ref: payload.ref,
            after: payload.after,
            commits: payload.commits?.length || 0
          }
        })
      }
    });

    // Process push and pull_request events for repository fetching
    if (eventType === 'push' || eventType === 'pull_request') {
      await processRepositoryEvent(payload, eventType);
    }
    
    // Return success response
    return NextResponse.json(
      { 
        status: 'success',
        eventType,
        message: 'Webhook processed successfully'
      },
      { status: 200 }
    );
    
  } catch (error) {
    console.error('GitHub webhook processing error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Handle unsupported methods
export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed' },
    { status: 405 }
  );
}
