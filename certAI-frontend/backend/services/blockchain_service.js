const { ethers } = require('ethers');
const crypto = require('crypto');
const { CERTIFICATE_REGISTRY_ABI, CONTRACT_CONFIG } = require('../config/smart_contract');

class BlockchainService {
  constructor() {
    this.provider = null;
    this.wallet = null;
    this.contract = null;
    this.contractAddress = process.env.CONTRACT_ADDRESS || '';
    this.privateKey = process.env.PRIVATE_KEY || '';
    this.rpcUrl = process.env.BLOCKCHAIN_RPC_URL || '';
    this.network = process.env.BLOCKCHAIN_NETWORK || 'sepolia';
    
    // Certificate Registry Contract ABI from config
    this.contractABI = CERTIFICATE_REGISTRY_ABI;
    
    this.initialize();
  }

  /**
   * Initialize blockchain connection and contract instance
   */
  async initialize() {
    try {
      if (!this.rpcUrl || !this.privateKey) {
        console.warn('⚠️  Blockchain credentials not configured. Running in mock mode.');
        this.isMockMode = true;
        return;
      }

      // Initialize provider
      this.provider = new ethers.JsonRpcProvider(this.rpcUrl);
      
      // Initialize wallet
      this.wallet = new ethers.Wallet(this.privateKey, this.provider);
      
      // Initialize contract
      if (this.contractAddress) {
        this.contract = new ethers.Contract(
          this.contractAddress,
          this.contractABI,
          this.wallet
        );
        
        console.log('✅ Blockchain service initialized successfully');
        console.log(`📡 Connected to: ${this.network}`);
        console.log(`👤 Wallet address: ${this.wallet.address}`);
        console.log(`📄 Contract address: ${this.contractAddress}`);
      } else {
        console.warn('⚠️  Contract address not configured. Contract operations will be mocked.');
        this.isMockMode = true;
      }
    } catch (error) {
      console.error('❌ Failed to initialize blockchain service:', error.message);
      this.isMockMode = true;
    }
  }

  /**
   * Register a new deployment on the blockchain
   * @param {Object} deploymentData - Deployment data to register
   * @returns {Object} Transaction result
   */
  async registerNewDeployment(deploymentData) {
    try {
      const {
        domain,
        resourceHash,
        developerDID,
        expiresAt,
        aiReportCID,
        appId,
        metadata = {}
      } = deploymentData;

      // Validate required fields
      if (!domain || !resourceHash || !developerDID || !expiresAt || !aiReportCID) {
        throw new Error('Missing required deployment fields');
      }

      if (this.isMockMode) {
        return this.mockRegisterNewDeployment(deploymentData);
      }

      // Convert dates to Unix timestamps
      const expiresTimestamp = Math.floor(new Date(expiresAt).getTime() / 1000);

      // Estimate gas for newDeployment function
      const gasEstimate = await this.contract.newDeployment.estimateGas(
        domain,
        appId,
        resourceHash,
        developerDID,
        expiresTimestamp,
        aiReportCID
      );

      // Execute transaction
      const tx = await this.contract.newDeployment(
        domain,
        appId,
        resourceHash,
        developerDID,
        expiresTimestamp,
        aiReportCID,
        {
          gasLimit: gasEstimate * 120n / 100n, // Add 20% buffer
        }
      );

      console.log(`📝 New deployment registration transaction sent: ${tx.hash}`);

      // Wait for transaction confirmation
      const receipt = await tx.wait();
      
      if (receipt.status === 1) {
        console.log(`✅ New deployment registered successfully on blockchain`);
        
        return {
          success: true,
          transactionHash: tx.hash,
          blockNumber: receipt.blockNumber,
          gasUsed: receipt.gasUsed.toString(),
          domain,
          resourceHash,
          blockchainAddress: this.contractAddress,
          timestamp: new Date().toISOString()
        };
      } else {
        throw new Error('Transaction failed');
      }
    } catch (error) {
      console.error('❌ Failed to register new deployment on blockchain:', error.message);
      throw error;
    }
  }

