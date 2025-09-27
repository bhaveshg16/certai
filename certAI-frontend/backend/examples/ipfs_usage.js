// Example usage of the simplified IPFS service

const ipfsService = require('../services/ipfs_service');

async function exampleUsage() {
  try {
    console.log('🚀 IPFS Service Example\n');

    // Example 1: Upload a simple object
    console.log('1. Uploading a simple object...');
    const simpleData = {
      message: 'Hello IPFS!',
      timestamp: new Date().toISOString(),
      version: '1.0.0'
    };
    
    const cid1 = await ipfsService.upload(simpleData, 'simple-data.json');
    console.log(`✅ Uploaded with CID: ${cid1}`);
    console.log(`📄 URL: ${ipfsService.getUrl(cid1)}\n`);

    // Example 2: Upload a complex report
    console.log('2. Uploading a complex report...');
    const reportData = {
      metadata: {
        type: 'security-report',
        repository: 'user/repo',
        analysisDate: new Date().toISOString()
      },
      findings: [
        { severity: 'high', description: 'SQL injection vulnerability' },
        { severity: 'medium', description: 'Missing input validation' }
      ],
      recommendations: [
        'Implement parameterized queries',
        'Add input sanitization'
      ],
      score: 7.5
    };
    
    const cid2 = await ipfsService.upload(reportData, 'security-report.json');
    console.log(`✅ Uploaded with CID: ${cid2}`);
    console.log(`📄 URL: ${ipfsService.getUrl(cid2)}\n`);

    // Example 3: Upload raw string data
    console.log('3. Uploading raw string data...');
    const rawData = 'This is raw text data that will be stored on IPFS';
    const cid3 = await ipfsService.upload(rawData, 'raw-data.txt');
    console.log(`✅ Uploaded with CID: ${cid3}`);
    console.log(`📄 URL: ${ipfsService.getUrl(cid3)}\n`);

    // Example 4: Retrieve data using CID
    console.log('4. Retrieving data using CID...');
    const retrievedData = await ipfsService.retrieve(cid1);
    console.log('✅ Retrieved data:', JSON.stringify(retrievedData, null, 2));

    // Example 5: Pin content for persistence
    console.log('\n5. Pinning content for persistence...');
    await ipfsService.pinContent(cid1);
    await ipfsService.pinContent(cid2);
    await ipfsService.pinContent(cid3);
    console.log('✅ All content pinned successfully');

    // Example 6: Check service status
    console.log('\n6. Service status:');
    const status = ipfsService.getStatus();
    console.log(JSON.stringify(status, null, 2));

    console.log('\n🎉 Example completed successfully!');

  } catch (error) {
    console.error('❌ Example failed:', error.message);
  }
}

// Run the example if this file is executed directly
if (require.main === module) {
  exampleUsage();
}

module.exports = exampleUsage;
