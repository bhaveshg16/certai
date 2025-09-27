import { NextResponse } from 'next/server';
import { initializeDatabase, resetDatabase } from '@/lib/database/init';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action } = body;
    
    if (action === 'reset') {
      await resetDatabase();
      return NextResponse.json({
        success: true,
        message: 'Database reset successfully'
      });
    } else if (action === 'init') {
      await initializeDatabase();
      return NextResponse.json({
        success: true,
        message: 'Database initialized with sample data'
      });
    } else {
      return NextResponse.json(
        { error: 'Invalid action. Use "init" or "reset"' },
        { status: 400 }
      );
    }

  } catch (error) {
    console.error('Database operation failed:', error);
    return NextResponse.json(
      { error: 'Database operation failed' },
      { status: 500 }
    );
  }
}
