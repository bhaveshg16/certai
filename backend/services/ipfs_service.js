const FormData = require('form-data');
const axios = require('axios');

class IPFSService {
  constructor() {
    this.gatewayUrl = process.env.IPFS_GATEWAY_URL || 'https://gateway.lighthouse.storage/ipfs/';
    this.lighthouseApiKey = process.env.LIGHTHOUSE_API_KEY || 'b264213a.d7b840f8858b41f09532c216b3d89c25';
    this.useLighthouse = !!this.lighthouseApiKey;
    
    this.initialize();
  }

  /**
   * Initialize IPFS service
   */
  async initialize() {
    try {
      if (this.useLighthouse) {
        console.log('✅ Using Lighthouse for IPFS storage');
        this.isMockMode = false;
      } else {
        console.warn('⚠️  Lighthouse API key not configured. Running in mock mode.');
        this.isMockMode = true;
      }
    } catch (error) {
      console.error('❌ Failed to initialize IPFS service:', error.message);
      this.isMockMode = true;
    }
  }

  /**
   * Upload data to IPFS and return CID
   * @param {Object|string|Buffer} data - Data to upload
   * @param {string} fileName - Optional filename
   * @returns {string} IPFS CID
   */
  async upload(data, fileName = 'data.json') {
    try {
      let content = data;
      
      // Convert objects to JSON string
      if (typeof data === 'object' && !Buffer.isBuffer(data)) {
        content = JSON.stringify(data, null, 2);
      }
      
      if (this.isMockMode) {
        const result = this.mockUpload(fileName);
        return result.cid;
      }

      const result = await this.uploadToLighthouse(content, fileName);
      console.log(`📄 Uploaded ${fileName} to IPFS: ${result.cid}`);
      return result.cid;
    } catch (error) {
      console.error('❌ Failed to upload to IPFS:', error.message);
      throw error;
    }
  }

  /**
   * Upload to Lighthouse
   * @param {string|Buffer} content - Content to upload
   * @param {string} fileName - Filename
   * @returns {Object} Upload result
   */
  async uploadToLighthouse(content, fileName) {
    try {
      const formData = new FormData();
      
      if (typeof content === 'string') {
        formData.append('file', content, {
          filename: fileName,
          contentType: fileName.endsWith('.json') ? 'application/json' : 'application/octet-stream'
        });
      } else {
        formData.append('file', content, {
          filename: fileName,
          contentType: 'application/octet-stream'
        });
      }

      const response = await axios.post(
        'https://upload.lighthouse.storage/api/v0/add',
        formData,
        {
          headers: {
            ...formData.getHeaders(),
            'Authorization': `Bearer ${this.lighthouseApiKey}`,
          },
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
        }
      );

      const cid = response.data.Hash;
      console.log(`📄 Uploaded ${fileName} to IPFS via Lighthouse: ${cid}`);

      return {
        success: true,
        cid,
        url: `${this.gatewayUrl}${cid}`,
        lighthouseUrl: `https://gateway.lighthouse.storage/ipfs/${cid}`,
        fileName,
        size: response.data.Size,
        uploadedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Lighthouse upload failed:', error.response?.data || error.message);
      throw error;
    }
  }


  /**
   * Retrieve data from IPFS using CID
   * @param {string} cid - IPFS CID
   * @returns {Object} Retrieved data
   */
  async retrieve(cid) {
    try {
      if (this.isMockMode) {
        const result = this.mockRetrieve(cid);
        return result.data;
      }

      const result = await this.retrieveFromLighthouse(cid);
      console.log(`📄 Retrieved data from IPFS: ${cid}`);
      return result.data;
    } catch (error) {
      console.error('❌ Failed to retrieve from IPFS:', error.message);
      throw error;
    }
  }

  /**
   * Retrieve from Lighthouse
   * @param {string} cid - IPFS CID
   * @returns {Object} Retrieved data
   */
  async retrieveFromLighthouse(cid) {
    try {
      const response = await axios.get(`https://gateway.lighthouse.storage/ipfs/${cid}`, {
        timeout: 10000
      });

      return {
        success: true,
        cid,
        data: response.data,
        contentType: response.headers['content-type'],
        retrievedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Lighthouse retrieval failed:', error.message);
      throw error;
    }
  }


  /**
   * Pin content to IPFS
   * @param {string} cid - IPFS CID to pin
   * @returns {Object} Pin result
   */
  async pinContent(cid) {
    try {
      if (this.isMockMode) {
        return { success: true, cid, pinned: true };
      }

      return await this.pinToLighthouse(cid);
    } catch (error) {
      console.error('❌ Failed to pin content:', error.message);
      throw error;
    }
  }

  /**
   * Pin to Lighthouse (Lighthouse automatically pins uploaded files)
   * @param {string} cid - CID to pin
   * @returns {Object} Pin result
   */
  async pinToLighthouse(cid) {
    try {
      // Lighthouse automatically pins files when uploaded, so we just confirm
      // In a real implementation, you might want to verify the file exists
      console.log(`📌 File ${cid} is automatically pinned by Lighthouse`);
      
      return {
        success: true,
        cid,
        pinned: true,
        lighthouseId: cid, // Use CID as identifier
        pinnedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('❌ Lighthouse pin confirmation failed:', error.message);
      throw error;
    }
  }


  /**
   * Get URL for a CID
   * @param {string} cid - IPFS CID
   * @returns {string} URL to access the content
   */
  getUrl(cid) {
    return `${this.gatewayUrl}${cid}`;
  }

  /**
   * Get service status
   * @returns {Object} Service status
   */
  getStatus() {
    return {
      isInitialized: !this.isMockMode,
      isMockMode: this.isMockMode,
      gatewayUrl: this.gatewayUrl,
      hasCredentials: !!this.lighthouseApiKey,
      provider: 'lighthouse'
    };
  }

  // Mock methods for testing/development
  mockUpload(fileName) {
    console.log('🔧 Mock: Uploading to IPFS');
    const mockCid = `Qm${Math.random().toString(36).substr(2, 44)}`;
    return {
      success: true,
      cid: mockCid,
      url: `${this.gatewayUrl}${mockCid}`,
      fileName,
      size: Math.floor(Math.random() * 10000) + 1000,
      uploadedAt: new Date().toISOString()
    };
  }

  mockRetrieve(cid) {
    console.log('🔧 Mock: Retrieving from IPFS');
    return {
      success: true,
      cid,
      data: {
        mock: true,
        message: 'This is mock data from IPFS',
        retrievedAt: new Date().toISOString()
      },
      retrievedAt: new Date().toISOString()
    };
  }
}

// Create singleton instance
const ipfsService = new IPFSService();

module.exports = ipfsService;
