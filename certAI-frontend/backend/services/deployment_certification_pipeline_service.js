const aiAgentService = require('./ai_agent_service');
const ipfsService = require('./ipfs_service');
const blockchainService = require('./blockchain_service');
const crypto = require('crypto');

class DeploymentCertificationPipelineService {
  constructor() {
    this.pipelineStatus = new Map(); // Track pipeline status for each request
  }

  /**
   * Start async AI analysis pipeline - returns immediately with pipeline ID
   * @param {string} githubUrl - GitHub repository URL
   * @param {Object} developerInfo - Developer information
   * @param {Object} options - Additional options (webhookUrl, callbackUrl, etc.)
   * @returns {Object} Pipeline initiation result
   */
  async processUrlToCertificate(githubUrl, developerInfo, options = {webhookUrl: 'http://localhost:3000/api/webhook'}) {
    const pipelineId = this.generatePipelineId();
    const startTime = Date.now();

    try {
      console.log(`🚀 Starting async AI analysis pipeline: ${pipelineId}`);
      console.log(`🤖 Analyzing GitHub repository: ${githubUrl}`);
      
      // Initialize pipeline status
      this.pipelineStatus.set(pipelineId, {
        status: 'started',
        currentStep: 'ai_analysis',
        progress: 0,
        startedAt: new Date().toISOString(),
        githubUrl,
        developerInfo,
        options,
        data: {}
      });

      // Start async AI analysis in background
      this.runAsyncAIAnalysis(pipelineId, githubUrl, developerInfo, options);

      // Return immediate response
      return {
        success: true,
        pipelineId,
        githubUrl,
        status: 'ai_analysis_started',
        message: 'AI analysis started. Use pipelineId to check status.',
        estimatedDuration: '1-5 minutes',
        checkStatusUrl: `/api/pipeline/status/${pipelineId}`,
        startedAt: new Date(startTime).toISOString()
      };

    } catch (error) {
      console.error(`❌ Failed to start AI analysis pipeline ${pipelineId}:`, error.message);
      
      await this.updatePipelineStatus(pipelineId, 'failed', 0, error.message);
      
      return {
        success: false,
        pipelineId,
        githubUrl,
        error: error.message,
        status: 'failed_to_start',
        failedAt: new Date().toISOString()
      };
    }
  }

