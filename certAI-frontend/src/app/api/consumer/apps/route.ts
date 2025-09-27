import { NextResponse } from 'next/server';
import { consumerAppService, CreateConsumerAppRequest } from '@/lib/services/consumer-app-service';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // Validate required fields
    if (!body.name || !body.domain || !body.repository_url || !body.owner_email) {
      return NextResponse.json(
        { error: 'Name, domain, repository URL, and owner email are required' },
        { status: 400 }
      );
    }

    // Validate GitHub URL format
    try {
      new URL(body.repository_url);
      if (!body.repository_url.includes('github.com')) {
        return NextResponse.json(
          { error: 'Repository URL must be a GitHub URL' },
          { status: 400 }
        );
      }
    } catch (error) {
      return NextResponse.json(
        { error: 'Invalid repository URL format' },
        { status: 400 }
      );
    }

    const createRequest: CreateConsumerAppRequest = {
      name: body.name,
      domain: body.domain,
      repository_url: body.repository_url,
      description: body.description,
      owner_email: body.owner_email,
      owner_name: body.owner_name
    };

    const result = await consumerAppService.createConsumerApp(createRequest);

    // Check if backend connection failed
    if (result.message.includes('Backend offline')) {
      return NextResponse.json({
        success: false,
        error: 'Backend service is currently unavailable. Please try again later or contact support.',
        details: 'The verification service is not responding. Your app submission was saved locally but verification cannot proceed.',
        fallback_app_id: result.app_id
      }, { status: 503 });
    }

    return NextResponse.json({
      success: true,
      app_id: result.app_id,
      message: result.message
    });

  } catch (error) {
    console.error('Failed to create consumer app:', error);
    
    // Return more specific error information
    if (error instanceof Error) {
      return NextResponse.json(
        { 
          success: false,
          error: error.message,
          details: 'An unexpected error occurred while processing your request'
        },
        { status: 500 }
      );
    }
    
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to create app',
        details: 'An unexpected error occurred'
      },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    const owner_email = url.searchParams.get('owner_email');
    const limit = parseInt(url.searchParams.get('limit') || '50');
    const offset = parseInt(url.searchParams.get('offset') || '0');

    const filters: any = { limit, offset };
    if (status) filters.status = status;
    if (owner_email) filters.owner_email = owner_email;

    const apps = await consumerAppService.listConsumerApps(filters);

    return NextResponse.json({
      success: true,
      data: apps,
      count: apps.length
    });

  } catch (error) {
    console.error('Failed to fetch consumer apps:', error);
    return NextResponse.json(
      { error: 'Failed to fetch apps' },
      { status: 500 }
    );
  }
}
