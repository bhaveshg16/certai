'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { metaMaskService } from '@/lib/services/metamask-service';

export function MetaMaskGuide() {
  const [isInstalled, setIsInstalled] = useState<boolean | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [account, setAccount] = useState<string | null>(null);

  useEffect(() => {
    checkMetaMaskStatus();
  }, []);

  const checkMetaMaskStatus = async () => {
    try {
      const installationCheck = await metaMaskService.checkInstallation();
      setIsInstalled(installationCheck.installed);
      
      if (installationCheck.installed) {
        const currentAccount = await metaMaskService.getAccount();
        if (currentAccount) {
          setIsConnected(true);
          setAccount(currentAccount);
        }
      }
    } catch (error) {
      console.error('Failed to check MetaMask status:', error);
    }
  };

  const handleConnect = async () => {
    try {
      const account = await metaMaskService.connect();
      setIsConnected(true);
      setAccount(account);
    } catch (error) {
      console.error('Failed to connect MetaMask:', error);
    }
  };

  if (isInstalled === null) {
    return (
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="p-4">
          <div className="text-sm text-blue-700">Checking MetaMask status...</div>
        </CardContent>
      </Card>
    );
  }

  if (!isInstalled) {
    return (
      <Card className="border-yellow-200 bg-yellow-50">
        <CardHeader>
          <CardTitle className="text-yellow-800 flex items-center">
            🦊 MetaMask Required
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-yellow-700">
            MetaMask browser extension is required to sign blockchain transactions.
          </p>
          <div className="space-y-2">
            <h4 className="font-medium text-yellow-800">Install MetaMask:</h4>
            <ol className="text-sm text-yellow-700 space-y-1 list-decimal list-inside">
              <li>Visit <a href="https://metamask.io" target="_blank" rel="noopener noreferrer" className="underline">metamask.io</a></li>
              <li>Download and install the browser extension</li>
              <li>Create a new wallet or import existing one</li>
              <li>Switch to Sepolia testnet</li>
              <li>Add some Sepolia ETH for gas fees</li>
            </ol>
          </div>
          <Button 
            onClick={checkMetaMaskStatus}
            variant="outline"
            size="sm"
          >
            Check Again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!isConnected) {
    return (
      <Card className="border-orange-200 bg-orange-50">
        <CardHeader>
          <CardTitle className="text-orange-800 flex items-center">
            🔗 Connect MetaMask
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-orange-700">
            MetaMask is installed but not connected. Connect your wallet to sign transactions.
          </p>
          <div className="space-y-2">
            <h4 className="font-medium text-orange-800">Requirements:</h4>
            <ul className="text-sm text-orange-700 space-y-1">
              <li>• Switch to Sepolia testnet</li>
              <li>• Have Sepolia ETH for gas fees</li>
              <li>• Unlock your wallet</li>
            </ul>
          </div>
          <Button onClick={handleConnect} className="bg-orange-600 hover:bg-orange-700">
            Connect MetaMask
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-green-200 bg-green-50">
      <CardHeader>
        <CardTitle className="text-green-800 flex items-center">
          ✅ MetaMask Connected
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-green-700">Account:</span>
            <Badge variant="outline" className="bg-green-100 text-green-800">
              {account?.slice(0, 6)}...{account?.slice(-4)}
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-green-700">Status:</span>
            <Badge variant="default" className="bg-green-600">
              Ready to Sign
            </Badge>
          </div>
        </div>
        <p className="text-sm text-green-700">
          Your wallet is connected and ready to sign blockchain transactions.
        </p>
      </CardContent>
    </Card>
  );
}
