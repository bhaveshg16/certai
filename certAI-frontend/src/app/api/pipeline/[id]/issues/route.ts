import { NextResponse } from 'next/server';
import { pipelineService, CreateIssueRequest } from '@/lib/services/pipeline-service';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  
  try {
    const pipelineData = await pipelineService.getPipelineRun(id);
    
    if (!pipelineData) {
      return NextResponse.json(
        { error: 'Pipeline run not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: pipelineData.issues
    });

  } catch (error) {
    console.error('Failed to fetch pipeline issues:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pipeline issues' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  
  try {
    const body = await request.json();
    
    // Validate required fields
    if (!body.severity || !body.title || !body.description || !body.category) {
      return NextResponse.json(
        { error: 'Severity, title, description, and category are required' },
        { status: 400 }
      );
    }

    const createRequest: CreateIssueRequest = {
      pipeline_run_id: id,
      severity: body.severity,
      title: body.title,
      description: body.description,
      category: body.category,
      suggested_fix: body.suggestedFix,
      file_path: body.filePath,
      line_number: body.lineNumber,
      rule_id: body.ruleId,
      metadata: body.metadata
    };

    const issueId = await pipelineService.createIssue(createRequest);

    return NextResponse.json({
      success: true,
      issueId,
      message: 'Issue created successfully'
    });

  } catch (error) {
    console.error('Failed to create issue:', error);
    return NextResponse.json(
      { error: 'Failed to create issue' },
      { status: 500 }
    );
  }
}