  /**
   * Register a certificate on the blockchain (legacy method)
   * @param {Object} certificateData - Certificate data to register
   * @returns {Object} Transaction result
   */
  async registerCertificate(certificateData) {
    try {
      const {
        certificateId,
        holderName,
        holderEmail,
        issuerName,
        certificateType,
        issueDate,
        expiryDate,
        metadata = {}
      } = certificateData;

      // Validate required fields
      if (!certificateId || !holderName || !issuerName || !issueDate) {
        throw new Error('Missing required certificate fields');
      }

      // Create metadata hash
      const metadataHash = this.createMetadataHash(metadata);

      if (this.isMockMode) {
        return this.mockRegisterCertificate(certificateData);
      }

      // Convert dates to Unix timestamps
      const issueTimestamp = Math.floor(new Date(issueDate).getTime() / 1000);
      const expiryTimestamp = expiryDate ? Math.floor(new Date(expiryDate).getTime() / 1000) : 0;

      // Estimate gas
      const gasEstimate = await this.contract.registerCertificate.estimateGas(
        certificateId,
        holderName,
        holderEmail,
        issuerName,
        certificateType,
        issueTimestamp,
        expiryTimestamp,
        metadataHash
      );

      // Execute transaction
      const tx = await this.contract.registerCertificate(
        certificateId,
        holderName,
        holderEmail,
        issuerName,
        certificateType,
        issueTimestamp,
        expiryTimestamp,
        metadataHash,
        {
          gasLimit: gasEstimate * 120n / 100n, // Add 20% buffer
        }
      );

      console.log(`📝 Certificate registration transaction sent: ${tx.hash}`);

      // Wait for transaction confirmation
      const receipt = await tx.wait();
      
      if (receipt.status === 1) {
        console.log(`✅ Certificate ${certificateId} registered successfully on blockchain`);
        
        return {
          success: true,
          transactionHash: tx.hash,
          blockNumber: receipt.blockNumber,
          gasUsed: receipt.gasUsed.toString(),
          certificateId,
          blockchainAddress: this.contractAddress,
          timestamp: new Date().toISOString()
        };
      } else {
        throw new Error('Transaction failed');
      }
    } catch (error) {
      console.error('❌ Failed to register certificate on blockchain:', error.message);
      throw error;
    }
  }

  /**
   * Verify a certificate on the blockchain
   * @param {string} certificateId - Certificate ID to verify
   * @returns {Object} Verification result
   */
  async verifyCertificate(certificateId) {
    try {
      if (this.isMockMode) {
        return this.mockVerifyCertificate(certificateId);
      }

      const result = await this.contract.verifyCertificate(certificateId);
      
      return {
        success: true,
        certificateId,
        isValid: result.isValid,
        issuer: result.issuer,
        holderName: result.holderName,
        issueDate: new Date(Number(result.issueDate) * 1000).toISOString(),
        expiryDate: result.expiryDate > 0 ? new Date(Number(result.expiryDate) * 1000).toISOString() : null,
        isRevoked: result.isRevoked,
        verifiedAt: new Date().toISOString(),
        blockchainAddress: this.contractAddress
      };
    } catch (error) {
      console.error('❌ Failed to verify certificate on blockchain:', error.message);
      throw error;
    }
  }

  /**
   * Revoke a certificate on the blockchain
   * @param {string} certificateId - Certificate ID to revoke
   * @param {string} reason - Reason for revocation
   * @returns {Object} Transaction result
   */
  async revokeCertificate(certificateId, reason = 'Certificate revoked by issuer') {
    try {
      if (this.isMockMode) {
        return this.mockRevokeCertificate(certificateId, reason);
      }

      const gasEstimate = await this.contract.revokeCertificate.estimateGas(
        certificateId,
        reason
      );

      const tx = await this.contract.revokeCertificate(
        certificateId,
        reason,
        {
          gasLimit: gasEstimate * 120n / 100n,
        }
      );

      const receipt = await tx.wait();
      
      if (receipt.status === 1) {
        console.log(`🚫 Certificate ${certificateId} revoked successfully on blockchain`);
        
        return {
          success: true,
          transactionHash: tx.hash,
          blockNumber: receipt.blockNumber,
          gasUsed: receipt.gasUsed.toString(),
          certificateId,
          reason,
          revokedAt: new Date().toISOString()
        };
      } else {
        throw new Error('Transaction failed');
      }
    } catch (error) {
      console.error('❌ Failed to revoke certificate on blockchain:', error.message);
      throw error;
    }
  }

  /**
   * Update certificate metadata on the blockchain
   * @param {string} certificateId - Certificate ID to update
   * @param {Object} metadata - New metadata
   * @returns {Object} Transaction result
   */
  async updateCertificate(certificateId, metadata) {
    try {
      const metadataHash = this.createMetadataHash(metadata);

      if (this.isMockMode) {
        return this.mockUpdateCertificate(certificateId, metadata);
      }

      const gasEstimate = await this.contract.updateCertificate.estimateGas(
        certificateId,
        metadataHash
      );

      const tx = await this.contract.updateCertificate(
        certificateId,
        metadataHash,
        {
          gasLimit: gasEstimate * 120n / 100n,
        }
      );

      const receipt = await tx.wait();
      
      if (receipt.status === 1) {
        console.log(`🔄 Certificate ${certificateId} updated successfully on blockchain`);
        
        return {
          success: true,
          transactionHash: tx.hash,
          blockNumber: receipt.blockNumber,
          gasUsed: receipt.gasUsed.toString(),
          certificateId,
          updatedAt: new Date().toISOString()
        };
      } else {
        throw new Error('Transaction failed');
      }
    } catch (error) {
      console.error('❌ Failed to update certificate on blockchain:', error.message);
      throw error;
    }
  }

  /**
   * Get certificate count from the blockchain
   * @returns {number} Total number of certificates
   */
  async getCertificateCount() {
    try {
      if (this.isMockMode) {
        return { success: true, count: Math.floor(Math.random() * 1000) + 100 };
      }

      const count = await this.contract.getCertificateCount();
      
      return {
        success: true,
        count: Number(count)
      };
    } catch (error) {
      console.error('❌ Failed to get certificate count:', error.message);
      throw error;
    }
  }

