'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { RequestDetail, PipelineStep, StepStatus } from '@/types';
import { toast } from 'sonner';

interface PipelineViewProps {
  request: RequestDetail;
  onVerificationComplete: (txHash: string, attestationHash: string) => void;
}

export function PipelineView({ request, onVerificationComplete }: PipelineViewProps) {
  const [isVerifying, setIsVerifying] = useState(false);

  const getStepStatusBadge = (status: StepStatus) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline">Pending</Badge>;
      case 'running':
        return <Badge variant="secondary">Running</Badge>;
      case 'completed':
        return <Badge variant="default">Passed</Badge>;
      case 'failed':
        return <Badge variant="destructive">Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getStepIcon = (status: StepStatus) => {
    switch (status) {
      case 'pending':
        return <div className="w-3 h-3 rounded-full border-2 border-muted-foreground" />;
      case 'running':
        return <div className="w-3 h-3 rounded-full bg-blue-500 animate-pulse" />;
      case 'completed':
        return <div className="w-3 h-3 rounded-full bg-green-500" />;
      case 'failed':
        return <div className="w-3 h-3 rounded-full bg-red-500" />;
      default:
        return <div className="w-3 h-3 rounded-full border-2 border-muted-foreground" />;
    }
  };

  const calculateProgress = () => {
    const completedSteps = request.pipeline.steps.filter(step => step.status === 'completed').length;
    return (completedSteps / request.pipeline.steps.length) * 100;
  };

  const canVerify = () => {
    return request.pipeline.steps.every(step => step.status === 'completed');
  };

  const handleVerify = async () => {
    setIsVerifying(true);
    
    try {
      const response = await fetch('/api/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ requestId: request.id }),
      });

      const result = await response.json();

      if (result.success) {
        toast.success('Verification published to blockchain', {
          description: `Transaction: ${result.txHash}`,
        });
        onVerificationComplete(result.txHash, result.attestationHash);
      } else {
        toast.error('Failed to verify request');
      }
    } catch (error) {
      console.error('Verification error:', error);
      toast.error('Failed to verify request');
    } finally {
      setIsVerifying(false);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Not completed';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="space-y-6">
      {/* Request Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            {request.name}
            <Badge variant="outline">{request.status}</Badge>
          </CardTitle>
          <CardDescription>
            {request.description}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium">Domain</p>
              <p className="text-sm text-muted-foreground font-mono">{request.domain}</p>
            </div>
            <div>
              <p className="text-sm font-medium">ENS</p>
              <p className="text-sm text-muted-foreground font-mono">{request.ens}</p>
            </div>
            <div>
              <p className="text-sm font-medium">Submitted At</p>
              <p className="text-sm text-muted-foreground">{formatDate(request.submittedAt)}</p>
            </div>
            <div>
              <p className="text-sm font-medium">Request ID</p>
              <p className="text-sm text-muted-foreground font-mono">{request.id}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Pipeline Progress */}
      <Card>
        <CardHeader>
          <CardTitle>Verification Pipeline</CardTitle>
          <CardDescription>
            Step-by-step verification process
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Overall Progress</span>
              <span className="text-sm text-muted-foreground">
                {Math.round(calculateProgress())}%
              </span>
            </div>
            <Progress value={calculateProgress()} className="w-full" />
            
            <div className="space-y-3">
              {request.pipeline.steps.map((step, index) => (
                <div key={step.id} className="flex items-start space-x-3 p-3 rounded-lg border">
                  <div className="flex items-center space-x-2">
                    {getStepIcon(step.status)}
                    <span className="text-sm font-medium text-muted-foreground">
                      {index + 1}
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">{step.name}</h4>
                      {getStepStatusBadge(step.status)}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {step.description}
                    </p>
                    {step.completedAt && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Completed: {formatDate(step.completedAt)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Human Verification */}
      {canVerify() && (
        <Card>
          <CardHeader>
            <CardTitle>Final Verification</CardTitle>
            <CardDescription>
              All automated checks have passed. Click below to publish the verification to the blockchain.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={handleVerify}
              disabled={isVerifying}
              className="w-full"
              size="lg"
            >
              {isVerifying ? 'Publishing to Blockchain...' : 'Verify & Publish'}
            </Button>
            <p className="text-xs text-muted-foreground mt-2 text-center">
              This will create an on-chain attestation and mark the dapp as verified
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
