'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import Link from 'next/link';
import { BackendStatus } from '@/components/backend-status';

export default function ConsumerHomePage() {
  const [formData, setFormData] = useState({
    name: '',
    domain: '',
    repository_url: '',
    description: '',
    owner_email: '',
    owner_name: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedAppId, setSubmittedAppId] = useState<string | null>(null);
  const [submissionStatus, setSubmissionStatus] = useState<'success' | 'backend-offline' | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/consumer/apps', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        // Handle backend unavailable error specifically
        if (response.status === 503 && result.details) {
          toast.error(result.error);
          toast.warning(result.details);
          // Still show the fallback app ID if available
          if (result.fallback_app_id) {
            setSubmittedAppId(result.fallback_app_id);
            setSubmissionStatus('backend-offline');
            toast.info('Your app was saved locally. Verification will start when backend is available.');
          }
          return;
        }
        
        throw new Error(result.error || result.details || 'Failed to submit app');
      }

      setSubmittedAppId(result.app_id);
      setSubmissionStatus('success');
      toast.success('App submitted successfully! Verification process has started.');
      
    } catch (error) {
      console.error('Submission error:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to submit app');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  if (submittedAppId) {
    const isBackendOffline = submissionStatus === 'backend-offline';
    
    return (
      <div className="max-w-2xl mx-auto">
        <Card className={isBackendOffline ? "border-yellow-200 bg-yellow-50" : "border-green-200 bg-green-50"}>
          <CardHeader>
            <CardTitle className={isBackendOffline ? "text-yellow-800 flex items-center" : "text-green-800 flex items-center"}>
              {isBackendOffline ? "⚠️ App Saved (Backend Offline)" : "✅ App Submitted Successfully!"}
            </CardTitle>
            <CardDescription className={isBackendOffline ? "text-yellow-700" : "text-green-700"}>
              {isBackendOffline 
                ? "Your app has been saved locally. Verification will start automatically when the backend service is available."
                : "Your app has been submitted for verification. We'll notify you when the process is complete."
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-white p-4 rounded-lg border">
              <Label className="text-sm font-medium text-gray-700">Your App ID</Label>
              <div className="mt-1 font-mono text-lg font-bold text-indigo-600">
                {submittedAppId}
              </div>
              <p className="text-sm text-gray-600 mt-2">
                Save this ID to track your app's verification status.
              </p>
            </div>
            
            <div className="flex space-x-4">
              <Link href={`/consumer/app/${submittedAppId}`}>
                <Button className="w-full">
                  Track Verification Status
                </Button>
              </Link>
              <Button 
                variant="outline" 
                onClick={() => {
                  setSubmittedAppId(null);
                  setSubmissionStatus(null);
                  setFormData({
                    name: '',
                    domain: '',
                    repository_url: '',
                    description: '',
                    owner_email: '',
                    owner_name: ''
                  });
                }}
                className="w-full"
              >
                Submit Another App
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Hero Section */}
      <div className="text-center mb-12">
        <div className="flex justify-center mb-4">
          <BackendStatus />
        </div>
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Get Your dApp Verified & Certified
        </h1>
        <p className="text-xl text-gray-600 mb-8">
          Submit your dApp for comprehensive security verification and receive a blockchain certificate
        </p>
        <div className="flex justify-center space-x-6">
          <div className="text-center">
            <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-2">
              <span className="text-indigo-600 font-bold">1</span>
            </div>
            <p className="text-sm font-medium">Submit App</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-2">
              <span className="text-indigo-600 font-bold">2</span>
            </div>
            <p className="text-sm font-medium">AI Analysis</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-2">
              <span className="text-indigo-600 font-bold">3</span>
            </div>
            <p className="text-sm font-medium">Get Certificate</p>
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="grid md:grid-cols-3 gap-6 mb-12">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">🔒 Security Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              Comprehensive security scanning of smart contracts, frontend code, and dependencies
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">📋 Compliance Check</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              Verify compliance with industry standards and best practices
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">🏆 Blockchain Certificate</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              Receive an immutable certificate stored on Ethereum and IPFS
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Submission Form */}
      <Card>
        <CardHeader>
          <CardTitle>Submit Your dApp for Verification</CardTitle>
          <CardDescription>
            Provide your app details and GitHub repository for verification
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="name">App Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="My Awesome dApp"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="domain">Domain *</Label>
                <Input
                  id="domain"
                  value={formData.domain}
                  onChange={(e) => handleInputChange('domain', e.target.value)}
                  placeholder="myapp.com"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="repository_url">GitHub Repository URL *</Label>
              <Input
                id="repository_url"
                type="url"
                value={formData.repository_url}
                onChange={(e) => handleInputChange('repository_url', e.target.value)}
                placeholder="https://github.com/username/repository"
                required
              />
              <p className="text-sm text-gray-500">
                Must be a public GitHub repository
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Brief description of your dApp..."
                rows={3}
              />
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="owner_email">Email Address *</Label>
                <Input
                  id="owner_email"
                  type="email"
                  value={formData.owner_email}
                  onChange={(e) => handleInputChange('owner_email', e.target.value)}
                  placeholder="your@email.com"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="owner_name">Your Name</Label>
                <Input
                  id="owner_name"
                  value={formData.owner_name}
                  onChange={(e) => handleInputChange('owner_name', e.target.value)}
                  placeholder="John Doe"
                />
              </div>
            </div>

            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2">What happens next?</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• We'll clone your repository and run security analysis</li>
                <li>• AI agents will scan for vulnerabilities and issues</li>
                <li>• You'll receive a detailed report and certificate</li>
                <li>• The certificate will be published to Ethereum and IPFS</li>
              </ul>
            </div>

            <Button 
              type="submit" 
              disabled={isSubmitting}
              className="w-full"
              size="lg"
            >
              {isSubmitting ? 'Submitting...' : 'Submit App for Verification'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Recent Verifications */}
      <div className="mt-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Recently Verified Apps</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Uniswap V3</CardTitle>
              <div className="flex items-center space-x-2">
                <Badge variant="default">Certified</Badge>
                <span className="text-sm text-gray-500">app.uniswap.org</span>
              </div>
            </CardHeader>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Compound Finance</CardTitle>
              <div className="flex items-center space-x-2">
                <Badge variant="default">Certified</Badge>
                <span className="text-sm text-gray-500">app.compound.finance</span>
              </div>
            </CardHeader>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Aave Protocol</CardTitle>
              <div className="flex items-center space-x-2">
                <Badge variant="secondary">In Progress</Badge>
                <span className="text-sm text-gray-500">app.aave.com</span>
              </div>
            </CardHeader>
          </Card>
        </div>
      </div>
    </div>
  );
}
