// Simple test server for the extension
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 8080;

// Serve static files
app.use(express.static(__dirname));

// Routes
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
        <title>DApp Verification Extension - Test Server</title>
        <style>
            body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
            .test-link { display: block; margin: 10px 0; padding: 15px; background: #f0f0f0; text-decoration: none; border-radius: 8px; color: #333; }
            .test-link:hover { background: #e0e0e0; }
        </style>
    </head>
    <body>
        <h1>🧪 DApp Verification Extension - Test Server</h1>
        <p>Click the links below to test the extension:</p>
        
        <a href="/test-dapp.html" class="test-link">
            🚀 Test DApp with Certificate
        </a>
        
        <a href="/test-regular.html" class="test-link">
            🌐 Regular Website (Not a DApp)
        </a>
        
        <h2>How to Test:</h2>
        <ol>
            <li>Load the extension in Chrome</li>
            <li>Click on a test link above</li>
            <li>The extension should automatically detect dapps and open the popup</li>
            <li>For regular sites, click the extension icon manually</li>
        </ol>
    </body>
    </html>
  `);
});

app.listen(PORT, () => {
  console.log(`🚀 Test server running on http://localhost:${PORT}`);
  console.log(`📋 Test pages:`);
  console.log(`   http://localhost:${PORT}/test-dapp.html - DApp with certificate`);
  console.log(`   http://localhost:${PORT}/test-regular.html - Regular website`);
});
