import { NextResponse } from 'next/server';
import { pipelineService, CreatePipelineRunRequest } from '@/lib/services/pipeline-service';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // Validate required fields
    if (!body.name || !body.domain) {
      return NextResponse.json(
        { error: 'Name and domain are required' },
        { status: 400 }
      );
    }

    const createRequest: CreatePipelineRunRequest = {
      name: body.name,
      domain: body.domain,
      ens: body.ens,
      description: body.description,
      repository_url: body.repository_url,
      commit_sha: body.commit_sha,
      github_webhook_payload: body.github_webhook_payload,
      created_by: body.created_by
    };

    const pipelineRunId = await pipelineService.createPipelineRun(createRequest);

    return NextResponse.json({
      success: true,
      pipelineRunId,
      message: 'Pipeline run created successfully'
    });

  } catch (error) {
    console.error('Failed to create pipeline run:', error);
    return NextResponse.json(
      { error: 'Failed to create pipeline run' },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const status = url.searchParams.get('status') as any;
    const limit = parseInt(url.searchParams.get('limit') || '50');
    const offset = parseInt(url.searchParams.get('offset') || '0');

    const filters: any = { limit, offset };
    if (status) {
      filters.status = status;
    }

    const pipelineRuns = await pipelineService.listPipelineRuns(filters);

    return NextResponse.json({
      success: true,
      data: pipelineRuns,
      count: pipelineRuns.length
    });

  } catch (error) {
    console.error('Failed to fetch pipeline runs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pipeline runs' },
      { status: 500 }
    );
  }
}
