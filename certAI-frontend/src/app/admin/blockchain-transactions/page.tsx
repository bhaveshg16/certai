'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { metaMaskService } from '@/lib/services/metamask-service';
import { MetaMaskGuide } from '@/components/metamask-guide';

interface PendingTransaction {
  id: number;
  pipelineId: string;
  githubUrl: string;
  blockchainData: any;
  aiReport: any;
  timestamp: string;
  status: 'pending_signature' | 'signed' | 'failed';
  transactionHash?: string;
  error?: string;
  signedAt?: string;
  signedBy?: string;
}

export default function BlockchainTransactionsPage() {
  const [transactions, setTransactions] = useState<PendingTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [signingTransaction, setSigningTransaction] = useState<string | null>(null);
  const [metaMaskConnected, setMetaMaskConnected] = useState(false);
  const [currentAccount, setCurrentAccount] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  useEffect(() => {
    loadTransactions();
    checkMetaMaskConnection();
  }, []);

  const checkMetaMaskConnection = async () => {
    try {
      if (metaMaskService.isAvailable()) {
        const account = await metaMaskService.getAccount();
        setCurrentAccount(account);
        setMetaMaskConnected(!!account);
      }
    } catch (error) {
      console.error('MetaMask connection check failed:', error);
    }
  };

  const loadTransactions = async () => {
    try {
      const response = await fetch('/api/blockchain/transactions');
      const result = await response.json();
      
      if (result.success) {
        setTransactions(result.data);
      } else {
        toast.error('Failed to load transactions');
      }
    } catch (error) {
      console.error('Failed to load transactions:', error);
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  const connectMetaMask = async () => {
    if (isConnecting) {
      toast.warning('Connection request is already in progress. Please wait.');
      return;
    }

    setIsConnecting(true);
    
    try {
      // First check if MetaMask is installed
      const installationCheck = await metaMaskService.checkInstallation();
      if (!installationCheck.installed) {
        toast.error(installationCheck.message || 'MetaMask not available');
        return;
      }

      const account = await metaMaskService.connect();
      setCurrentAccount(account);
      setMetaMaskConnected(true);
      toast.success('MetaMask connected successfully');
    } catch (error) {
      console.error('Failed to connect MetaMask:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to connect MetaMask');
    } finally {
      setIsConnecting(false);
    }
  };

  const signTransaction = async (transaction: PendingTransaction) => {
    if (!metaMaskConnected) {
      toast.error('Please connect MetaMask first');
      return;
    }

    setSigningTransaction(transaction.pipelineId);
    
    try {
      // Switch to Sepolia testnet
      await metaMaskService.switchToSepolia();
      toast.info('Switched to Sepolia testnet');

      // Sign the transaction
      const txHash = await metaMaskService.signTransaction(transaction.blockchainData);
      toast.success('Transaction signed successfully!');

      // Wait for confirmation
      toast.info('Waiting for transaction confirmation...');
      const result = await metaMaskService.waitForTransaction(txHash);

      if (result.status) {
        // Update transaction status
        await fetch('/api/blockchain/transactions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'sign_transaction',
            pipelineId: transaction.pipelineId,
            transactionHash: txHash,
            signedBy: currentAccount
          })
        });

        toast.success(`Transaction confirmed! Block: ${result.blockNumber}`);
        loadTransactions(); // Refresh the list
      } else {
        throw new Error('Transaction failed');
      }
    } catch (error) {
      console.error('Failed to sign transaction:', error);
      
      // Show specific error message
      const errorMessage = error instanceof Error ? error.message : 'Failed to sign transaction';
      toast.error(errorMessage);
      
      // Mark as failed in DB only if it's not a user rejection
      if (!errorMessage.includes('rejected') && !errorMessage.includes('denied')) {
        await fetch('/api/blockchain/transactions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'mark_failed',
            pipelineId: transaction.pipelineId,
            error: errorMessage,
            signedBy: currentAccount
          })
        });
        loadTransactions(); // Refresh list
      }
    } finally {
      setSigningTransaction(null);
    }
  };

  const markAsFailed = async (pipelineId: string) => {
    try {
      await fetch('/api/blockchain/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'mark_failed',
          pipelineId,
          error: 'Manually marked as failed'
        })
      });

      toast.success('Transaction marked as failed');
      loadTransactions();
    } catch (error) {
      console.error('Failed to mark transaction as failed:', error);
      toast.error('Failed to update transaction status');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending_signature':
        return <Badge variant="secondary">Pending Signature</Badge>;
      case 'signed':
        return <Badge variant="default">Signed</Badge>;
      case 'failed':
        return <Badge variant="destructive">Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading transactions...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Blockchain Transactions</h1>
          <p className="text-gray-600">Manage pending blockchain transactions</p>
        </div>
        
        <div className="flex items-center space-x-4">
          {!metaMaskConnected ? (
            <Button 
              onClick={connectMetaMask} 
              variant="outline"
              disabled={isConnecting}
            >
              {isConnecting ? 'Connecting...' : 'Connect MetaMask'}
            </Button>
          ) : (
            <div className="text-sm text-gray-600">
              Connected: {currentAccount?.slice(0, 6)}...{currentAccount?.slice(-4)}
            </div>
          )}
          <Button onClick={loadTransactions} variant="outline">
            Refresh
          </Button>
        </div>
      </div>

      {/* MetaMask Guide */}
      <div className="mb-6">
        <MetaMaskGuide />
      </div>

      <div className="grid gap-4">
        {transactions.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-center">
              <p className="text-gray-500">No blockchain transactions found</p>
            </CardContent>
          </Card>
        ) : (
          transactions.map((transaction) => (
            <Card key={transaction.id} className="border-l-4 border-l-blue-500">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">
                      {transaction.blockchainData?.metadata?.repository || 'Unknown Repository'}
                    </CardTitle>
                    <CardDescription>
                      Pipeline: {transaction.pipelineId}
                    </CardDescription>
                    <div className="mt-2">
                      <a 
                        href={transaction.githubUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline text-sm"
                      >
                        {transaction.githubUrl}
                      </a>
                    </div>
                  </div>
                  <div className="text-right">
                    {getStatusBadge(transaction.status)}
                    <div className="text-sm text-gray-500 mt-1">
                      {new Date(transaction.timestamp).toLocaleString()}
                    </div>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <h4 className="font-medium mb-2">AI Analysis Results</h4>
                    <div className="text-sm space-y-1">
                      <div>Score: {transaction.aiReport?.overallScore || 'N/A'}</div>
                      <div>Risk Level: {transaction.aiReport?.riskLevel || 'N/A'}</div>
                      <div>Confidence: {transaction.aiReport?.confidence || 'N/A'}</div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-2">Blockchain Data</h4>
                    <div className="text-sm space-y-1">
                      <div>Domain: {transaction.blockchainData?.domain || 'N/A'}</div>
                      <div>App ID: {transaction.blockchainData?.appId || 'N/A'}</div>
                      <div>Expires: {transaction.blockchainData?.expiresAt ? 
                        new Date(transaction.blockchainData.expiresAt).toLocaleDateString() : 'N/A'}</div>
                    </div>
                  </div>
                </div>

                {transaction.status === 'pending_signature' && (
                  <div className="space-y-3">
                    <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                      <p className="text-sm text-blue-800">
                        <strong>Demo Mode:</strong> This will send a simple transaction to the contract address. 
                        In production, this would call the registerNewDeployment function with proper parameters.
                      </p>
                    </div>
                    <div className="flex space-x-2">
                      <Button 
                        onClick={() => signTransaction(transaction)}
                        disabled={!metaMaskConnected || signingTransaction === transaction.pipelineId}
                        className="flex-1"
                      >
                        {signingTransaction === transaction.pipelineId ? 'Signing...' : 'Sign & Deploy'}
                      </Button>
                      <Button 
                        variant="outline"
                        onClick={() => markAsFailed(transaction.pipelineId)}
                        disabled={signingTransaction === transaction.pipelineId}
                      >
                        Mark Failed
                      </Button>
                    </div>
                  </div>
                )}

                {transaction.status === 'signed' && transaction.transactionHash && (
                  <div className="mt-4 p-3 bg-green-50 rounded-lg">
                    <div className="text-sm">
                      <div className="font-medium text-green-800">✅ Transaction Signed</div>
                      <div className="text-green-700">
                        Hash: {transaction.transactionHash}
                      </div>
                      {transaction.signedAt && (
                        <div className="text-green-600">
                          Signed: {new Date(transaction.signedAt).toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {transaction.status === 'failed' && transaction.error && (
                  <div className="mt-4 p-3 bg-red-50 rounded-lg">
                    <div className="text-sm">
                      <div className="font-medium text-red-800">❌ Transaction Failed</div>
                      <div className="text-red-700">{transaction.error}</div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
