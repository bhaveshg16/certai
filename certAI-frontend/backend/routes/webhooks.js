const express = require('express');
const webhookService = require('../services/webhook_service');
const router = express.Router();

// Middleware to parse raw body for webhook signature verification
const rawBodyParser = express.raw({ type: 'application/json' });

// POST /api/webhooks/github/deployment - GitHub deployment webhook
router.post('/github/deployment', rawBodyParser, async (req, res) => {
  try {
    const signature = req.headers['x-hub-signature-256'];
    const event = req.headers['x-github-event'];
    const deliveryId = req.headers['x-github-delivery'];
    
    console.log(`📡 Received GitHub webhook: ${event} (${deliveryId})`);

    // Parse JSON payload
    let payload;
    try {
      payload = JSON.parse(req.body.toString());
    } catch (error) {
      console.error('❌ Failed to parse webhook payload:', error.message);
      return res.status(400).json({
        error: 'Invalid JSON payload',
        message: 'Failed to parse webhook payload'
      });
    }

    // Process webhook
    const result = await webhookService.handleWebhook(payload, signature, event);
    
    res.status(200).json({
      success: true,
      message: 'Webhook processed successfully',
      data: result
    });
  } catch (error) {
    console.error('❌ Webhook processing error:', error.message);
    res.status(500).json({
      error: 'Webhook processing failed',
      message: error.message
    });
  }
});

// GET /api/webhooks/github/test - Test webhook endpoint
router.get('/github/test', (req, res) => {
  res.json({
    success: true,
    message: 'GitHub webhook endpoint is active',
    data: {
      endpoint: '/api/webhooks/github/deployment',
      methods: ['POST'],
      headers: {
        'Content-Type': 'application/json',
        'X-Hub-Signature-256': 'sha256=...',
        'X-GitHub-Event': 'deployment',
        'X-GitHub-Delivery': 'uuid'
      }
    }
  });
});

// POST /api/webhooks/github/test - Test webhook with sample data
router.post('/github/test', async (req, res) => {
  try {
    // Sample deployment payload for testing
    const samplePayload = {
      action: 'created',
      deployment: {
        id: 123456,
        sha: 'abc123def456',
        ref: 'main',
        environment: 'production',
        created_at: new Date().toISOString()
      },
      repository: {
        full_name: 'test/repository',
        html_url: 'https://github.com/test/repository'
      }
    };

    const result = await webhookService.handleWebhook(
      samplePayload,
      'test-signature',
      'deployment'
    );

    res.json({
      success: true,
      message: 'Test webhook processed',
      data: result
    });
  } catch (error) {
    console.error('❌ Test webhook error:', error.message);
    res.status(500).json({
      error: 'Test webhook failed',
      message: error.message
    });
  }
});

// GET /api/webhooks/status - Get webhook service status
router.get('/status', (req, res) => {
  try {
    const status = webhookService.getStatus();
    
    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to get webhook status',
      message: error.message
    });
  }
});

module.exports = router;
