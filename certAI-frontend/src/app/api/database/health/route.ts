import { NextResponse } from 'next/server';
import { healthCheck } from '@/lib/database/init';

export async function GET() {
  try {
    const health = await healthCheck();
    
    return NextResponse.json(health, {
      status: health.status === 'healthy' ? 200 : 503
    });

  } catch (error) {
    console.error('Database health check failed:', error);
    return NextResponse.json(
      {
        status: 'unhealthy',
        message: 'Database health check failed',
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 503 }
    );
  }
}
