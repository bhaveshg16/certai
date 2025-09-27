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
      data: pipelineData
    });

  } catch (error) {
    console.error('Failed to fetch pipeline run:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pipeline run' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  
  try {
    const body = await request.json();
    
    const success = await pipelineService.updatePipelineRun(id, body);
    
    if (!success) {
      return NextResponse.json(
        { error: 'Pipeline run not found or update failed' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Pipeline run updated successfully'
    });

  } catch (error) {
    console.error('Failed to update pipeline run:', error);
    return NextResponse.json(
      { error: 'Failed to update pipeline run' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  
  try {
    const success = await pipelineService.updatePipelineRun(id, { status: 'cancelled' });
    
    if (!success) {
      return NextResponse.json(
        { error: 'Pipeline run not found or cancellation failed' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Pipeline run cancelled successfully'
    });

  } catch (error) {
    console.error('Failed to cancel pipeline run:', error);
    return NextResponse.json(
      { error: 'Failed to cancel pipeline run' },
      { status: 500 }
    );
  }
}
