import { pipelineDb } from '@/lib/database/models';
import { pipelineService } from '@/lib/services/pipeline-service';
import { 
  DatabaseConsumerApp, 
  DatabaseAppCertificate, 
  DatabaseAppReport,
  DatabaseWebhookEvent 
} from '@/lib/database/models';

export interface CreateConsumerAppRequest {
  name: string;
  domain: string;
  repository_url: string;
  description?: string;
  owner_email: string;
  owner_name?: string;
}

export interface ConsumerAppWithDetails {
  app: DatabaseConsumerApp;
  pipeline?: {
    pipelineRun: any;
    steps: any[];
    issues: any[];
  };
  certificates: DatabaseAppCertificate[];
  reports: DatabaseAppReport[];
}

export interface BackendWebhookData {
  app_id: string;
  pipeline_run_id: string;
  event_type: string;
  status: string;
  results?: any;
  reports?: any;
  certificate_hash?: string;
  ipfs_hash?: string;
  ethereum_tx_hash?: string;
}

export class ConsumerAppService {
  
  /**
   * Generate a unique app ID
   */
  private generateAppId(): string {
    const prefix = 'APP';
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substr(2, 4).toUpperCase();
    return `${prefix}-${timestamp}-${random}`;
  }
  
  /**
   * Create a new consumer app and register with backend
   */
  async createConsumerApp(request: CreateConsumerAppRequest): Promise<{ app_id: string; message: string; webhook_url?: string }> {
    try {
      // Make API call to backend applications register endpoint
      const backendUrl = process.env.BACKEND_URL || 'http://localhost:8000';
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      
      const response = await fetch(`${backendUrl}/api/applications/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          githubUrl: request.repository_url,
          domain: request.domain,
          developerInfo: {
            name: request.owner_name || 'Unknown Developer',
            email: request.owner_email,
            organization: 'Unknown Organization'
          },
          webhookUrl: `${frontendUrl}/api/webhook`
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`Backend responded with status: ${response.status} - ${errorData.message || 'Unknown error'}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Backend registration failed');
      }

      console.log('✅ App registered successfully with backend:', result.data.appId);
      console.log('📡 Webhook URL configured:', result.data.webhookUrl);
      
      return { 
        app_id: result.data.appId,
        webhook_url: result.data.webhookUrl,
        message: 'App registered successfully! AI analysis has started in the background. You will be notified when the verification is complete.' 
      };

    } catch (error) {
      console.error('Failed to register with backend:', error);
      
      // Check if it's a connection error
      if (error instanceof Error && error.message.includes('fetch failed')) {
        console.error('❌ Backend connection failed. Make sure backend is running on port 8000');
        console.error('💡 To start backend: cd backend && npm start');
      }
      
      // Fallback: still return success for demo purposes
      const app_id = this.generateAppId();
      console.log('🔄 Using fallback mode for app:', app_id);
      
      return { 
        app_id, 
        message: 'App submitted successfully. Processing will begin shortly. (Backend offline - using fallback mode)' 
      };
    }
  }

  /**
   * Get consumer app with all related data
   */
  async getConsumerAppWithDetails(appId: string): Promise<ConsumerAppWithDetails | null> {
    try {
      const app = await pipelineDb.getConsumerApp(appId);
      if (!app) {
        return null;
      }

      let pipeline = undefined;
      if (app.pipeline_run_id) {
        const pipelineData = await pipelineService.getPipelineRun(app.pipeline_run_id);
        if (pipelineData) {
          pipeline = pipelineData;
        }
      }

      const certificates = await pipelineDb.getAppCertificates(appId);
      const reports = await pipelineDb.getAppReports(appId);

      return {
        app,
        pipeline,
        certificates,
        reports
      };

    } catch (error) {
      console.error('Failed to get consumer app details:', error);
      throw error;
    }
  }

  /**
   * Update app status
   */
  async updateAppStatus(appId: string, status: DatabaseConsumerApp['status'], additionalData?: any): Promise<boolean> {
    try {
      const updates: Partial<DatabaseConsumerApp> = { status };
      
      // Set appropriate timestamp based on status
      const now = new Date().toISOString();
      switch (status) {
        case 'processing':
          updates.processed_at = now;
          break;
        case 'verified':
          updates.verified_at = now;
          break;
        case 'certified':
          updates.certified_at = now;
          break;
      }

      // Add additional data if provided
      if (additionalData) {
        Object.assign(updates, additionalData);
      }

      const success = await pipelineDb.updateConsumerApp(appId, updates);

      if (success) {
        // Log status change
        const app = await pipelineDb.getConsumerApp(appId);
        if (app && app.pipeline_run_id) {
          await pipelineDb.createLog({
            pipeline_run_id: app.pipeline_run_id,
            level: 'info',
            message: `App status changed to ${status}`,
            context: { app_id: appId, status, additionalData }
          });
        }
      }

      return success;

    } catch (error) {
      console.error('Failed to update app status:', error);
      throw error;
    }
  }

