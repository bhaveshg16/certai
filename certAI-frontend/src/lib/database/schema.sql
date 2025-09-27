-- CertAI Pipeline Database Schema
-- This schema supports both previous pipeline runs and new pipeline creation

-- Pipeline Runs Table
CREATE TABLE IF NOT EXISTS pipeline_runs (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    domain TEXT NOT NULL,
    ens TEXT,
    description TEXT,
    repository_url TEXT,
    commit_sha TEXT,
    github_webhook_payload JSON,
    status TEXT NOT NULL CHECK (status IN ('pending', 'in-progress', 'completed', 'failed', 'cancelled')),
    submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    started_at DATETIME,
    completed_at DATETIME,
    attestation_hash TEXT,
    tx_hash TEXT,
    created_by TEXT,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Pipeline Steps Table
CREATE TABLE IF NOT EXISTS pipeline_steps (
    id TEXT PRIMARY KEY,
    pipeline_run_id TEXT NOT NULL,
    step_name TEXT NOT NULL,
    step_order INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('pending', 'running', 'completed', 'failed', 'skipped')),
    description TEXT,
    started_at DATETIME,
    completed_at DATETIME,
    error_message TEXT,
    metadata JSON,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pipeline_run_id) REFERENCES pipeline_runs(id) ON DELETE CASCADE
);

-- Issues Table
CREATE TABLE IF NOT EXISTS issues (
    id TEXT PRIMARY KEY,
    pipeline_run_id TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('smart-contract', 'frontend', 'tracker', 'security', 'performance', 'dependency')),
    suggested_fix TEXT,
    file_path TEXT,
    line_number INTEGER,
    rule_id TEXT,
    metadata JSON,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pipeline_run_id) REFERENCES pipeline_runs(id) ON DELETE CASCADE
);

-- Pipeline Templates Table (for defining standard pipeline configurations)
CREATE TABLE IF NOT EXISTS pipeline_templates (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    steps JSON NOT NULL, -- Array of step definitions
    is_default BOOLEAN DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Pipeline Run Artifacts Table (for storing files, reports, etc.)
CREATE TABLE IF NOT EXISTS pipeline_artifacts (
    id TEXT PRIMARY KEY,
    pipeline_run_id TEXT NOT NULL,
    artifact_type TEXT NOT NULL CHECK (artifact_type IN ('repository', 'scan-report', 'attestation', 'logs', 'evidence')),
    file_path TEXT NOT NULL,
    file_size INTEGER,
    mime_type TEXT,
    checksum TEXT,
    metadata JSON,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pipeline_run_id) REFERENCES pipeline_runs(id) ON DELETE CASCADE
);

-- Pipeline Run Logs Table (for detailed execution logs)
CREATE TABLE IF NOT EXISTS pipeline_logs (
    id TEXT PRIMARY KEY,
    pipeline_run_id TEXT NOT NULL,
    step_id TEXT,
    level TEXT NOT NULL CHECK (level IN ('debug', 'info', 'warn', 'error')),
    message TEXT NOT NULL,
    context JSON,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pipeline_run_id) REFERENCES pipeline_runs(id) ON DELETE CASCADE,
    FOREIGN KEY (step_id) REFERENCES pipeline_steps(id) ON DELETE CASCADE
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_pipeline_runs_status ON pipeline_runs(status);
CREATE INDEX IF NOT EXISTS idx_pipeline_runs_submitted_at ON pipeline_runs(submitted_at);
CREATE INDEX IF NOT EXISTS idx_pipeline_runs_domain ON pipeline_runs(domain);
CREATE INDEX IF NOT EXISTS idx_pipeline_steps_run_id ON pipeline_steps(pipeline_run_id);
CREATE INDEX IF NOT EXISTS idx_pipeline_steps_status ON pipeline_steps(status);
CREATE INDEX IF NOT EXISTS idx_issues_run_id ON issues(pipeline_run_id);
CREATE INDEX IF NOT EXISTS idx_issues_severity ON issues(severity);
CREATE INDEX IF NOT EXISTS idx_issues_category ON issues(category);
CREATE INDEX IF NOT EXISTS idx_pipeline_artifacts_run_id ON pipeline_artifacts(pipeline_run_id);
CREATE INDEX IF NOT EXISTS idx_pipeline_logs_run_id ON pipeline_logs(pipeline_run_id);
CREATE INDEX IF NOT EXISTS idx_pipeline_logs_created_at ON pipeline_logs(created_at);

-- Consumer Apps Table (for public-facing app submissions)
CREATE TABLE IF NOT EXISTS consumer_apps (
    id TEXT PRIMARY KEY,
    app_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    domain TEXT NOT NULL,
    repository_url TEXT NOT NULL,
    github_repo TEXT NOT NULL,
    description TEXT,
    owner_email TEXT NOT NULL,
    owner_name TEXT,
    status TEXT NOT NULL CHECK (status IN ('submitted', 'processing', 'verified', 'rejected', 'certified')),
    submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    processed_at DATETIME,
    verified_at DATETIME,
    certified_at DATETIME,
    pipeline_run_id TEXT,
    certificate_hash TEXT,
    certificate_ipfs_hash TEXT,
    ethereum_tx_hash TEXT,
    public_report_url TEXT,
    private_report_url TEXT,
    metadata JSON,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pipeline_run_id) REFERENCES pipeline_runs(id) ON DELETE SET NULL
);

