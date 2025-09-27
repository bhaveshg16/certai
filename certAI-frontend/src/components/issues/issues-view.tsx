'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Issue, IssueSeverity, IssueCategory } from '@/types';

interface IssuesViewProps {
  issues: Issue[];
}

export function IssuesView({ issues }: IssuesViewProps) {
  const getSeverityBadge = (severity: IssueSeverity) => {
    switch (severity) {
      case 'critical':
        return <Badge variant="destructive">Critical</Badge>;
      case 'high':
        return <Badge variant="destructive">High</Badge>;
      case 'medium':
        return <Badge variant="secondary">Medium</Badge>;
      case 'low':
        return <Badge variant="outline">Low</Badge>;
      default:
        return <Badge variant="outline">{severity}</Badge>;
    }
  };

  const getCategoryBadge = (category: IssueCategory) => {
    switch (category) {
      case 'smart-contract':
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Smart Contract</Badge>;
      case 'frontend':
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Frontend</Badge>;
      case 'tracker':
        return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">Tracker</Badge>;
      case 'security':
        return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Security</Badge>;
      case 'performance':
        return <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">Performance</Badge>;
      default:
        return <Badge variant="outline">{category}</Badge>;
    }
  };

  const getSeverityColor = (severity: IssueSeverity) => {
    switch (severity) {
      case 'critical':
        return 'border-red-200 bg-red-50';
      case 'high':
        return 'border-red-200 bg-red-50';
      case 'medium':
        return 'border-yellow-200 bg-yellow-50';
      case 'low':
        return 'border-blue-200 bg-blue-50';
      default:
        return 'border-gray-200 bg-gray-50';
    }
  };

  if (issues.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Security Issues</CardTitle>
          <CardDescription>
            Issues detected during automated scanning
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <div className="text-green-600 text-4xl mb-2">✓</div>
            <p className="text-muted-foreground">No issues detected</p>
            <p className="text-sm text-muted-foreground mt-1">
              The automated scan found no security issues or concerns.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Security Issues</CardTitle>
        <CardDescription>
          {issues.length} issue{issues.length !== 1 ? 's' : ''} detected during automated scanning
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {issues.map((issue) => (
            <div
              key={issue.id}
              className={`p-4 rounded-lg border ${getSeverityColor(issue.severity)}`}
            >
              <div className="flex items-start justify-between mb-2">
                <h4 className="font-medium text-sm">{issue.title}</h4>
                <div className="flex items-center space-x-2">
                  {getSeverityBadge(issue.severity)}
                  {getCategoryBadge(issue.category)}
                </div>
              </div>
              
              <p className="text-sm text-muted-foreground mb-3">
                {issue.description}
              </p>
              
              <div className="bg-white/50 p-3 rounded border">
                <p className="text-xs font-medium text-muted-foreground mb-1">
                  Suggested Fix:
                </p>
                <p className="text-sm">
                  {issue.suggestedFix}
                </p>
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-6 p-4 bg-muted/50 rounded-lg">
          <h4 className="font-medium text-sm mb-2">Issue Summary</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Critical</p>
              <p className="font-medium">
                {issues.filter(i => i.severity === 'critical').length}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">High</p>
              <p className="font-medium">
                {issues.filter(i => i.severity === 'high').length}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Medium</p>
              <p className="font-medium">
                {issues.filter(i => i.severity === 'medium').length}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Low</p>
              <p className="font-medium">
                {issues.filter(i => i.severity === 'low').length}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
