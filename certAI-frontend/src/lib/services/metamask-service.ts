import { ethers } from 'ethers';
import { contractABI } from '../../contractABI';

interface MetaMaskProvider {
  request: (args: { method: string; params?: any[] }) => Promise<any>;
  isConnected: () => boolean;
  selectedAddress: string | null;
  isMetaMask?: boolean;
}

interface BlockchainTransaction {
  appId: number;
  domain: string;
  resourceHash: string;
  developerDID: string;
  expiresAt: string;
  aiReportCID: string;
  metadata: any;
}

class MetaMaskService {
  private provider: MetaMaskProvider | null = null;
  private connecting: boolean = false;

  constructor() {
    if (typeof window !== 'undefined' && window.ethereum) {
      this.provider = window.ethereum as MetaMaskProvider;
    }
  }

  async connect(): Promise<string> {
    if (!this.provider) {
      throw new Error('MetaMask not detected. Please install MetaMask.');
    }

    if (this.connecting) {
      throw new Error('Connection request is already in progress. Please wait.');
    }

    this.connecting = true;

    try {
      const accounts = await this.provider.request({
        method: 'eth_requestAccounts'
      });

      if (accounts.length === 0) {
        throw new Error('No accounts found');
      }

      return accounts[0];
    } catch (error) {
      console.error('Failed to connect to MetaMask:', error);
      
      // Provide more specific error messages
      if (error instanceof Error) {
        if (error.message.includes('User rejected')) {
          throw new Error('Connection rejected. Please try again.');
        } else if (error.message.includes('Already processing')) {
          throw new Error('MetaMask is already processing a request. Please try again.');
        } else if (error.message.includes('No accounts found')) {
          throw new Error('No accounts found. Please create an account in MetaMask.');
        } else if (error.message.includes('already pending')) {
          throw new Error('MetaMask connection request is already pending. Please check MetaMask and approve the connection.');
        }
      }
      
      // Handle specific MetaMask error codes
      if (typeof error === 'object' && error !== null && 'code' in error) {
        const errorCode = (error as any).code;
        if (errorCode === -32002) {
          throw new Error('MetaMask connection request is already pending. Please check MetaMask and approve the connection.');
        } else if (errorCode === 4001) {
          throw new Error('Connection rejected by user.');
        }
      }
      
      throw new Error('Failed to connect to MetaMask. Please make sure MetaMask is installed and unlocked.');
    } finally {
      this.connecting = false;
    }
  }

  async getAccount(): Promise<string | null> {
    if (!this.provider) return null;

    try {
      const accounts = await this.provider.request({
        method: 'eth_accounts'
      });
      return accounts.length > 0 ? accounts[0] : null;
    } catch (error) {
      console.error('Failed to get account:', error);
      return null;
    }
  }

  async getNetwork(): Promise<{ chainId: string; name: string }> {
    if (!this.provider) {
      throw new Error('MetaMask not detected');
    }

    try {
      const chainId = await this.provider.request({
        method: 'eth_chainId'
      });

      const networkNames: { [key: string]: string } = {
        '0x1': 'Ethereum Mainnet',
        '0xaa36a7': 'Sepolia Testnet',
        '0x89': 'Polygon Mainnet',
        '0x13881': 'Polygon Mumbai'
      };

      return {
        chainId,
        name: networkNames[chainId] || `Unknown Network (${chainId})`
      };
    } catch (error) {
      console.error('Failed to get network:', error);
      throw new Error('Failed to get network information');
    }
  }

