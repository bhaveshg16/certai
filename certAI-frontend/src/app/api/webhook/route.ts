import { NextResponse } from 'next/server';
import { blockchainTransactionService } from '@/lib/services/blockchain-transaction-service';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    console.log('🔔 Webhook received:', {
      timestamp: new Date().toISOString(),
      event: body.event_type || 'unknown',
      data: body
    });

            // Handle different webhook events from backend
            switch (body.event) {
              case 'ai_analysis_complete':
                console.log('🤖 AI Analysis completed for pipeline:', body.pipelineId);
                console.log('📊 Analysis results:', {
                  overallScore: body.data?.aiReport?.overallScore,
                  riskLevel: body.data?.aiReport?.riskLevel,
                  confidence: body.data?.aiReport?.confidence
                });
                
                // Store blockchain data for later signing
                if (body.data?.blockchainData) {
                  console.log('🔗 Blockchain data received, ready for signing');
                  await blockchainTransactionService.storePendingTransaction({
                    pipelineId: body.pipelineId,
                    githubUrl: body.githubUrl,
                    blockchainData: body.data.blockchainData,
                    aiReport: body.data.aiReport,
                    timestamp: body.timestamp,
                    status: 'pending_signature'
                  });
                  console.log('💾 Blockchain transaction stored for admin signing');
                }
                break;
        
      case 'pipeline_complete':
        console.log('✅ Pipeline completed for app:', body.githubUrl);
        console.log('📜 Certificate generated:', body.data?.certificateId);
        console.log('📄 Report uploaded to IPFS:', body.data?.reportCID);
        console.log('🔗 Report URL:', body.data?.reportUrl);
        
        // Store blockchain data for admin signing
        if (body.data?.blockchain) {
          console.log('🔗 Blockchain data received in pipeline_complete, ready for signing');
          await blockchainTransactionService.storePendingTransaction({
            pipelineId: body.pipelineId,
            githubUrl: body.githubUrl,
            blockchainData: body.data.blockchain,
            aiReport: body.data.aiReport || {},
            timestamp: body.timestamp,
            status: 'pending_signature'
          });
          console.log('💾 Blockchain transaction stored for admin signing');
        }
        break;
        
      case 'pipeline_failed':
        console.log('❌ Pipeline failed for app:', body.githubUrl);
        console.log('💥 Error:', body.error);
        break;
        
      default:
        console.log('📝 Unknown webhook event:', body.event);
        console.log('📋 Full payload:', JSON.stringify(body, null, 2));
    }

    // You can add more logic here to:
    // - Update database
    // - Send notifications
    // - Trigger UI updates
    // - etc.

    return NextResponse.json({
      success: true,
      message: 'Webhook received successfully',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Webhook error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to process webhook',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    );
  }
}

// Health check for webhook endpoint
export async function GET() {
  return NextResponse.json({
    status: 'healthy',
    message: 'Webhook endpoint is ready',
    timestamp: new Date().toISOString(),
    endpoint: '/api/webhook'
  });
}
