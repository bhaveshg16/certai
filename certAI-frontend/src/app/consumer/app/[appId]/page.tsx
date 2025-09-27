'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import Link from 'next/link';

interface AppDetails {
  app: {
    app_id: string;
    name: string;
    domain: string;
    description: string;
    status: string;
    submitted_at: string;
    processed_at?: string;
    verified_at?: string;
    certified_at?: string;
    certificate_hash?: string;
    certificate_ipfs_hash?: string;
    ethereum_tx_hash?: string;
    public_report_url?: string;
  };
  pipeline?: {
    pipelineRun: any;
    steps: any[];
    issues: any[];
  };
  certificates: any[];
  reports: any[];
}

export default function AppTrackingPage() {
  const params = useParams();
  const appId = params.appId as string;
  const [appDetails, setAppDetails] = useState<AppDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAppDetails = async () => {
      try {
        const response = await fetch(`/api/consumer/apps/${appId}`);
        if (!response.ok) {
          throw new Error('App not found');
        }
        const result = await response.json();
        setAppDetails(result.data);
      } catch (error) {
        console.error('Failed to fetch app details:', error);
        toast.error('Failed to load app details');
      } finally {
        setLoading(false);
      }
    };

    if (appId) {
      fetchAppDetails();
    }
  }, [appId]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'submitted':
        return <Badge variant="outline">Submitted</Badge>;
      case 'processing':
        return <Badge variant="secondary">Processing</Badge>;
      case 'verified':
        return <Badge variant="default">Verified</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      case 'certified':
        return <Badge variant="default" className="bg-green-600">Certified</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'submitted':
        return 'bg-blue-500';
      case 'processing':
        return 'bg-yellow-500';
      case 'verified':
        return 'bg-green-500';
      case 'certified':
        return 'bg-green-600';
      case 'rejected':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const calculateProgress = () => {
    if (!appDetails?.pipeline?.steps) return 0;
    const completedSteps = appDetails.pipeline.steps.filter(step => step.status === 'completed').length;
    return (completedSteps / appDetails.pipeline.steps.length) * 100;
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="text-center py-12">
          <div className="text-lg text-gray-600">Loading app details...</div>
        </div>
      </div>
    );
  }

  if (!appDetails) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">App Not Found</h1>
          <p className="text-gray-600 mb-6">The app you're looking for doesn't exist or has been removed.</p>
          <Link href="/consumer">
            <Button>Submit New App</Button>
          </Link>
        </div>
      </div>
    );
  }

  const { app, pipeline, certificates, reports } = appDetails;

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-3xl font-bold text-gray-900">{app.name}</h1>
          {getStatusBadge(app.status)}
        </div>
        <p className="text-gray-600">{app.description}</p>
        <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
          <span>App ID: <code className="bg-gray-100 px-2 py-1 rounded">{app.app_id}</code></span>
          <span>Domain: {app.domain}</span>
        </div>
      </div>

      {/* Status Progress */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Verification Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Overall Progress</span>
              <span className="text-sm text-gray-500">{Math.round(calculateProgress())}%</span>
            </div>
            <Progress value={calculateProgress()} className="w-full" />
            
            {pipeline?.steps && (
              <div className="grid gap-2 mt-4">
                {pipeline.steps.map((step, index) => (
                  <div key={step.id} className="flex items-center space-x-3">
                    <div className={`w-4 h-4 rounded-full ${
                      step.status === 'completed' ? 'bg-green-500' :
                      step.status === 'running' ? 'bg-blue-500 animate-pulse' :
                      step.status === 'failed' ? 'bg-red-500' :
                      'bg-gray-300'
                    }`} />
                    <div className="flex-1">
                      <div className="text-sm font-medium">{step.step_name}</div>
                      <div className="text-xs text-gray-500">{step.description}</div>
                    </div>
                    <Badge variant={step.status === 'completed' ? 'default' : 'outline'}>
                      {step.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Timeline */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-green-500 rounded-full" />
              <div>
                <div className="font-medium">App Submitted</div>
                <div className="text-sm text-gray-500">{new Date(app.submitted_at).toLocaleString()}</div>
              </div>
            </div>
            
            {app.processed_at && (
              <div className="flex items-center space-x-3">
                <div className={`w-3 h-3 ${getStatusColor(app.status)} rounded-full`} />
                <div>
                  <div className="font-medium">Processing Started</div>
                  <div className="text-sm text-gray-500">{new Date(app.processed_at).toLocaleString()}</div>
                </div>
              </div>
            )}
            
            {app.verified_at && (
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-green-500 rounded-full" />
                <div>
                  <div className="font-medium">Verification Completed</div>
                  <div className="text-sm text-gray-500">{new Date(app.verified_at).toLocaleString()}</div>
                </div>
              </div>
            )}
            
            {app.certified_at && (
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-green-600 rounded-full" />
                <div>
                  <div className="font-medium">Certificate Issued</div>
                  <div className="text-sm text-gray-500">{new Date(app.certified_at).toLocaleString()}</div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Issues Found */}
      {pipeline?.issues && pipeline.issues.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Issues Found</CardTitle>
            <CardDescription>{pipeline.issues.length} issues detected during verification</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {pipeline.issues.map((issue) => (
                <div key={issue.id} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium">{issue.title}</h4>
                    <Badge variant={
                      issue.severity === 'critical' ? 'destructive' :
                      issue.severity === 'high' ? 'destructive' :
                      issue.severity === 'medium' ? 'secondary' :
                      'outline'
                    }>
                      {issue.severity}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{issue.description}</p>
                  {issue.suggested_fix && (
                    <div className="text-sm">
                      <strong>Suggested Fix:</strong> {issue.suggested_fix}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Certificates */}
      {certificates.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Certificates</CardTitle>
            <CardDescription>Your app's verification certificates</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {certificates.map((cert) => (
                <div key={cert.id} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium">{cert.certificate_type} Certificate</h4>
                    <Badge variant="default">Issued</Badge>
                  </div>
                  <div className="text-sm text-gray-600 space-y-1">
                    <div>Certificate Hash: <code className="bg-gray-100 px-2 py-1 rounded">{cert.certificate_hash}</code></div>
                    {cert.ipfs_hash && (
                      <div>IPFS Hash: <code className="bg-gray-100 px-2 py-1 rounded">{cert.ipfs_hash}</code></div>
                    )}
                    {cert.ethereum_tx_hash && (
                      <div>Ethereum TX: <code className="bg-gray-100 px-2 py-1 rounded">{cert.ethereum_tx_hash}</code></div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Reports */}
      {reports.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Reports</CardTitle>
            <CardDescription>Detailed verification reports</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {reports.map((report) => (
                <div key={report.id} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium">{report.report_type} Report</h4>
                    <div className="flex items-center space-x-2">
                      {report.is_public && <Badge variant="outline">Public</Badge>}
                      <Badge variant="secondary">v{report.report_version}</Badge>
                    </div>
                  </div>
                  <div className="text-sm text-gray-600">
                    Generated: {new Date(report.generated_at).toLocaleString()}
                  </div>
                  {report.ipfs_hash && (
                    <div className="mt-2">
                      <Button variant="outline" size="sm">
                        View Report
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <div className="flex space-x-4">
        <Link href="/consumer">
          <Button variant="outline">Submit Another App</Button>
        </Link>
        {app.status === 'certified' && (
          <Button>
            Download Certificate
          </Button>
        )}
      </div>
    </div>
  );
}
