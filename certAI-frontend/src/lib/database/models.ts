import { db } from './connection';
import { RequestStatus, StepStatus, IssueSeverity, IssueCategory } from '@/types';

// Extended types for database operations
export interface DatabasePipelineRun {
  id: string;
  name: string;
  domain: string;
  ens?: string;
  description?: string;
  repository_url?: string;
  commit_sha?: string;
  github_webhook_payload?: any;
  status: RequestStatus | 'failed' | 'cancelled';
  submitted_at: string;
  started_at?: string;
  completed_at?: string;
  attestation_hash?: string;
  tx_hash?: string;
  created_by?: string;
  updated_at: string;
}

export interface DatabasePipelineStep {
  id: string;
  pipeline_run_id: string;
  step_name: string;
  step_order: number;
  status: StepStatus | 'skipped';
  description?: string;
  started_at?: string;
  completed_at?: string;
  error_message?: string;
  metadata?: any;
  created_at: string;
  updated_at: string;
}

export interface DatabaseIssue {
  id: string;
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
  created_at: string;
  updated_at: string;
}

export interface DatabasePipelineTemplate {
  id: string;
  name: string;
  description?: string;
  steps: any[];
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface DatabasePipelineArtifact {
  id: string;
  pipeline_run_id: string;
  artifact_type: 'repository' | 'scan-report' | 'attestation' | 'logs' | 'evidence';
  file_path: string;
  file_size?: number;
  mime_type?: string;
  checksum?: string;
  metadata?: any;
  created_at: string;
}

export interface DatabasePipelineLog {
  id: string;
  pipeline_run_id: string;
  step_id?: string;
  level: 'debug' | 'info' | 'warn' | 'error';
  message: string;
  context?: any;
  created_at: string;
}

export interface DatabaseConsumerApp {
  id: string;
  app_id: string;
  name: string;
  domain: string;
  repository_url: string;
  github_repo: string;
  description?: string;
  owner_email: string;
  owner_name?: string;
  status: 'submitted' | 'processing' | 'verified' | 'rejected' | 'certified';
  submitted_at: string;
  processed_at?: string;
  verified_at?: string;
  certified_at?: string;
  pipeline_run_id?: string;
  certificate_hash?: string;
  certificate_ipfs_hash?: string;
  ethereum_tx_hash?: string;
  public_report_url?: string;
  private_report_url?: string;
  metadata?: any;
  created_at: string;
  updated_at: string;
}

export interface DatabaseAppCertificate {
  id: string;
  app_id: string;
  certificate_type: 'security' | 'compliance' | 'verification';
  certificate_hash: string;
  ipfs_hash?: string;
  ethereum_tx_hash?: string;
  blockchain_network: string;
  issued_at: string;
  expires_at?: string;
  issuer: string;
  metadata?: any;
  certificate_data?: any;
  created_at: string;
  updated_at: string;
}

export interface DatabaseWebhookEvent {
  id: string;
  app_id?: string;
  pipeline_run_id?: string;
  event_type: string;
  event_data: any;
  source: string;
  processed: boolean;
  processed_at?: string;
  error_message?: string;
  retry_count: number;
  created_at: string;
}

export interface DatabaseAppReport {
  id: string;
  app_id: string;
  pipeline_run_id: string;
  report_type: 'security' | 'compliance' | 'performance' | 'summary';
  report_version: string;
  report_data: any;
  file_path?: string;
  file_size?: number;
  ipfs_hash?: string;
  ethereum_tx_hash?: string;
  is_public: boolean;
  generated_at: string;
  published_at?: string;
  created_at: string;
}

// Database operations class
export class PipelineDatabase {
  private database = db.getDatabase();

