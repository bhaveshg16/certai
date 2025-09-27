import { pipelineDb } from '@/lib/database/models';
import { RequestStatus, StepStatus, IssueSeverity, IssueCategory } from '@/types';
import { 
  DatabasePipelineRun, 
  DatabasePipelineStep, 
  DatabaseIssue,
  DatabasePipelineTemplate 
} from '@/lib/database/models';

export interface CreatePipelineRunRequest {
  name: string;
  domain: string;
  ens?: string;
  description?: string;
  repository_url?: string;
  commit_sha?: string;
  github_webhook_payload?: any;
  created_by?: string;
}

export interface UpdatePipelineRunRequest {
  status?: RequestStatus | 'failed' | 'cancelled';
  started_at?: string;
  completed_at?: string;
  attestation_hash?: string;
  tx_hash?: string;
}

export interface CreateIssueRequest {
  pipeline_run_id: string;
  severity: IssueSeverity;
  title: string;
  description: string;
  category: IssueCategory;
  suggested_fix?: string;
  file_path?: string;
  line_number?: number;
  rule_id?: string;
  metadata?: any;
}

export interface PipelineRunWithSteps {
  pipelineRun: DatabasePipelineRun;
  steps: DatabasePipelineStep[];
  issues: DatabaseIssue[];
}

export class PipelineService {
  
  /**
   * Create a new pipeline run with default steps
   */
  async createPipelineRun(request: CreatePipelineRunRequest): Promise<string> {
    try {
      // Get default pipeline template
      const template = await pipelineDb.getDefaultPipelineTemplate();
      if (!template) {
        throw new Error('No default pipeline template found');
      }

      // Create pipeline run
      const pipelineRunId = await pipelineDb.createPipelineRun({
        name: request.name,
        domain: request.domain,
        ens: request.ens,
        description: request.description,
        repository_url: request.repository_url,
        commit_sha: request.commit_sha,
        github_webhook_payload: request.github_webhook_payload,
        status: 'pending',
        created_by: request.created_by
      });

      // Create pipeline steps from template
      for (const stepTemplate of template.steps) {
        await pipelineDb.createPipelineStep({
          pipeline_run_id: pipelineRunId,
          step_name: stepTemplate.name,
          step_order: stepTemplate.order,
          status: 'pending',
          description: stepTemplate.description,
          metadata: {
            required: stepTemplate.required,
            timeout_minutes: stepTemplate.timeout_minutes
          }
        });
      }

      // Log pipeline creation
      await pipelineDb.createLog({
        pipeline_run_id: pipelineRunId,
        level: 'info',
        message: `Pipeline run created for ${request.name} (${request.domain})`,
        context: {
          template_id: template.id,
          steps_count: template.steps.length,
          created_by: request.created_by
        }
      });

      return pipelineRunId;

    } catch (error) {
      console.error('Failed to create pipeline run:', error);
      throw error;
    }
  }

  /**
   * Get a pipeline run with all its steps and issues
   */
  async getPipelineRun(id: string): Promise<PipelineRunWithSteps | null> {
    try {
      const pipelineRun = await pipelineDb.getPipelineRun(id);
      if (!pipelineRun) {
        return null;
      }

      const steps = await pipelineDb.getPipelineSteps(id);
      const issues = await pipelineDb.getIssues(id);

      return {
        pipelineRun,
        steps,
        issues
      };

    } catch (error) {
      console.error('Failed to get pipeline run:', error);
      throw error;
    }
  }

  /**
   * Update pipeline run status and metadata
   */
  async updatePipelineRun(id: string, updates: UpdatePipelineRunRequest): Promise<boolean> {
    try {
      const success = await pipelineDb.updatePipelineRun(id, updates);
      
      if (success) {
        // Log status change
        if (updates.status) {
          await pipelineDb.createLog({
            pipeline_run_id: id,
            level: 'info',
            message: `Pipeline run status changed to ${updates.status}`,
            context: { 
              previous_status: await this.getCurrentStatus(id),
              new_status: updates.status,
              updated_at: new Date().toISOString()
            }
          });
        }
      }

      return success;

    } catch (error) {
      console.error('Failed to update pipeline run:', error);
      throw error;
    }
  }

  /**
   * Start a pipeline run
   */
  async startPipelineRun(id: string): Promise<boolean> {
    try {
      const now = new Date().toISOString();
      
      // Update pipeline run status
      const success = await pipelineDb.updatePipelineRun(id, {
        status: 'in-progress',
        started_at: now
      });

      if (success) {
        // Log pipeline start
        await pipelineDb.createLog({
          pipeline_run_id: id,
          level: 'info',
          message: 'Pipeline run started',
          context: { started_at: now }
        });
      }

      return success;

    } catch (error) {
      console.error('Failed to start pipeline run:', error);
      throw error;
    }
  }

  /**
   * Complete a pipeline run
   */
  async completePipelineRun(id: string, attestationHash?: string, txHash?: string): Promise<boolean> {
    try {
      const now = new Date().toISOString();
      
      // Update pipeline run status
      const success = await pipelineDb.updatePipelineRun(id, {
        status: 'completed',
        completed_at: now,
        attestation_hash: attestationHash,
        tx_hash: txHash
      });

      if (success) {
        // Log pipeline completion
        await pipelineDb.createLog({
          pipeline_run_id: id,
          level: 'info',
          message: 'Pipeline run completed successfully',
          context: { 
            completed_at: now,
            attestation_hash: attestationHash,
            tx_hash: txHash
          }
        });
      }

      return success;

    } catch (error) {
      console.error('Failed to complete pipeline run:', error);
      throw error;
    }
  }