  /**
   * Check if a certificate is valid
   * @param {string} certificateId - Certificate ID to check
   * @returns {boolean} Whether the certificate is valid
   */
  async isCertificateValid(certificateId) {
    try {
      if (this.isMockMode) {
        return { success: true, isValid: Math.random() > 0.3 };
      }

      const isValid = await this.contract.isCertificateValid(certificateId);
      
      return {
        success: true,
        isValid
      };
    } catch (error) {
      console.error('❌ Failed to check certificate validity:', error.message);
      throw error;
    }
  }

  /**
   * Get certificate issuer address
   * @param {string} certificateId - Certificate ID
   * @returns {string} Issuer address
   */
  async getCertificateIssuer(certificateId) {
    try {
      if (this.isMockMode) {
        return { success: true, issuer: this.wallet?.address || '0x0000000000000000000000000000000000000000' };
      }

      const issuer = await this.contract.getCertificateIssuer(certificateId);
      
      return {
        success: true,
        issuer
      };
    } catch (error) {
      console.error('❌ Failed to get certificate issuer:', error.message);
      throw error;
    }
  }

  /**
   * Create a hash of metadata for blockchain storage
   * @param {Object} metadata - Metadata object
   * @returns {string} SHA256 hash of the metadata
   */
  createMetadataHash(metadata) {
    const metadataString = JSON.stringify(metadata, Object.keys(metadata).sort());
    return crypto.createHash('sha256').update(metadataString).digest('hex');
  }

  /**
   * Get current wallet balance
   * @returns {Object} Wallet balance information
   */
  async getWalletBalance() {
    try {
      if (this.isMockMode) {
        return { success: true, balance: '1.5', currency: 'ETH' };
      }

      const balance = await this.provider.getBalance(this.wallet.address);
      const balanceInEth = ethers.formatEther(balance);
      
      return {
        success: true,
        balance: balanceInEth,
        currency: 'ETH',
        address: this.wallet.address
      };
    } catch (error) {
      console.error('❌ Failed to get wallet balance:', error.message);
      throw error;
    }
  }

  // Mock methods for testing/development
  mockRegisterNewDeployment(deploymentData) {
    console.log('🔧 Mock: Registering new deployment on blockchain');
    return {
      success: true,
      transactionHash: `0x${crypto.randomBytes(32).toString('hex')}`,
      blockNumber: Math.floor(Math.random() * 1000000) + 1000000,
      gasUsed: '180000',
      domain: deploymentData.domain,
      resourceHash: deploymentData.resourceHash,
      blockchainAddress: this.contractAddress || '0x1234567890123456789012345678901234567890',
      timestamp: new Date().toISOString()
    };
  }

  mockRegisterCertificate(certificateData) {
    console.log('🔧 Mock: Registering certificate on blockchain');
    return {
      success: true,
      transactionHash: `0x${crypto.randomBytes(32).toString('hex')}`,
      blockNumber: Math.floor(Math.random() * 1000000) + 1000000,
      gasUsed: '150000',
      certificateId: certificateData.certificateId,
      blockchainAddress: this.contractAddress || '0x1234567890123456789012345678901234567890',
      timestamp: new Date().toISOString()
    };
  }

  mockVerifyCertificate(certificateId) {
    console.log('🔧 Mock: Verifying certificate on blockchain');
    return {
      success: true,
      certificateId,
      isValid: Math.random() > 0.3,
      issuer: this.wallet?.address || '0x1234567890123456789012345678901234567890',
      holderName: 'John Doe',
      issueDate: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
      expiryDate: new Date(Date.now() + Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
      isRevoked: false,
      verifiedAt: new Date().toISOString(),
      blockchainAddress: this.contractAddress || '0x1234567890123456789012345678901234567890'
    };
  }

  mockRevokeCertificate(certificateId, reason) {
    console.log('🔧 Mock: Revoking certificate on blockchain');
    return {
      success: true,
      transactionHash: `0x${crypto.randomBytes(32).toString('hex')}`,
      blockNumber: Math.floor(Math.random() * 1000000) + 1000000,
      gasUsed: '100000',
      certificateId,
      reason,
      revokedAt: new Date().toISOString()
    };
  }

  mockUpdateCertificate(certificateId, metadata) {
    console.log('🔧 Mock: Updating certificate on blockchain');
    return {
      success: true,
      transactionHash: `0x${crypto.randomBytes(32).toString('hex')}`,
      blockNumber: Math.floor(Math.random() * 1000000) + 1000000,
      gasUsed: '120000',
      certificateId,
      updatedAt: new Date().toISOString()
    };
  }

  /**
   * Get service status
   * @returns {Object} Service status information
   */
  getStatus() {
    return {
      isInitialized: !this.isMockMode,
      isMockMode: this.isMockMode,
      network: this.network,
      contractAddress: this.contractAddress,
      walletAddress: this.wallet?.address || null,
      rpcUrl: this.rpcUrl ? 'configured' : 'not configured'
    };
  }
}

// Create singleton instance
const blockchainService = new BlockchainService();

module.exports = blockchainService;
