const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

// Import routes
const verifyRoutes = require('./routes/verify');
const registryRoutes = require('./routes/registry');
const userRoutes = require('./routes/user');
const certificationRoutes = require('./routes/certification');
const applicationRoutes = require('./routes/applications');
const webhookRoutes = require('./routes/webhooks');
const blockchainService = require('./services/blockchain_service');

const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(helmet()); // Security headers
app.use(cors()); // Enable CORS
app.use(morgan('combined')); // Logging
app.use(express.json()); // Parse JSON bodies
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded bodies

// Health check endpoint
app.get('/health', (req, res) => {
  const blockchainStatus = blockchainService.getStatus();
  
  res.status(200).json({
    status: 'OK',
    message: 'CertAI Backend is running',
    timestamp: new Date().toISOString(),
    services: {
      blockchain: blockchainStatus
    }
  });
});

// Blockchain service status endpoint
app.get('/api/blockchain/status', (req, res) => {
  try {
    const status = blockchainService.getStatus();
    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to get blockchain status',
      message: error.message
    });
  }
});

// API Routes
app.use('/api/verify', verifyRoutes);
app.use('/api/registry', registryRoutes);
app.use('/api/user', userRoutes);
app.use('/api/certification', certificationRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/webhooks', webhookRoutes);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    message: `Cannot ${req.method} ${req.originalUrl}`
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

app.listen(PORT, () => {
  console.log(`🚀 CertAI Backend server running on port ${PORT}`);
  console.log(`📊 Health check available at http://localhost:${PORT}/health`);
});

module.exports = app;