  /**
   * Run AI analysis asynchronously in background
   * @param {string} pipelineId - Pipeline ID
   * @param {string} githubUrl - GitHub repository URL
   * @param {Object} developerInfo - Developer information
   * @param {Object} options - Additional options
   */
  async runAsyncAIAnalysis(pipelineId, githubUrl, developerInfo, options) {
    try {
      // Step 1: AI Analysis (this takes 1-5 minutes)
      await this.updatePipelineStatus(pipelineId, 'ai_analysis', 10);
      console.log(`🤖 Starting AI analysis for pipeline ${pipelineId}...`);
      
      // Call the actual AI service (this will take time)
      const aiReport = await aiAgentService.analyzeRepositoryFromUrl(githubUrl, developerInfo);
      
      if (!aiReport.success) {
        throw new Error('AI analysis failed');
      }

      await this.updatePipelineStatus(pipelineId, 'ai_analysis', 50);
      console.log(`✅ AI analysis completed for pipeline ${pipelineId}`);

      // // Prepare blockchain data for frontend
      // const blockchainData = this.prepareBlockchainData(githubUrl, developerInfo, null, aiReport.data);
      
      // Notify frontend that AI analysis is complete with blockchain data
  

      // Step 2: Upload AI report to IPFS
      await this.updatePipelineStatus(pipelineId, 'ipfs_upload', 70);
      console.log(`📄 Uploading AI report to IPFS for pipeline ${pipelineId}...`);
      
      const ipfsResult = await this.uploadReportToIPFS(aiReport.data, githubUrl);
      console.log(`✅ AI report uploaded to IPFS for pipeline ${pipelineId}`, ipfsResult);
      await this.updatePipelineStatus(pipelineId, 'ipfs_upload', 80);

      // Step 3: Prepare blockchain data
      await this.updatePipelineStatus(pipelineId, 'blockchain_preparation', 90);
      console.log(`🔗 Preparing blockchain data for pipeline ${pipelineId}...`);
      
      const finalBlockchainData = this.prepareBlockchainData(githubUrl, developerInfo, ipfsResult, aiReport.data);
      await this.notifyAIAnalysisComplete(pipelineId, githubUrl, aiReport, finalBlockchainData, options);

      // Step 4: Register on blockchain (if not in mock mode)
      if (process.env.BLOCKCHAIN_RPC_URL && process.env.PRIVATE_KEY) {
        await this.updatePipelineStatus(pipelineId, 'blockchain_registration', 95);
        console.log(`⛓️ Registering on blockchain for pipeline ${pipelineId}...`);
        
        try {
          const blockchainResult = await this.registerOnBlockchain(finalBlockchainData);
          finalBlockchainData.transactionHash = blockchainResult.transactionHash;
          console.log(`✅ Blockchain registration successful for pipeline ${pipelineId}`);
        } catch (blockchainError) {
          console.warn(`⚠️ Blockchain registration failed for pipeline ${pipelineId}:`, blockchainError.message);
          // Continue with pipeline completion even if blockchain fails
          finalBlockchainData.transactionHash = null;
          finalBlockchainData.blockchainError = blockchainError.message;
        }
      } else {
        console.log(`🔧 Blockchain not configured, skipping registration for pipeline ${pipelineId}`);
        finalBlockchainData.transactionHash = null;
        finalBlockchainData.blockchainError = 'Blockchain not configured';
      }

      // Complete pipeline
      await this.updatePipelineStatus(pipelineId, 'completed', 100);
      console.log(`✅ Pipeline ${pipelineId} completed successfully`);

      // Final notification
      await this.notifyPipelineComplete(pipelineId, githubUrl, aiReport, ipfsResult, finalBlockchainData, options);

    } catch (error) {
      console.error(`❌ Async AI analysis pipeline ${pipelineId} failed:`, error.message);
      
      await this.updatePipelineStatus(pipelineId, 'failed', 0, error.message);
      
      // Notify frontend of failure
      await this.notifyPipelineFailed(pipelineId, githubUrl, error.message, options);
    }
  }

  /**
   * Notify frontend that AI analysis is complete
   * @param {string} pipelineId - Pipeline ID
   * @param {string} githubUrl - GitHub URL
   * @param {Object} aiReport - AI analysis report
   * @param {Object} blockchainData - Prepared blockchain data
   * @param {Object} options - Options including webhook URL
   */
  async notifyAIAnalysisComplete(pipelineId, githubUrl, aiReport, blockchainData, options) {
    try {
      const notification = {
        event: 'ai_analysis_complete',
        pipelineId,
        githubUrl,
        timestamp: new Date().toISOString(),
        data: {
          aiReport: {
            overallScore: aiReport.overallScore,
            riskLevel: aiReport.riskLevel,
            confidence: aiReport.confidence,
            summary: aiReport.summary,
            findings: aiReport.findings,
            recommendations: aiReport.recommendations
          },
          blockchainData: blockchainData,
          nextSteps: ['Uploading to IPFS', 'Ready for blockchain registration', 'Admin can sign and push to blockchain']
        }
      };

      // Send webhook notification if webhook URL provided
      if (options.webhookUrl) {
        await this.sendWebhookNotification(options.webhookUrl, notification);
      }

      console.log(`📢 AI analysis complete notification sent for pipeline ${pipelineId}`);
    } catch (error) {
      console.error(`❌ Failed to send AI analysis complete notification:`, error.message);
    }
  }

  /**
   * Notify frontend that entire pipeline is complete
   * @param {string} pipelineId - Pipeline ID
   * @param {string} githubUrl - GitHub URL
   * @param {Object} aiReport - AI analysis report
   * @param {Object} ipfsResult - IPFS upload result
   * @param {Object} blockchainData - Blockchain data
   * @param {Object} options - Options including webhook URL
   */
  async notifyPipelineComplete(pipelineId, githubUrl, aiReport, ipfsResult, blockchainData, options) {
    try {
      const notification = {
        event: 'pipeline_complete',
        pipelineId,
        githubUrl,
        timestamp: new Date().toISOString(),
        data: {
          certificateId: blockchainData.transactionHash,
          reportCID: ipfsResult.reportCID,
          reportUrl: ipfsResult.gatewayUrl,
          aiReport: {
            overallScore: aiReport.overallScore,
            riskLevel: aiReport.riskLevel,
            confidence: aiReport.confidence,
            summary: aiReport.summary,
            findings: aiReport.findings,
            recommendations: aiReport.recommendations
          },
          blockchain: blockchainData
        }
      };

      console.log(`🔔 Pipeline complete notification:`, notification, options.webhookUrl);
      

      // Send webhook notification if webhook URL provided
      if (options.webhookUrl || 'http://localhost:3000/api/webhook') {
        await this.sendWebhookNotification(options.webhookUrl || 'http://localhost:3000/api/webhook', notification);
      }

      console.log(`📢 Pipeline complete notification sent for pipeline ${pipelineId}`);
    } catch (error) {
      console.error(`❌ Failed to send pipeline complete notification:`, error.message);
    }
  }

