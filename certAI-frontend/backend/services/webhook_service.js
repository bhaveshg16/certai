const crypto = require('crypto');
const applicationRegistryService = require('./application_registry_service');
const deploymentCertificationPipeline = require('./deployment_certification_pipeline_service');

class WebhookService {
  constructor() {
    this.webhookSecret = process.env.GITHUB_WEBHOOK_SECRET || '';
  }

  /**
   * Handle GitHub webhook events
   * @param {Object} payload - Webhook payload
   * @param {string} signature - GitHub signature header
   * @param {string} event - GitHub event type
   * @returns {Object} Processing result
   */
  async handleWebhook(payload, signature, event) {
    try {
      // Validate webhook signature
      if (!this.validateSignature(payload, signature)) {
        throw new Error('Invalid webhook signature');
      }

      console.log(`📡 Received GitHub webhook: ${event}`);

      // Handle different event types
      switch (event) {
        case 'deployment':
          return await this.handleDeploymentEvent(payload);
        case 'deployment_status':
          return await this.handleDeploymentStatusEvent(payload);
        case 'ping':
          return await this.handlePingEvent(payload);
        default:
          console.log(`⚠️  Unhandled webhook event: ${event}`);
          return { success: true, message: 'Event received but not processed' };
      }
    } catch (error) {
      console.error('❌ Webhook processing failed:', error.message);
      throw error;
    }
  }

  /**
   * Handle deployment events
   * @param {Object} payload - Deployment payload
   * @returns {Object} Processing result
   */
  async handleDeploymentEvent(payload) {
    try {
      const { deployment, repository } = payload;
      
      if (!deployment || !repository) {
        throw new Error('Invalid deployment payload');
      }

      // Only process production deployments by default
      if (deployment.environment !== 'production') {
        console.log(`⏭️  Skipping non-production deployment: ${deployment.environment}`);
        return { success: true, message: 'Non-production deployment skipped' };
      }

      // Find registered application
      const appId = await this.findApplicationByRepository(repository.full_name);
      if (!appId) {
        console.log(`⚠️  No registered application found for: ${repository.full_name}`);
        return { success: true, message: 'Repository not registered' };
      }

      // Get application details
      const application = await applicationRegistryService.getApplication(appId);
      if (!application) {
        throw new Error('Application not found in registry');
      }

      // Trigger deployment certification pipeline
      console.log(`🚀 Triggering certification for deployment: ${deployment.id}`);
      const result = await deploymentCertificationPipeline.processDeployment(
        appId,
        application,
        deployment,
        repository
      );

      return {
        success: true,
        message: 'Deployment certification triggered',
        data: {
          appId,
          deploymentId: deployment.id,
          sha: deployment.sha,
          environment: deployment.environment,
          result
        }
      };
    } catch (error) {
      console.error('❌ Deployment event processing failed:', error.message);
      throw error;
    }
  }

  /**
   * Handle deployment status events
   * @param {Object} payload - Deployment status payload
   * @returns {Object} Processing result
   */
  async handleDeploymentStatusEvent(payload) {
    try {
      const { deployment, deployment_status, repository } = payload;
      
      console.log(`📊 Deployment status update: ${deployment_status.state} for ${repository.full_name}`);
      
      // Update deployment status in registry
      const appId = await this.findApplicationByRepository(repository.full_name);
      if (appId) {
        await applicationRegistryService.updateDeploymentStatus(
          appId,
          deployment.id,
          deployment_status.state,
          deployment_status.description
        );
      }

      return {
        success: true,
        message: 'Deployment status updated',
        data: {
          deploymentId: deployment.id,
          state: deployment_status.state,
          description: deployment_status.description
        }
      };
    } catch (error) {
      console.error('❌ Deployment status processing failed:', error.message);
      throw error;
    }
  }

  /**
   * Handle ping events (GitHub webhook test)
   * @param {Object} payload - Ping payload
   * @returns {Object} Processing result
   */
  async handlePingEvent(payload) {
    console.log('🏓 GitHub webhook ping received');
    return {
      success: true,
      message: 'Webhook ping received',
      data: {
        zen: payload.zen || 'Keep it logically awesome.'
      }
    };
  }

  /**
   * Find application by repository name
   * @param {string} repositoryName - Repository full name (owner/repo)
   * @returns {string|null} Application ID
   */
  async findApplicationByRepository(repositoryName) {
    try {
      // This would typically query a database
      // For now, we'll use a simple in-memory lookup
      const applications = await applicationRegistryService.getAllApplications();
      
      for (const [appId, app] of applications) {
        if (app.githubUrl && app.githubUrl.includes(repositoryName)) {
          return appId;
        }
      }
      
      return null;
    } catch (error) {
      console.error('❌ Failed to find application by repository:', error.message);
      return null;
    }
  }

  /**
   * Validate GitHub webhook signature
   * @param {Object} payload - Webhook payload
   * @param {string} signature - GitHub signature header
   * @returns {boolean} Whether signature is valid
   */
  validateSignature(payload, signature) {
    if (!this.webhookSecret || !signature) {
      console.warn('⚠️  Webhook secret or signature not provided');
      return false;
    }

    try {
      const expectedSignature = 'sha256=' + crypto
        .createHmac('sha256', this.webhookSecret)
        .update(JSON.stringify(payload))
        .digest('hex');

      return crypto.timingSafeEqual(
        Buffer.from(signature),
        Buffer.from(expectedSignature)
      );
    } catch (error) {
      console.error('❌ Signature validation failed:', error.message);
      return false;
    }
  }

  /**
   * Get webhook URL for an application
   * @param {string} appId - Application ID
   * @returns {string} Webhook URL
   */
  getWebhookUrl(appId) {
    const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
    return `${baseUrl}/api/webhooks/github/deployment`;
  }

  /**
   * Generate webhook secret for an application
   * @returns {string} Webhook secret
   */
  generateWebhookSecret() {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Get service status
   * @returns {Object} Service status
   */
  getStatus() {
    return {
      isInitialized: true,
      hasWebhookSecret: !!this.webhookSecret,
      webhookUrl: this.getWebhookUrl('default')
    };
  }
}

// Create singleton instance
const webhookService = new WebhookService();

module.exports = webhookService;
