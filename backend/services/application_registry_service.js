const crypto = require('crypto');

class ApplicationRegistryService {
  constructor() {
    // In-memory storage for now - replace with database in production
    this.applications = new Map();
    this.deploymentHistory = new Map(); // appId -> deployment history
  }

  /**
   * Register a new application
   * @param {Object} applicationData - Application data
   * @returns {Object} Registration result
   */
  async registerApplication(applicationData) {
    try {
      const {
        githubUrl,
        developerInfo,
        webhookSecret,
        domain,
        certificateExpiry
      } = applicationData;

      // Generate unique application ID
      const appId = this.generateApplicationId();
      
      // Generate webhook secret if not provided
      const finalWebhookSecret = webhookSecret || this.generateWebhookSecret();

      // Parse GitHub URL to get repository info
      const repoInfo = this.parseGitHubUrl(githubUrl);
      if (!repoInfo) {
        throw new Error('Invalid GitHub URL');
      }

      // Create application record
      const application = {
        appId,
        githubUrl,
        repositoryName: `${repoInfo.owner}/${repoInfo.repo}`,
        developerInfo,
        webhookSecret: finalWebhookSecret,
        domain: domain || this.extractDomainFromRepo(repoInfo),
        certificateExpiry: certificateExpiry || this.getDefaultExpiry(),
        currentCertificateId: null,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        deploymentCount: 0,
        lastDeploymentAt: null
      };

      // Store application
      this.applications.set(appId, application);
      this.deploymentHistory.set(appId, []);

      console.log(`✅ Application registered: ${appId} for ${application.repositoryName}`);

      return {
        success: true,
        data: {
          appId,
          webhookUrl: this.getWebhookUrl(),
          webhookSecret: finalWebhookSecret,
          application
        }
      };
    } catch (error) {
      console.error('❌ Application registration failed:', error.message);
      throw error;
    }
  }

  /**
   * Get application by ID
   * @param {string} appId - Application ID
   * @returns {Object|null} Application data
   */
  async getApplication(appId) {
    return this.applications.get(appId) || null;
  }

  /**
   * Get all applications
   * @returns {Map} All applications
   */
  async getAllApplications() {
    return this.applications;
  }

  /**
   * Update application certificate
   * @param {string} appId - Application ID
   * @param {string} certificateId - New certificate ID
   * @param {Object} deploymentData - Deployment data
   * @returns {Object} Update result
   */
  async updateCertificate(appId, certificateId, deploymentData) {
    try {
      const application = this.applications.get(appId);
      if (!application) {
        throw new Error('Application not found');
      }

      // Update current certificate
      const previousCertificateId = application.currentCertificateId;
      application.currentCertificateId = certificateId;
      application.updatedAt = new Date().toISOString();

      // Add to deployment history
      const deployment = {
        deploymentId: deploymentData.deploymentId,
        sha: deploymentData.sha,
        environment: deploymentData.environment,
        certificateId,
        previousCertificateId,
        createdAt: new Date().toISOString(),
        status: 'completed'
      };

      const history = this.deploymentHistory.get(appId) || [];
      history.unshift(deployment); // Add to beginning
      
      // Keep only last 50 deployments
      if (history.length > 50) {
        history.splice(50);
      }
      
      this.deploymentHistory.set(appId, history);

      // Update application stats
      application.deploymentCount++;
      application.lastDeploymentAt = new Date().toISOString();

      console.log(`✅ Certificate updated for ${appId}: ${certificateId}`);

      return {
        success: true,
        data: {
          appId,
          certificateId,
          previousCertificateId,
          deployment
        }
      };
    } catch (error) {
      console.error('❌ Certificate update failed:', error.message);
      throw error;
    }
  }

  /**
   * Update deployment status
   * @param {string} appId - Application ID
   * @param {string} deploymentId - Deployment ID
   * @param {string} status - Deployment status
   * @param {string} description - Status description
   * @returns {Object} Update result
   */
  async updateDeploymentStatus(appId, deploymentId, status, description) {
    try {
      const history = this.deploymentHistory.get(appId) || [];
      const deployment = history.find(d => d.deploymentId === deploymentId);
      
      if (deployment) {
        deployment.status = status;
        deployment.statusDescription = description;
        deployment.updatedAt = new Date().toISOString();
        
        console.log(`📊 Deployment status updated: ${deploymentId} -> ${status}`);
      }

      return {
        success: true,
        data: {
          appId,
          deploymentId,
          status,
          description
        }
      };
    } catch (error) {
      console.error('❌ Deployment status update failed:', error.message);
      throw error;
    }
  }

  /**
   * Get deployment history for an application
   * @param {string} appId - Application ID
   * @param {number} limit - Number of deployments to return
   * @returns {Object} Deployment history
   */
  async getDeploymentHistory(appId, limit = 20) {
    try {
      const history = this.deploymentHistory.get(appId) || [];
      const application = this.applications.get(appId);
      
      if (!application) {
        throw new Error('Application not found');
      }

      return {
        success: true,
        data: {
          appId,
          repositoryName: application.repositoryName,
          totalDeployments: history.length,
          deployments: history.slice(0, limit),
          currentCertificateId: application.currentCertificateId
        }
      };
    } catch (error) {
      console.error('❌ Failed to get deployment history:', error.message);
      throw error;
    }
  }

  /**
   * Deactivate an application
   * @param {string} appId - Application ID
   * @returns {Object} Deactivation result
   */
  async deactivateApplication(appId) {
    try {
      const application = this.applications.get(appId);
      if (!application) {
        throw new Error('Application not found');
      }

      application.isActive = false;
      application.updatedAt = new Date().toISOString();

      console.log(`⏸️  Application deactivated: ${appId}`);

      return {
        success: true,
        data: {
          appId,
          isActive: false
        }
      };
    } catch (error) {
      console.error('❌ Application deactivation failed:', error.message);
      throw error;
    }
  }

  /**
   * Parse GitHub URL to extract owner and repo
   * @param {string} url - GitHub repository URL
   * @returns {Object|null} Parsed repository info
   */
  parseGitHubUrl(url) {
    const patterns = [
      /github\.com\/([^\/]+)\/([^\/]+)(?:\/|$)/,
      /git@github\.com:([^\/]+)\/([^\/]+)(?:\.git)?$/,
      /https:\/\/github\.com\/([^\/]+)\/([^\/]+)(?:\.git)?$/
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return {
          owner: match[1],
          repo: match[2].replace('.git', '')
        };
      }
    }

    return null;
  }

  /**
   * Extract domain from repository info
   * @param {Object} repoInfo - Repository info
   * @returns {string} Domain
   */
  extractDomainFromRepo(repoInfo) {
    // Default to repository name as domain
    return `${repoInfo.owner}.github.io/${repoInfo.repo}`;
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
   * Generate unique application ID
   * @returns {string} Application ID
   */
  generateApplicationId() {
    return `app_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  }

  /**
   * Generate webhook secret
   * @returns {string} Webhook secret
   */
  generateWebhookSecret() {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Get webhook URL
   * @returns {string} Webhook URL
   */
  getWebhookUrl() {
    const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
    return `${baseUrl}/api/webhooks/github/deployment`;
  }

  /**
   * Get service status
   * @returns {Object} Service status
   */
  getStatus() {
    return {
      isInitialized: true,
      totalApplications: this.applications.size,
      activeApplications: Array.from(this.applications.values()).filter(app => app.isActive).length
    };
  }
}

// Create singleton instance
const applicationRegistryService = new ApplicationRegistryService();

module.exports = applicationRegistryService;