  /**
   * Update a pipeline step status
   */
  async updatePipelineStep(stepId: string, status: StepStatus, errorMessage?: string): Promise<boolean> {
    try {
      const now = new Date().toISOString();
      const updates: Partial<DatabasePipelineStep> = {
        status,
        updated_at: now
      };

      if (status === 'running') {
        updates.started_at = now;
      } else if (status === 'completed' || status === 'failed') {
        updates.completed_at = now;
      }

      if (errorMessage) {
        updates.error_message = errorMessage;
      }

      const success = await pipelineDb.updatePipelineStep(stepId, updates);

      if (success) {
        // Get step info for logging
        const steps = await pipelineDb.getPipelineSteps('');
        const step = steps.find(s => s.id === stepId);
        
        if (step) {
          await pipelineDb.createLog({
            pipeline_run_id: step.pipeline_run_id,
            step_id: stepId,
            level: status === 'failed' ? 'error' : 'info',
            message: `Step "${step.step_name}" status changed to ${status}`,
            context: { 
              step_order: step.step_order,
              error_message: errorMessage,
              updated_at: now
            }
          });

          // Check if all steps are completed to update pipeline status
          await this.checkAndUpdatePipelineStatus(step.pipeline_run_id);
        }
      }

      return success;

    } catch (error) {
      console.error('Failed to update pipeline step:', error);
      throw error;
    }
  }

  /**
   * Create an issue for a pipeline run
   */
  async createIssue(request: CreateIssueRequest): Promise<string> {
    try {
      const issueId = await pipelineDb.createIssue(request);

      // Log issue creation
      await pipelineDb.createLog({
        pipeline_run_id: request.pipeline_run_id,
        level: request.severity === 'critical' ? 'error' : 'warn',
        message: `Issue created: ${request.title}`,
        context: {
          issue_id: issueId,
          severity: request.severity,
          category: request.category,
          file_path: request.file_path,
          line_number: request.line_number
        }
      });

      return issueId;

    } catch (error) {
      console.error('Failed to create issue:', error);
      throw error;
    }
  }

  /**
   * List pipeline runs with optional filtering
   */
  async listPipelineRuns(filters?: {
    status?: RequestStatus | 'failed' | 'cancelled';
    limit?: number;
    offset?: number;
  }): Promise<DatabasePipelineRun[]> {
    try {
      return await pipelineDb.listPipelineRuns(filters);
    } catch (error) {
      console.error('Failed to list pipeline runs:', error);
      throw error;
    }
  }

  /**
   * Get pipeline runs by status
   */
  async getPipelineRunsByStatus(status: RequestStatus | 'failed' | 'cancelled'): Promise<DatabasePipelineRun[]> {
    return this.listPipelineRuns({ status });
  }

  /**
   * Get database statistics
   */
  async getDatabaseStats() {
    try {
      return await pipelineDb.getDatabaseStats();
    } catch (error) {
      console.error('Failed to get database stats:', error);
      throw error;
    }
  }

  /**
   * Private helper to get current pipeline status
   */
  private async getCurrentStatus(pipelineRunId: string): Promise<string> {
    try {
      const pipelineRun = await pipelineDb.getPipelineRun(pipelineRunId);
      return pipelineRun?.status || 'unknown';
    } catch (error) {
      return 'unknown';
    }
  }

  /**
   * Private helper to check and update pipeline status based on step completion
   */
  private async checkAndUpdatePipelineStatus(pipelineRunId: string): Promise<void> {
    try {
      const steps = await pipelineDb.getPipelineSteps(pipelineRunId);
      
      if (steps.length === 0) return;

      const hasFailed = steps.some(step => step.status === 'failed');
      const allCompleted = steps.every(step => step.status === 'completed' || step.status === 'skipped');
      const anyRunning = steps.some(step => step.status === 'running');

      let newStatus: RequestStatus | 'failed' | 'cancelled';

      if (hasFailed) {
        newStatus = 'failed';
      } else if (allCompleted) {
        newStatus = 'completed';
      } else if (anyRunning) {
        newStatus = 'in-progress';
      } else {
        newStatus = 'pending';
      }

      // Update pipeline status if it has changed
      const currentRun = await pipelineDb.getPipelineRun(pipelineRunId);
      if (currentRun && currentRun.status !== newStatus) {
        await pipelineDb.updatePipelineRun(pipelineRunId, { status: newStatus });
        
        await pipelineDb.createLog({
          pipeline_run_id: pipelineRunId,
          level: 'info',
          message: `Pipeline status auto-updated to ${newStatus} based on step completion`,
          context: { 
            previous_status: currentRun.status,
            new_status: newStatus,
            steps_summary: {
              total: steps.length,
              completed: steps.filter(s => s.status === 'completed').length,
              failed: steps.filter(s => s.status === 'failed').length,
              running: steps.filter(s => s.status === 'running').length,
              pending: steps.filter(s => s.status === 'pending').length
            }
          }
        });
      }

    } catch (error) {
      console.error('Failed to check and update pipeline status:', error);
    }
  }

  /**
   * Simulate pipeline execution for testing
   */
  async simulatePipelineExecution(pipelineRunId: string): Promise<void> {
    try {
      const steps = await pipelineDb.getPipelineSteps(pipelineRunId);
      
      for (const step of steps) {
        // Mark step as running
        await this.updatePipelineStep(step.id, 'running');
        
        // Simulate processing time
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Mark step as completed (or failed randomly for testing)
        const shouldFail = Math.random() < 0.1; // 10% chance of failure
        if (shouldFail) {
          await this.updatePipelineStep(step.id, 'failed', 'Simulated failure for testing');
        } else {
          await this.updatePipelineStep(step.id, 'completed');
        }
      }

    } catch (error) {
      console.error('Failed to simulate pipeline execution:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const pipelineService = new PipelineService();