  async signTransaction(transactionData: BlockchainTransaction): Promise<string> {
    if (!this.provider) {
      throw new Error('MetaMask not detected');
    }

    try {
      // Get current account
      const account = await this.getAccount();
      if (!account) {
        throw new Error('No account connected');
      }

      // Create ethers provider from MetaMask
      const ethersProvider = new ethers.BrowserProvider(this.provider);
      const signer = await ethersProvider.getSigner();

      // Contract configuration
      const contractAddress = '0xeC4294d2F09916538f816c29C08c4f41dD342A11';
      
      // Create contract instance
      const contract = new ethers.Contract(contractAddress, contractABI, signer);

      // Prepare parameters for registerDeployment function
      const appId = transactionData.appId;
      const domain = transactionData.domain;
      const expiresAt = Math.floor(new Date(transactionData.expiresAt).getTime() / 1000);
      const aiReportCID = transactionData.aiReportCID;
      const revoked = false;

      console.log('🚀 Calling registerDeployment with params:', {
        appId,
        domain,
        expiresAt,
        aiReportCID,
        revoked
      });

      // Call the contract function
      const tx = await contract.registerDeployment(
        appId,
        domain,
        expiresAt,
        aiReportCID,
        revoked
      );

      console.log('✅ Transaction sent:', tx.hash);
      return tx.hash;

    } catch (error) {
      console.error('Failed to sign transaction:', error);
      
      // Provide more specific error messages
      if (error instanceof Error) {
        if (error.message.includes('User denied')) {
          throw new Error('Transaction rejected by user.');
        } else if (error.message.includes('insufficient funds')) {
          throw new Error('Insufficient funds for gas fees. Please add Sepolia ETH to your wallet.');
        } else if (error.message.includes('network')) {
          throw new Error('Network error. Please check your connection and try again.');
        } else if (error.message.includes('gas')) {
          throw new Error('Gas estimation failed. Please try again.');
        }
      }
      
      // Handle specific MetaMask error codes
      if (typeof error === 'object' && error !== null && 'code' in error) {
        const errorCode = (error as any).code;
        if (errorCode === -32603) {
          throw new Error('Internal JSON-RPC error. Please try again or check your wallet.');
        } else if (errorCode === 4001) {
          throw new Error('Transaction rejected by user.');
        } else if (errorCode === -32002) {
          throw new Error('Transaction request is already pending. Please check MetaMask.');
        }
      }
      
      throw new Error(`Transaction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }


  async registerDeployment(transactionData: BlockchainTransaction): Promise<string> {
    // This method provides a clean interface for registering a deployment
    console.log('🚀 Registering deployment on blockchain:', {
      appId: transactionData.appId,
      domain: transactionData.domain,
      expiresAt: transactionData.expiresAt,
      aiReportCID: transactionData.aiReportCID
    });

    try {
      // Call the contract's registerDeployment function using ethers.js
      const txHash = await this.signTransaction(transactionData);
      
      console.log('✅ Deployment registration transaction sent:', txHash);
      return txHash;
    } catch (error) {
      console.error('❌ Failed to register deployment:', error);
      throw error;
    }
  }

  // Simple method to test contract interaction
  async testContractCall(): Promise<{ success: boolean; txHash?: string; error?: string }> {
    try {
      const testData: BlockchainTransaction = {
        appId: 1,
        domain: 'test.example.com',
        resourceHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
        developerDID: 'test-developer',
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        aiReportCID: 'QmTestCID123456789',
        metadata: { test: true }
      };

      const txHash = await this.registerDeployment(testData);
      return { success: true, txHash };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  async waitForTransaction(txHash: string): Promise<{ status: boolean; blockNumber?: number }> {
    if (!this.provider) {
      throw new Error('MetaMask not detected');
    }

    try {
      // Wait for transaction to be mined
      let receipt = null;
      let attempts = 0;
      const maxAttempts = 30; // 5 minutes max wait

      while (!receipt && attempts < maxAttempts) {
        try {
          receipt = await this.provider.request({
            method: 'eth_getTransactionReceipt',
            params: [txHash]
          });
        } catch (error) {
          // Transaction not yet mined
        }

        if (!receipt) {
          await new Promise(resolve => setTimeout(resolve, 10000)); // Wait 10 seconds
          attempts++;
        }
      }

      if (!receipt) {
        throw new Error('Transaction timeout - please check manually');
      }

      return {
        status: receipt.status === '0x1',
        blockNumber: parseInt(receipt.blockNumber, 16)
      };
    } catch (error) {
      console.error('Failed to wait for transaction:', error);
      throw new Error(`Failed to confirm transaction: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  isAvailable(): boolean {
    return typeof window !== 'undefined' && window.ethereum !== undefined;
  }

  isConnecting(): boolean {
    return this.connecting;
  }

  async checkInstallation(): Promise<{ installed: boolean; message?: string }> {
    if (typeof window === 'undefined') {
      return { installed: false, message: 'MetaMask is not available in this environment.' };
    }

    if (!window.ethereum) {
      return { 
        installed: false, 
        message: 'MetaMask is not installed. Please install MetaMask browser extension.' 
      };
    }

    if (!window.ethereum.isMetaMask) {
      return { 
        installed: false, 
        message: 'Please use MetaMask browser extension.' 
      };
    }

    return { installed: true };
  }

  async switchToSepolia(): Promise<void> {
    if (!this.provider) {
      throw new Error('MetaMask not detected');
    }

    try {
      await this.provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: '0xaa36a7' }] // Sepolia testnet
      });
    } catch (error: any) {
      // If the network doesn't exist, add it
      if (error.code === 4902) {
        try {
          await this.provider.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: '0xaa36a7',
              chainName: 'Sepolia Test Network',
              rpcUrls: ['https://rpc.sepolia.org'],
              nativeCurrency: {
                name: 'Sepolia Ether',
                symbol: 'SEP',
                decimals: 18
              },
              blockExplorerUrls: ['https://sepolia.etherscan.io']
            }]
          });
        } catch (addError) {
          throw new Error('Failed to add Sepolia network to MetaMask. Please add it manually.');
        }
      } else if (error.code === 4001) {
        throw new Error('Network switch rejected by user.');
      } else {
        throw new Error('Failed to switch to Sepolia network. Please switch manually in MetaMask.');
      }
    }
  }
}

export const metaMaskService = new MetaMaskService();

// Declare window.ethereum for TypeScript
declare global {
  interface Window {
    ethereum?: MetaMaskProvider;
  }
}
