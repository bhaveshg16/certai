// Test file for contract interaction
// This demonstrates how to use the updated MetaMask service to call registerDeployment

import { metaMaskService } from './metamask-service';

interface TestDeploymentData {
  appId: number;
  domain: string;
  resourceHash: string;
  developerDID: string;
  expiresAt: string;
  aiReportCID: string;
  metadata: any;
}

export async function testContractInteraction() {
  try {
    console.log('🧪 Testing contract interaction...');

    // Check if MetaMask is available
    const installationCheck = await metaMaskService.checkInstallation();
    if (!installationCheck.installed) {
      throw new Error(installationCheck.message);
    }

    // Connect to MetaMask
    console.log('🔗 Connecting to MetaMask...');
    const account = await metaMaskService.connect();
    console.log('✅ Connected to account:', account);

    // Switch to Sepolia testnet
    console.log('🌐 Switching to Sepolia testnet...');
    await metaMaskService.switchToSepolia();
    console.log('✅ Switched to Sepolia testnet');

    // Prepare test deployment data
    const deploymentData: TestDeploymentData = {
      appId: 1,
      domain: 'example.com',
      resourceHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
      developerDID: account, // Use connected account as developer DID
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year from now
      aiReportCID: 'QmTestCID123456789',
      metadata: {
        version: '1.0.0',
        description: 'Test deployment'
      }
    };

    // Register deployment on blockchain
    console.log('📝 Registering deployment on blockchain...');
    const txHash = await metaMaskService.registerDeployment(deploymentData);
    console.log('✅ Deployment registration transaction sent:', txHash);

    // Wait for transaction confirmation
    console.log('⏳ Waiting for transaction confirmation...');
    const result = await metaMaskService.waitForTransaction(txHash);
    
    if (result.status) {
      console.log('🎉 Deployment successfully registered on blockchain!');
      console.log('📊 Transaction details:', {
        txHash,
        blockNumber: result.blockNumber,
        status: 'success'
      });
    } else {
      console.error('❌ Transaction failed');
    }

    return {
      success: true,
      txHash,
      blockNumber: result.blockNumber
    };

  } catch (error) {
    console.error('❌ Test failed:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

// Example usage in a React component or other context:
/*
import { testContractInteraction } from './test-contract-interaction';

// In a button click handler or similar:
const handleTestContract = async () => {
  const result = await testContractInteraction();
  if (result.success) {
    console.log('Contract interaction successful!', result);
  } else {
    console.error('Contract interaction failed:', result.error);
  }
};
*/
