import { NextResponse } from 'next/server';
import { pipelineService } from '@/lib/services/pipeline-service';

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
      data: pipelineData.steps
    });

  } catch (error) {
    console.error('Failed to fetch pipeline steps:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pipeline steps' },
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
    if (!body.stepId || !body.status) {
      return NextResponse.json(
        { error: 'Step ID and status are required' },
        { status: 400 }
      );
    }

    const success = await pipelineService.updatePipelineStep(
      body.stepId,
      body.status,
      body.errorMessage
    );
    
    if (!success) {
      return NextResponse.json(
        { error: 'Failed to update pipeline step' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Pipeline step updated successfully'
    });

  } catch (error) {
    console.error('Failed to update pipeline step:', error);
    return NextResponse.json(
      { error: 'Failed to update pipeline step' },
      { status: 500 }
    );
  }
}
