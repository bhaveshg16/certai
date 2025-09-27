import { NextResponse } from 'next/server';
import { consumerAppService } from '@/lib/services/consumer-app-service';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ appId: string }> }
) {
  const { appId } = await params;
  
  try {
    const appDetails = await consumerAppService.getConsumerAppWithDetails(appId);
    
    if (!appDetails) {
      return NextResponse.json(
        { error: 'App not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: appDetails
    });

  } catch (error) {
    console.error('Failed to fetch consumer app:', error);
    return NextResponse.json(
      { error: 'Failed to fetch app details' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ appId: string }> }
) {
  const { appId } = await params;
  
  try {
    const body = await request.json();
    
    // Only allow certain fields to be updated
    const allowedUpdates = ['status', 'description', 'owner_name'];
    const updates: any = {};
    
    for (const field of allowedUpdates) {
      if (body[field] !== undefined) {
        updates[field] = body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: 'No valid updates provided' },
        { status: 400 }
      );
    }

    const success = await consumerAppService.updateAppStatus(appId, updates.status, updates);

    if (!success) {
      return NextResponse.json(
        { error: 'App not found or update failed' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'App updated successfully'
    });

  } catch (error) {
    console.error('Failed to update consumer app:', error);
    return NextResponse.json(
      { error: 'Failed to update app' },
      { status: 500 }
    );
  }
}