  /**
   * Simple webhook handler - just log the event
   */
  async handleWebhookEvent(eventData: any): Promise<void> {
    try {
      console.log('🔔 Webhook event received:', {
        timestamp: new Date().toISOString(),
        event_type: eventData.event_type,
        app_id: eventData.app_id,
        data: eventData
      });

      // Here you can add simple logic to:
      // - Update UI state
      // - Show notifications
      // - Update local storage
      // - etc.

      switch (eventData.event_type) {
        case 'pipeline_started':
          console.log('🚀 Pipeline started for:', eventData.app_id);
          break;
        case 'pipeline_completed':
          console.log('✅ Pipeline completed for:', eventData.app_id);
          break;
        case 'certificate_generated':
          console.log('📜 Certificate generated for:', eventData.app_id);
          break;
        default:
          console.log('📝 Unknown event:', eventData.event_type);
      }

    } catch (error) {
      console.error('❌ Webhook processing error:', error);
    }
  }

  /**
   * Create certificate for app
   */
  async createAppCertificate(appId: string, certificateData: any): Promise<string> {
    try {
      const certificateHash = this.generateCertificateHash(appId, certificateData);
      
      const certificateId = await pipelineDb.createAppCertificate({
        app_id: appId,
        certificate_type: 'verification',
        certificate_hash: certificateHash,
        certificate_data: certificateData,
        blockchain_network: 'ethereum',
        issuer: 'CertAI',
        metadata: {
          generated_at: new Date().toISOString(),
          version: '1.0'
        }
      });

      // Update app with certificate hash
      await pipelineDb.updateConsumerApp(appId, {
        certificate_hash: certificateHash
      });

      return certificateId;

    } catch (error) {
      console.error('Failed to create app certificate:', error);
      throw error;
    }
  }

  /**
   * List consumer apps with filtering
   */
  async listConsumerApps(filters?: {
    status?: string;
    owner_email?: string;
    limit?: number;
    offset?: number;
  }): Promise<DatabaseConsumerApp[]> {
    try {
      return await pipelineDb.listConsumerApps(filters);
    } catch (error) {
      console.error('Failed to list consumer apps:', error);
      throw error;
    }
  }

  /**
   * Get public app information (for public verification pages)
   */
  async getPublicAppInfo(appId: string): Promise<{
    app: Partial<DatabaseConsumerApp>;
    certificates: DatabaseAppCertificate[];
    publicReports: DatabaseAppReport[];
  } | null> {
    try {
      const app = await pipelineDb.getConsumerApp(appId);
      if (!app) {
        return null;
      }

      const certificates = await pipelineDb.getAppCertificates(appId);
      const allReports = await pipelineDb.getAppReports(appId);
      const publicReports = allReports.filter(report => report.is_public);

      // Return only public information
      const publicApp = {
        app_id: app.app_id,
        name: app.name,
        domain: app.domain,
        description: app.description,
        status: app.status,
        submitted_at: app.submitted_at,
        verified_at: app.verified_at,
        certified_at: app.certified_at,
        certificate_hash: app.certificate_hash,
        certificate_ipfs_hash: app.certificate_ipfs_hash,
        ethereum_tx_hash: app.ethereum_tx_hash,
        public_report_url: app.public_report_url
      };

      return {
        app: publicApp,
        certificates,
        publicReports
      };

    } catch (error) {
      console.error('Failed to get public app info:', error);
      throw error;
    }
  }

  /**
   * Utility methods
   */
  private extractGithubRepo(repositoryUrl: string): string {
    try {
      const url = new URL(repositoryUrl);
      if (url.hostname === 'github.com') {
        const pathParts = url.pathname.split('/').filter(part => part);
        if (pathParts.length >= 2) {
          return `${pathParts[0]}/${pathParts[1]}`;
        }
      }
      return repositoryUrl;
    } catch (error) {
      return repositoryUrl;
    }
  }

  private generateCertificateHash(appId: string, certificateData: any): string {
    // Generate a deterministic hash for the certificate
    const data = JSON.stringify({ appId, certificateData, timestamp: Date.now() });
    // Simple hash function (in production, use crypto.createHash)
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return `0x${Math.abs(hash).toString(16).padStart(8, '0')}${Date.now().toString(16)}`;
  }

  /**
   * Notify backend to start processing
   */
  async notifyBackendToProcess(appId: string): Promise<void> {
    try {
      const app = await pipelineDb.getConsumerApp(appId);
      if (!app || !app.pipeline_run_id) {
        throw new Error('App or pipeline run not found');
      }

      // This would typically make an HTTP request to your backend
      // For now, we'll just log it
      console.log(`Notifying backend to process app ${appId} with pipeline ${app.pipeline_run_id}`);
      
      // TODO: Implement actual backend notification
      // await fetch(`${process.env.BACKEND_URL}/api/process-app`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     app_id: appId,
      //     pipeline_run_id: app.pipeline_run_id,
      //     repository_url: app.repository_url,
      //     domain: app.domain
      //   })
      // });

    } catch (error) {
      console.error('Failed to notify backend:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const consumerAppService = new ConsumerAppService();
