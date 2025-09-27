import { NextResponse } from 'next/server';
import { blockchainTransactionService } from '@/lib/services/blockchain-transaction-service';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    
    if (status === 'pending') {
      const transactions = await blockchainTransactionService.getPendingTransactions();
      return NextResponse.json({
        success: true,
        data: transactions,
        count: transactions.length
      });
    }
    
    const allTransactions = await blockchainTransactionService.getAllTransactions();
    return NextResponse.json({
      success: true,
      data: allTransactions,
      count: allTransactions.length
    });

  } catch (error) {
    console.error('Failed to fetch blockchain transactions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch transactions' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    if (body.action === 'sign_transaction') {
      const { pipelineId, transactionHash, signedBy } = body;
      
      if (!pipelineId || !transactionHash) {
        return NextResponse.json(
          { error: 'Pipeline ID and transaction hash are required' },
          { status: 400 }
        );
      }
      
      await blockchainTransactionService.updateTransactionStatus(
        pipelineId,
        'signed',
        transactionHash,
        undefined,
        signedBy || 'admin'
      );
      
      return NextResponse.json({
        success: true,
        message: 'Transaction marked as signed'
      });
    }
    
    if (body.action === 'mark_failed') {
      const { pipelineId, error } = body;
      
      if (!pipelineId) {
        return NextResponse.json(
          { error: 'Pipeline ID is required' },
          { status: 400 }
        );
      }
      
      await blockchainTransactionService.updateTransactionStatus(
        pipelineId,
        'failed',
        undefined,
        error || 'Transaction failed'
      );
      
      return NextResponse.json({
        success: true,
        message: 'Transaction marked as failed'
      });
    }
    
    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    );

  } catch (error) {
    console.error('Failed to update blockchain transaction:', error);
    return NextResponse.json(
      { error: 'Failed to update transaction' },
      { status: 500 }
    );
  }
}
