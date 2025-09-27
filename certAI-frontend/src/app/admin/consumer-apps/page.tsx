'use client';

import { useState, useEffect } from 'react';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import Link from 'next/link';

interface ConsumerApp {
  app_id: string;
  name: string;
  domain: string;
  repository_url: string;
  description?: string;
  owner_email: string;
  owner_name?: string;
  status: string;
  submitted_at: string;
  processed_at?: string;
  verified_at?: string;
  certified_at?: string;
  certificate_hash?: string;
  ethereum_tx_hash?: string;
}

export default function ConsumerAppsPage() {
  const [apps, setApps] = useState<ConsumerApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    const fetchApps = async () => {
      try {
        const url = filter === 'all' ? '/api/consumer/apps' : `/api/consumer/apps?status=${filter}`;
        const response = await fetch(url);
        const data = await response.json();
        setApps(data.data || []);
      } catch (error) {
        console.error('Failed to fetch consumer apps:', error);
        toast.error('Failed to load consumer apps');
      } finally {
        setLoading(false);
      }
    };

    fetchApps();
  }, [filter]);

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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleStatusChange = async (appId: string, newStatus: string) => {
    try {
      const response = await fetch(`/api/consumer/apps/${appId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        throw new Error('Failed to update status');
      }

      // Refresh the apps list
      const url = filter === 'all' ? '/api/consumer/apps' : `/api/consumer/apps?status=${filter}`;
      const refreshResponse = await fetch(url);
      const data = await refreshResponse.json();
      setApps(data.data || []);

      toast.success('App status updated successfully');
    } catch (error) {
      console.error('Failed to update app status:', error);
      toast.error('Failed to update app status');
    }
  };

  const getStatusCounts = () => {
    const counts = {
      all: apps.length,
      submitted: 0,
      processing: 0,
      verified: 0,
      rejected: 0,
      certified: 0
    };

    apps.forEach(app => {
      counts[app.status as keyof typeof counts]++;
    });

    return counts;
  };

  const statusCounts = getStatusCounts();

  if (loading) {
    return (
      <>
        <Header
          title="Consumer Apps"
          description="Manage apps submitted by consumers"
        />
        <div className="flex-1 overflow-auto p-6">
          <div className="flex items-center justify-center">
            <div className="text-muted-foreground">Loading consumer apps...</div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Header
        title="Consumer Apps"
        description="Manage apps submitted by consumers"
      />
      
      <div className="flex-1 overflow-auto p-6">
        {/* Stats Cards */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-5 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Apps</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{statusCounts.all}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Submitted</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{statusCounts.submitted}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Processing</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{statusCounts.processing}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Verified</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{statusCounts.verified}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Certified</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{statusCounts.certified}</div>
            </CardContent>
          </Card>
        </div>

        {/* Filter Buttons */}
        <div className="flex space-x-2 mb-6">
          <Button
            variant={filter === 'all' ? 'default' : 'outline'}
            onClick={() => setFilter('all')}
            size="sm"
          >
            All ({statusCounts.all})
          </Button>
          <Button
            variant={filter === 'submitted' ? 'default' : 'outline'}
            onClick={() => setFilter('submitted')}
            size="sm"
          >
            Submitted ({statusCounts.submitted})
          </Button>
          <Button
            variant={filter === 'processing' ? 'default' : 'outline'}
            onClick={() => setFilter('processing')}
            size="sm"
          >
            Processing ({statusCounts.processing})
          </Button>
          <Button
            variant={filter === 'verified' ? 'default' : 'outline'}
            onClick={() => setFilter('verified')}
            size="sm"
          >
            Verified ({statusCounts.verified})
          </Button>
          <Button
            variant={filter === 'certified' ? 'default' : 'outline'}
            onClick={() => setFilter('certified')}
            size="sm"
          >
            Certified ({statusCounts.certified})
          </Button>
        </div>

        {/* Apps Table */}
        <Card>
          <CardHeader>
            <CardTitle>Consumer Apps</CardTitle>
            <CardDescription>
              {apps.length} app{apps.length !== 1 ? 's' : ''} found
            </CardDescription>
          </CardHeader>
          <CardContent>
            {apps.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No apps found for the selected filter.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>App</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead>Certificate</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {apps.map((app) => (
                    <TableRow key={app.app_id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{app.name}</div>
                          <div className="text-sm text-muted-foreground">{app.domain}</div>
                          <div className="text-xs text-muted-foreground">ID: {app.app_id}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="text-sm">{app.owner_email}</div>
                          {app.owner_name && (
                            <div className="text-xs text-muted-foreground">{app.owner_name}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(app.status)}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">{formatDate(app.submitted_at)}</div>
                      </TableCell>
                      <TableCell>
                        {app.certificate_hash ? (
                          <div className="text-sm">
                            <div className="font-mono text-xs">{app.certificate_hash.slice(0, 10)}...</div>
                            {app.ethereum_tx_hash && (
                              <div className="text-xs text-muted-foreground">On-chain</div>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Link href={`/consumer/app/${app.app_id}`}>
                            <Button variant="outline" size="sm">
                              View
                            </Button>
                          </Link>
                          {app.status === 'submitted' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleStatusChange(app.app_id, 'processing')}
                            >
                              Start Processing
                            </Button>
                          )}
                          {app.status === 'processing' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleStatusChange(app.app_id, 'verified')}
                            >
                              Mark Verified
                            </Button>
                          )}
                          {app.status === 'verified' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleStatusChange(app.app_id, 'certified')}
                            >
                              Issue Certificate
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