-- App Certificates Table (for storing certificate details)
CREATE TABLE IF NOT EXISTS app_certificates (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL,
    certificate_type TEXT NOT NULL CHECK (certificate_type IN ('security', 'compliance', 'verification')),
    certificate_hash TEXT UNIQUE NOT NULL,
    ipfs_hash TEXT,
    ethereum_tx_hash TEXT,
    blockchain_network TEXT DEFAULT 'ethereum',
    issued_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at DATETIME,
    issuer TEXT DEFAULT 'CertAI',
    metadata JSON,
    certificate_data JSON,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (app_id) REFERENCES consumer_apps(app_id) ON DELETE CASCADE
);

-- Webhook Events Table (for backend notifications)
CREATE TABLE IF NOT EXISTS webhook_events (
    id TEXT PRIMARY KEY,
    app_id TEXT,
    pipeline_run_id TEXT,
    event_type TEXT NOT NULL,
    event_data JSON NOT NULL,
    source TEXT NOT NULL, -- 'backend', 'github', 'admin', etc.
    processed BOOLEAN DEFAULT FALSE,
    processed_at DATETIME,
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (app_id) REFERENCES consumer_apps(app_id) ON DELETE CASCADE,
    FOREIGN KEY (pipeline_run_id) REFERENCES pipeline_runs(id) ON DELETE CASCADE
);

-- App Reports Table (for storing verification reports)
CREATE TABLE IF NOT EXISTS app_reports (
    id TEXT PRIMARY KEY,
    app_id TEXT NOT NULL,
    pipeline_run_id TEXT NOT NULL,
    report_type TEXT NOT NULL CHECK (report_type IN ('security', 'compliance', 'performance', 'summary')),
    report_version TEXT DEFAULT '1.0',
    report_data JSON NOT NULL,
    file_path TEXT,
    file_size INTEGER,
    ipfs_hash TEXT,
    ethereum_tx_hash TEXT,
    is_public BOOLEAN DEFAULT FALSE,
    generated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    published_at DATETIME,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (app_id) REFERENCES consumer_apps(app_id) ON DELETE CASCADE,
    FOREIGN KEY (pipeline_run_id) REFERENCES pipeline_runs(id) ON DELETE CASCADE
);

-- Additional indexes for consumer apps
CREATE INDEX IF NOT EXISTS idx_consumer_apps_app_id ON consumer_apps(app_id);
CREATE INDEX IF NOT EXISTS idx_consumer_apps_status ON consumer_apps(status);
CREATE INDEX IF NOT EXISTS idx_consumer_apps_owner_email ON consumer_apps(owner_email);
CREATE INDEX IF NOT EXISTS idx_consumer_apps_domain ON consumer_apps(domain);
CREATE INDEX IF NOT EXISTS idx_consumer_apps_submitted_at ON consumer_apps(submitted_at);
CREATE INDEX IF NOT EXISTS idx_app_certificates_app_id ON app_certificates(app_id);
CREATE INDEX IF NOT EXISTS idx_app_certificates_certificate_hash ON app_certificates(certificate_hash);
CREATE INDEX IF NOT EXISTS idx_webhook_events_app_id ON webhook_events(app_id);
CREATE INDEX IF NOT EXISTS idx_webhook_events_pipeline_run_id ON webhook_events(pipeline_run_id);
CREATE INDEX IF NOT EXISTS idx_webhook_events_processed ON webhook_events(processed);
CREATE INDEX IF NOT EXISTS idx_app_reports_app_id ON app_reports(app_id);
CREATE INDEX IF NOT EXISTS idx_app_reports_pipeline_run_id ON app_reports(pipeline_run_id);
CREATE INDEX IF NOT EXISTS idx_app_reports_type ON app_reports(report_type);

-- Insert default pipeline template
INSERT OR IGNORE INTO pipeline_templates (id, name, description, steps, is_default) VALUES (
    'default-verification-pipeline',
    'Default Verification Pipeline',
    'Standard pipeline for verifying dApp projects',
    '[
        {
            "id": "ownership",
            "name": "Ownership Proof Check",
            "description": "Verify domain ownership and ENS resolution",
            "order": 1,
            "required": true,
            "timeout_minutes": 30
        },
        {
            "id": "ai-scan",
            "name": "Automated AI Scan",
            "description": "Scan contracts, frontend, and trackers for security issues",
            "order": 2,
            "required": true,
            "timeout_minutes": 60
        },
        {
            "id": "issues-review",
            "name": "Issues Found Review",
            "description": "Review and categorize detected issues",
            "order": 3,
            "required": true,
            "timeout_minutes": 15
        },
        {
            "id": "human-verification",
            "name": "Final Human Verification",
            "description": "Manual review and final approval",
            "order": 4,
            "required": true,
            "timeout_minutes": 120
        }
    ]',
    TRUE
);