  /**
   * Notify frontend that pipeline failed
   * @param {string} pipelineId - Pipeline ID
   * @param {string} githubUrl - GitHub URL
   * @param {string} errorMessage - Error message
   * @param {Object} options - Options including webhook URL
   */
  async notifyPipelineFailed(pipelineId, githubUrl, errorMessage, options) {
    try {
      const notification = {
        event: 'pipeline_failed',
        pipelineId,
        githubUrl,
        timestamp: new Date().toISOString(),
        error: errorMessage,
        data: {
          status: 'failed',
          error: errorMessage
        }
      };

      // Send webhook notification if webhook URL provided
      if (options.webhookUrl) {
        await this.sendWebhookNotification(options.webhookUrl, notification);
      }

      console.log(`📢 Pipeline failed notification sent for pipeline ${pipelineId}`);
    } catch (error) {
      console.error(`❌ Failed to send pipeline failed notification:`, error.message);
    }
  }

  /**
   * Send webhook notification
   * @param {string} webhookUrl - Webhook URL
   * @param {Object} payload - Notification payload
   */
  async sendWebhookNotification(webhookUrl, payload) {
    try {
      const axios = require('axios');
      
      await axios.post(webhookUrl, payload, {
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'CertAI-Pipeline/1.0'
        },
        timeout: 10000
      });

      console.log(`📡 Webhook notification sent to ${webhookUrl}`);
    } catch (error) {
      console.error(`❌ Failed to send webhook notification:`, error.message);
    }
  }

  /**
   * Upload AI report to IPFS
   * @param {Object} aiReport - AI analysis report
   * @param {string} githubUrl - GitHub repository URL
   * @returns {Object} IPFS upload result
   */
  async uploadReportToIPFS(aiReport, githubUrl) {
    try {
      console.log('📄 Uploading AI report to IPFS...');

      // Extract repository name from URL
      const repoName = this.extractRepoNameFromUrl(githubUrl);
      
      // Create comprehensive report package
      const reportPackage = {
        metadata: {
          repository: repoName,
          analysisDate: new Date().toISOString(),
          pipelineVersion: '2.0.0',
          reportType: 'ai-analysis',
          source: 'github-url'
        },
        githubUrl,
        aiReport,
        analysis: {
          timestamp: new Date().toISOString(),
          version: '2.0.0'
        }
      };

      // Upload report and get CID
      const reportCID = await ipfsService.upload(
        reportPackage,
        `${repoName}-ai-analysis-report.json`
      );

      // Pin the content to ensure persistence
      await ipfsService.pinContent(reportCID);

      return {
        reportCID,
        pinned: true,
        uploadedAt: new Date().toISOString(),
        gatewayUrl: `${process.env.IPFS_GATEWAY_URL || 'https://gateway.lighthouse.storage/ipfs/'}${reportCID}`
      };
    } catch (error) {
      console.error('❌ Failed to upload report to IPFS:', error.message);
      throw error;
    }
  }

  /**
   * Prepare data for blockchain registration
   * @param {string} githubUrl - GitHub repository URL
   * @param {Object} developerInfo - Developer information
   * @param {Object} ipfsResult - IPFS upload result
   * @param {Object} aiReport - AI analysis report
   * @returns {Object} Blockchain-ready data
   */
  prepareBlockchainData(githubUrl, developerInfo, ipfsResult, aiReport) {
    // Extract domain from GitHub URL
    const domain = this.extractDomainFromUrl(githubUrl);
    
    // Generate resource hash from URL and timestamp
    const resourceHash = this.generateResourceHash(githubUrl);

    return {
      appId: 1,
      domain,
      resourceHash,
      developerDID: developerInfo.email,
      expiresAt: this.getDefaultExpiry(),
      aiReportCID: ipfsResult.reportCID,
      metadata: {
        githubUrl,
        repository: this.extractRepoNameFromUrl(githubUrl),
        analysisDate: new Date().toISOString(),
        certificationScore: aiReport.overallScore || 0,
        riskLevel: aiReport.riskLevel || 'medium',
        confidence: aiReport.confidence || 0.5,
        type: 'ai-analysis'
      }
    };
  }

  /**
   * Register certificate on blockchain
   * @param {Object} blockchainData - Blockchain-ready data
   * @returns {Object} Blockchain registration result
   */
  async registerOnBlockchain(blockchainData) {
    try {
      console.log('🔗 Registering certificate on blockchain...');

      const result = await blockchainService.registerNewDeployment(blockchainData);
      return result;
    } catch (error) {
      console.error('❌ Blockchain registration failed:', error.message);
      throw error;
    }
  }


  /**
   * Extract repository name from GitHub URL
   * @param {string} url - GitHub repository URL
   * @returns {string} Repository name (owner/repo)
   */
  extractRepoNameFromUrl(url) {
    const patterns = [
      /github\.com\/([^\/]+)\/([^\/]+)(?:\/|$)/,
      /git@github\.com:([^\/]+)\/([^\/]+)(?:\.git)?$/,
      /https:\/\/github\.com\/([^\/]+)\/([^\/]+)(?:\.git)?$/
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return `${match[1]}/${match[2].replace('.git', '')}`;
      }
    }

    return 'unknown/repository';
  }

  /**
   * Extract domain from GitHub URL
   * @param {string} url - GitHub repository URL
   * @returns {string} Domain
   */
  extractDomainFromUrl(url) {
    const repoName = this.extractRepoNameFromUrl(url);
    return `${repoName}.github.io`;
  }

  /**
   * Generate resource hash from URL
   * @param {string} url - GitHub repository URL
   * @returns {string} Resource hash
   */
  generateResourceHash(url) {
    const hashInput = `${url}-${Date.now()}`;
    return crypto.createHash('sha256').update(hashInput).digest('hex');
  }

  /**
   * Get default certificate expiry (1 year from now)
   * @returns {string} ISO date string
   */
  getDefaultExpiry() {
    const expiryDate = new Date();
    expiryDate.setFullYear(expiryDate.getFullYear() + 1);
    return expiryDate.toISOString();
  }

  /**
   * Update pipeline status
   * @param {string} pipelineId - Pipeline ID
   * @param {string} step - Current step
   * @param {number} progress - Progress percentage
   * @param {string} error - Error message (if any)
   */
  async updatePipelineStatus(pipelineId, step, progress, error = null) {
    const status = this.pipelineStatus.get(pipelineId);
    if (status) {
      status.currentStep = step;
      status.progress = progress;
      status.updatedAt = new Date().toISOString();
      
      if (error) {
        status.error = error;
        status.status = 'failed';
      } else if (progress >= 100) {
        status.status = 'completed';
      } else {
        status.status = 'running';
      }

      this.pipelineStatus.set(pipelineId, status);
      console.log(`📊 AI Pipeline ${pipelineId}: ${step} (${progress}%)`);
    }
  }

  /**
   * Get pipeline status
   * @param {string} pipelineId - Pipeline ID
   * @returns {Object} Pipeline status
   */
  getPipelineStatus(pipelineId) {
    return this.pipelineStatus.get(pipelineId) || null;
  }

  /**
   * Generate unique pipeline ID
   * @returns {string} Pipeline ID
   */
  generatePipelineId() {
    return `ai_pipeline_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  }

  /**
   * Get service status
   * @returns {Object} Service status
   */
  getStatus() {
    return {
      isInitialized: true,
      activePipelines: this.pipelineStatus.size,
      services: {
        ai: aiAgentService.getStatus(),
        ipfs: ipfsService.getStatus(),
        blockchain: blockchainService.getStatus()
      }
    };
  }
}

// Create singleton instance
const deploymentCertificationPipelineService = new DeploymentCertificationPipelineService();

module.exports = deploymentCertificationPipelineService;