  // Pipeline Runs CRUD operations
  async createPipelineRun(data: Omit<DatabasePipelineRun, 'id' | 'submitted_at' | 'updated_at'>): Promise<string> {
    const id = this.generateId();
    const now = new Date().toISOString();
    
    const stmt = this.database.prepare(`
      INSERT INTO pipeline_runs (
        id, name, domain, ens, description, repository_url, commit_sha,
        github_webhook_payload, status, submitted_at, started_at, completed_at,
        attestation_hash, tx_hash, created_by, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      data.name,
      data.domain,
      data.ens || null,
      data.description || null,
      data.repository_url || null,
      data.commit_sha || null,
      data.github_webhook_payload ? JSON.stringify(data.github_webhook_payload) : null,
      data.status,
      now,
      data.started_at || null,
      data.completed_at || null,
      data.attestation_hash || null,
      data.tx_hash || null,
      data.created_by || null,
      now
    );
    
    return id;
  }

  async getPipelineRun(id: string): Promise<DatabasePipelineRun | null> {
    const stmt = this.database.prepare('SELECT * FROM pipeline_runs WHERE id = ?');
    const result = stmt.get(id) as DatabasePipelineRun | undefined;
    
    if (!result) return null;
    
    // Parse JSON fields
    if (result.github_webhook_payload) {
      result.github_webhook_payload = JSON.parse(result.github_webhook_payload as any);
    }
    
    return result;
  }

  async updatePipelineRun(id: string, updates: Partial<DatabasePipelineRun>): Promise<boolean> {
    const fields = Object.keys(updates).filter(key => key !== 'id' && key !== 'submitted_at');
    if (fields.length === 0) return true;
    
    const setClause = fields.map(field => `${field} = ?`).join(', ');
    const values = fields.map(field => {
      const value = updates[field as keyof DatabasePipelineRun];
      if (field === 'github_webhook_payload' && value) {
        return JSON.stringify(value);
      }
      return value;
    });
    
    const stmt = this.database.prepare(`
      UPDATE pipeline_runs 
      SET ${setClause}, updated_at = ? 
      WHERE id = ?
    `);
    
    const result = stmt.run(...values, new Date().toISOString(), id);
    return result.changes > 0;
  }

  async deletePipelineRun(id: string): Promise<boolean> {
    const stmt = this.database.prepare('DELETE FROM pipeline_runs WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  async listPipelineRuns(filters?: {
    status?: RequestStatus | 'failed' | 'cancelled';
    limit?: number;
    offset?: number;
    orderBy?: 'submitted_at' | 'updated_at';
    order?: 'ASC' | 'DESC';
  }): Promise<DatabasePipelineRun[]> {
    let query = 'SELECT * FROM pipeline_runs';
    const conditions: string[] = [];
    const params: any[] = [];
    
    if (filters?.status) {
      conditions.push('status = ?');
      params.push(filters.status);
    }
    
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    
    const orderBy = filters?.orderBy || 'submitted_at';
    const order = filters?.order || 'DESC';
    query += ` ORDER BY ${orderBy} ${order}`;
    
    if (filters?.limit) {
      query += ' LIMIT ?';
      params.push(filters.limit);
      
      if (filters.offset) {
        query += ' OFFSET ?';
        params.push(filters.offset);
      }
    }
    
    const stmt = this.database.prepare(query);
    const results = stmt.all(...params) as DatabasePipelineRun[];
    
    // Parse JSON fields
    return results.map(result => {
      if (result.github_webhook_payload) {
        result.github_webhook_payload = JSON.parse(result.github_webhook_payload as any);
      }
      return result;
    });
  }

  // Pipeline Steps operations
  async createPipelineStep(data: Omit<DatabasePipelineStep, 'id' | 'created_at' | 'updated_at'>): Promise<string> {
    const id = this.generateId();
    const now = new Date().toISOString();
    
    const stmt = this.database.prepare(`
      INSERT INTO pipeline_steps (
        id, pipeline_run_id, step_name, step_order, status, description,
        started_at, completed_at, error_message, metadata, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      data.pipeline_run_id,
      data.step_name,
      data.step_order,
      data.status,
      data.description || null,
      data.started_at || null,
      data.completed_at || null,
      data.error_message || null,
      data.metadata ? JSON.stringify(data.metadata) : null,
      now,
      now
    );
    
    return id;
  }

  async getPipelineSteps(pipelineRunId: string): Promise<DatabasePipelineStep[]> {
    const stmt = this.database.prepare(`
      SELECT * FROM pipeline_steps 
      WHERE pipeline_run_id = ? 
      ORDER BY step_order ASC
    `);
    
    const results = stmt.all(pipelineRunId) as DatabasePipelineStep[];
    
    // Parse JSON fields
    return results.map(result => {
      if (result.metadata) {
        result.metadata = JSON.parse(result.metadata as any);
      }
      return result;
    });
  }

  async updatePipelineStep(id: string, updates: Partial<DatabasePipelineStep>): Promise<boolean> {
    const fields = Object.keys(updates).filter(key => key !== 'id' && key !== 'created_at');
    if (fields.length === 0) return true;
    
    const setClause = fields.map(field => `${field} = ?`).join(', ');
    const values = fields.map(field => {
      const value = updates[field as keyof DatabasePipelineStep];
      if (field === 'metadata' && value) {
        return JSON.stringify(value);
      }
      return value;
    });
    
    const stmt = this.database.prepare(`
      UPDATE pipeline_steps 
      SET ${setClause}, updated_at = ? 
      WHERE id = ?
    `);
    
    const result = stmt.run(...values, new Date().toISOString(), id);
    return result.changes > 0;
  }

  // Issues operations
  async createIssue(data: Omit<DatabaseIssue, 'id' | 'created_at' | 'updated_at'>): Promise<string> {
    const id = this.generateId();
    const now = new Date().toISOString();
    
    const stmt = this.database.prepare(`
      INSERT INTO issues (
        id, pipeline_run_id, severity, title, description, category,
        suggested_fix, file_path, line_number, rule_id, metadata, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      data.pipeline_run_id,
      data.severity,
      data.title,
      data.description,
      data.category,
      data.suggested_fix || null,
      data.file_path || null,
      data.line_number || null,
      data.rule_id || null,
      data.metadata ? JSON.stringify(data.metadata) : null,
      now,
      now
    );
    
    return id;
  }

  async getIssues(pipelineRunId: string): Promise<DatabaseIssue[]> {
    const stmt = this.database.prepare(`
      SELECT * FROM issues 
      WHERE pipeline_run_id = ? 
      ORDER BY severity DESC, created_at ASC
    `);
    
    const results = stmt.all(pipelineRunId) as DatabaseIssue[];
    
    // Parse JSON fields
    return results.map(result => {
      if (result.metadata) {
        result.metadata = JSON.parse(result.metadata as any);
      }
      return result;
    });
  }

  // Pipeline Templates operations
  async getDefaultPipelineTemplate(): Promise<DatabasePipelineTemplate | null> {
    const stmt = this.database.prepare('SELECT * FROM pipeline_templates WHERE is_default = TRUE LIMIT 1');
    const result = stmt.get() as DatabasePipelineTemplate | undefined;
    
    if (!result) return null;
    
    // Parse steps JSON
    result.steps = JSON.parse(result.steps as any);
    
    return result;
  }

  // Utility methods
  private generateId(): string {
    return Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
  }

  private generateAppId(): string {
    // Generate a more user-friendly app ID
    const prefix = 'APP';
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substr(2, 4).toUpperCase();
    return `${prefix}-${timestamp}-${random}`;
  }

  // Consumer Apps operations
  async createConsumerApp(data: Omit<DatabaseConsumerApp, 'id' | 'app_id' | 'submitted_at' | 'created_at' | 'updated_at'>): Promise<{ id: string; app_id: string }> {
    const id = this.generateId();
    const app_id = this.generateAppId();
    const now = new Date().toISOString();
    
    const stmt = this.database.prepare(`
      INSERT INTO consumer_apps (
        id, app_id, name, domain, repository_url, github_repo, description,
        owner_email, owner_name, status, submitted_at, metadata, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      app_id,
      data.name,
      data.domain,
      data.repository_url,
      data.github_repo,
      data.description || null,
      data.owner_email,
      data.owner_name || null,
      data.status,
      now,
      data.metadata ? JSON.stringify(data.metadata) : null,
      now,
      now
    );
    
    return { id, app_id };
  }

  async getConsumerApp(appId: string): Promise<DatabaseConsumerApp | null> {
    const stmt = this.database.prepare('SELECT * FROM consumer_apps WHERE app_id = ?');
    const result = stmt.get(appId) as DatabaseConsumerApp | undefined;
    
    if (!result) return null;
    
    // Parse JSON fields
    if (result.metadata) {
      result.metadata = JSON.parse(result.metadata as any);
    }
    
    return result;
  }

  async updateConsumerApp(appId: string, updates: Partial<DatabaseConsumerApp>): Promise<boolean> {
    const fields = Object.keys(updates).filter(key => key !== 'id' && key !== 'app_id' && key !== 'submitted_at' && key !== 'created_at');
    if (fields.length === 0) return true;
    
    const setClause = fields.map(field => `${field} = ?`).join(', ');
    const values = fields.map(field => {
      const value = updates[field as keyof DatabaseConsumerApp];
      if (field === 'metadata' && value) {
        return JSON.stringify(value);
      }
      return value;
    });
    
    const stmt = this.database.prepare(`
      UPDATE consumer_apps 
      SET ${setClause}, updated_at = ? 
      WHERE app_id = ?
    `);
    
    const result = stmt.run(...values, new Date().toISOString(), appId);
    return result.changes > 0;
  }

  async listConsumerApps(filters?: {
    status?: string;
    owner_email?: string;
    limit?: number;
    offset?: number;
  }): Promise<DatabaseConsumerApp[]> {
    let query = 'SELECT * FROM consumer_apps';
    const conditions: string[] = [];
    const params: any[] = [];
    
    if (filters?.status) {
      conditions.push('status = ?');
      params.push(filters.status);
    }
    
    if (filters?.owner_email) {
      conditions.push('owner_email = ?');
      params.push(filters.owner_email);
    }
    
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    
    query += ' ORDER BY submitted_at DESC';
    
    if (filters?.limit) {
      query += ' LIMIT ?';
      params.push(filters.limit);
      
      if (filters.offset) {
        query += ' OFFSET ?';
        params.push(filters.offset);
      }
    }
    
    const stmt = this.database.prepare(query);
    const results = stmt.all(...params) as DatabaseConsumerApp[];
    
    // Parse JSON fields
    return results.map(result => {
      if (result.metadata) {
        result.metadata = JSON.parse(result.metadata as any);
      }
      return result;
    });
  }

  // App Certificates operations
  async createAppCertificate(data: Omit<DatabaseAppCertificate, 'id' | 'issued_at' | 'created_at' | 'updated_at'>): Promise<string> {
    const id = this.generateId();
    const now = new Date().toISOString();
    
    const stmt = this.database.prepare(`
      INSERT INTO app_certificates (
        id, app_id, certificate_type, certificate_hash, ipfs_hash, ethereum_tx_hash,
        blockchain_network, issued_at, expires_at, issuer, metadata, certificate_data, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      data.app_id,
      data.certificate_type,
      data.certificate_hash,
      data.ipfs_hash || null,
      data.ethereum_tx_hash || null,
      data.blockchain_network,
      now,
      data.expires_at || null,
      data.issuer,
      data.metadata ? JSON.stringify(data.metadata) : null,
      data.certificate_data ? JSON.stringify(data.certificate_data) : null,
      now,
      now
    );
    
    return id;
  }

  async getAppCertificates(appId: string): Promise<DatabaseAppCertificate[]> {
    const stmt = this.database.prepare(`
      SELECT * FROM app_certificates 
      WHERE app_id = ? 
      ORDER BY issued_at DESC
    `);
    
    const results = stmt.all(appId) as DatabaseAppCertificate[];
    
    // Parse JSON fields
    return results.map(result => {
      if (result.metadata) {
        result.metadata = JSON.parse(result.metadata as any);
      }
      if (result.certificate_data) {
        result.certificate_data = JSON.parse(result.certificate_data as any);
      }
      return result;
    });
  }

  // Webhook Events operations
  async createWebhookEvent(data: Omit<DatabaseWebhookEvent, 'id' | 'created_at'>): Promise<string> {
    const id = this.generateId();
    const now = new Date().toISOString();
    
    const stmt = this.database.prepare(`
      INSERT INTO webhook_events (
        id, app_id, pipeline_run_id, event_type, event_data, source,
        processed, processed_at, error_message, retry_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      data.app_id || null,
      data.pipeline_run_id || null,
      data.event_type,
      JSON.stringify(data.event_data),
      data.source,
      data.processed,
      data.processed_at || null,
      data.error_message || null,
      data.retry_count,
      now
    );
    
    return id;
  }

  // App Reports operations
  async createAppReport(data: Omit<DatabaseAppReport, 'id' | 'generated_at' | 'created_at'>): Promise<string> {
    const id = this.generateId();
    const now = new Date().toISOString();
    
    const stmt = this.database.prepare(`
      INSERT INTO app_reports (
        id, app_id, pipeline_run_id, report_type, report_version, report_data,
        file_path, file_size, ipfs_hash, ethereum_tx_hash, is_public,
        generated_at, published_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      data.app_id,
      data.pipeline_run_id,
      data.report_type,
      data.report_version,
      JSON.stringify(data.report_data),
      data.file_path || null,
      data.file_size || null,
      data.ipfs_hash || null,
      data.ethereum_tx_hash || null,
      data.is_public,
      now,
      data.published_at || null,
      now
    );
    
    return id;
  }

  async getAppReports(appId: string): Promise<DatabaseAppReport[]> {
    const stmt = this.database.prepare(`
      SELECT * FROM app_reports 
      WHERE app_id = ? 
      ORDER BY generated_at DESC
    `);
    
    const results = stmt.all(appId) as DatabaseAppReport[];
    
    // Parse JSON fields
    return results.map(result => {
      result.report_data = JSON.parse(result.report_data as any);
      return result;
    });
  }

  async getDatabaseStats(): Promise<{
    pipelineRuns: number;
    pipelineSteps: number;
    issues: number;
    artifacts: number;
    logs: number;
    consumerApps: number;
    certificates: number;
    webhookEvents: number;
    reports: number;
  }> {
    const pipelineRunsStmt = this.database.prepare('SELECT COUNT(*) as count FROM pipeline_runs');
    const pipelineStepsStmt = this.database.prepare('SELECT COUNT(*) as count FROM pipeline_steps');
    const issuesStmt = this.database.prepare('SELECT COUNT(*) as count FROM issues');
    const artifactsStmt = this.database.prepare('SELECT COUNT(*) as count FROM pipeline_artifacts');
    const logsStmt = this.database.prepare('SELECT COUNT(*) as count FROM pipeline_logs');
    const consumerAppsStmt = this.database.prepare('SELECT COUNT(*) as count FROM consumer_apps');
    const certificatesStmt = this.database.prepare('SELECT COUNT(*) as count FROM app_certificates');
    const webhookEventsStmt = this.database.prepare('SELECT COUNT(*) as count FROM webhook_events');
    const reportsStmt = this.database.prepare('SELECT COUNT(*) as count FROM app_reports');
    
    return {
      pipelineRuns: (pipelineRunsStmt.get() as { count: number }).count,
      pipelineSteps: (pipelineStepsStmt.get() as { count: number }).count,
      issues: (issuesStmt.get() as { count: number }).count,
      artifacts: (artifactsStmt.get() as { count: number }).count,
      logs: (logsStmt.get() as { count: number }).count,
      consumerApps: (consumerAppsStmt.get() as { count: number }).count,
      certificates: (certificatesStmt.get() as { count: number }).count,
      webhookEvents: (webhookEventsStmt.get() as { count: number }).count,
      reports: (reportsStmt.get() as { count: number }).count,
    };
  }

  // Logging operations
  async createLog(data: Omit<DatabasePipelineLog, 'id' | 'created_at'>): Promise<string> {
    const id = this.generateId();
    const now = new Date().toISOString();
    
    const stmt = this.database.prepare(`
      INSERT INTO pipeline_logs (
        id, pipeline_run_id, step_id, level, message, context, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id,
      data.pipeline_run_id,
      data.step_id || null,
      data.level,
      data.message,
      data.context ? JSON.stringify(data.context) : null,
      now
    );
    
    return id;
  }

  async getLogs(pipelineRunId: string, stepId?: string): Promise<DatabasePipelineLog[]> {
    let query = 'SELECT * FROM pipeline_logs WHERE pipeline_run_id = ?';
    const params: any[] = [pipelineRunId];
    
    if (stepId) {
      query += ' AND step_id = ?';
      params.push(stepId);
    }
    
    query += ' ORDER BY created_at ASC';
    
    const stmt = this.database.prepare(query);
    const results = stmt.all(...params) as DatabasePipelineLog[];
    
    // Parse JSON fields
    return results.map(result => {
      if (result.context) {
        result.context = JSON.parse(result.context as any);
      }
      return result;
    });
  }
}

// Export singleton instance
export const pipelineDb = new PipelineDatabase();
