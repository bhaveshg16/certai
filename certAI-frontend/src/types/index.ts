export type RequestStatus = 'pending' | 'in-progress' | 'completed';

export type StepStatus = 'pending' | 'running' | 'completed' | 'failed';

export type IssueSeverity = 'low' | 'medium' | 'high' | 'critical';

export type IssueCategory = 'smart-contract' | 'frontend' | 'tracker' | 'security' | 'performance';

export interface VerificationRequest {
  id: string;
  name: string;
  domain: string;
  ens: string;
  submittedAt: string;
  status: RequestStatus;
  description: string;
  attestationHash?: string;
  txHash?: string;
}

export interface PipelineStep {
  id: string;
  name: string;
  status: StepStatus;
  description: string;
  completedAt: string | null;
}

export interface Pipeline {
  steps: PipelineStep[];
}

export interface Issue {
  id: string;
  severity: IssueSeverity;
  title: string;
  description: string;
  category: IssueCategory;
  suggestedFix: string;
}

export interface RequestDetail extends VerificationRequest {
  pipeline: Pipeline;
  issues: Issue[];
}

export interface VerificationResponse {
  success: boolean;
  requestId: string;
  txHash: string;
  attestationHash: string;
  message: string;
}
