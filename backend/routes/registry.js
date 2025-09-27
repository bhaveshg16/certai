const express = require('express');
const { body, validationResult } = require('express-validator');
const blockchainService = require('../services/blockchain_service');
const router = express.Router();

// Middleware to check validation results
const checkValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array()
    });
  }
  next();
};

// POST /api/registry/certificate - Register a new certificate
router.post('/certificate', [
  body('certificateId').notEmpty().withMessage('Certificate ID is required'),
  body('holderName').notEmpty().withMessage('Holder name is required'),
  body('holderEmail').isEmail().withMessage('Valid email is required'),
  body('issuerName').notEmpty().withMessage('Issuer name is required'),
  body('certificateType').notEmpty().withMessage('Certificate type is required'),
  body('issueDate').isISO8601().withMessage('Valid issue date is required'),
  body('expiryDate').optional().isISO8601().withMessage('Valid expiry date is required'),
  body('metadata').optional().isObject().withMessage('Metadata must be an object')
], checkValidation, async (req, res) => {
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
    } = req.body;
    
    // Register certificate on blockchain
    const blockchainResult = await blockchainService.registerCertificate({
      certificateId,
      holderName,
      holderEmail,
      issuerName,
      certificateType,
      issueDate,
      expiryDate,
      metadata
    });

    // Generate registration ID
    const registrationId = `REG_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    res.status(201).json({
      success: true,
      data: {
        registrationId,
        certificateId,
        holderName,
        holderEmail,
        issuerName,
        certificateType,
        issueDate,
        expiryDate,
        metadata,
        registeredAt: new Date().toISOString(),
        status: 'registered',
        blockchain: blockchainResult
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Registration failed',
      message: error.message
    });
  }
});

// GET /api/registry/certificate/:certificateId - Get certificate details
router.get('/certificate/:certificateId', (req, res) => {
  try {
    const { certificateId } = req.params;
    
    // Mock certificate retrieval
    res.json({
      success: true,
      data: {
        certificateId,
        holderName: 'John Doe',
        holderEmail: 'john.doe@example.com',
        issuerName: 'Tech Academy',
        certificateType: 'Programming Certificate',
        issueDate: '2024-01-15T00:00:00.000Z',
        expiryDate: '2025-01-15T00:00:00.000Z',
        registeredAt: '2024-01-15T10:30:00.000Z',
        status: 'active',
        blockchainHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef'
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to retrieve certificate',
      message: error.message
    });
  }
});

// GET /api/registry/certificates - List all certificates with pagination
router.get('/certificates', (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    
    // Mock paginated results
    const mockCertificates = Array.from({ length: Math.min(limit, 50) }, (_, i) => ({
      certificateId: `CERT_${offset + i + 1}`,
      holderName: `User ${offset + i + 1}`,
      issuerName: `Institution ${(i % 3) + 1}`,
      certificateType: ['Programming', 'Design', 'Business'][i % 3],
      issueDate: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
      status: ['active', 'expired', 'suspended'][i % 3]
    }));
    
    res.json({
      success: true,
      data: {
        certificates: mockCertificates,
        pagination: {
          page,
          limit,
          total: 150,
          totalPages: Math.ceil(150 / limit),
          hasNext: page < Math.ceil(150 / limit),
          hasPrev: page > 1
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to retrieve certificates',
      message: error.message
    });
  }
});

// PUT /api/registry/certificate/:certificateId - Update certificate
router.put('/certificate/:certificateId', [
  body('holderName').optional().notEmpty().withMessage('Holder name cannot be empty'),
  body('holderEmail').optional().isEmail().withMessage('Valid email is required'),
  body('metadata').optional().isObject().withMessage('Metadata must be an object')
], checkValidation, (req, res) => {
  try {
    const { certificateId } = req.params;
    const updates = req.body;
    
    res.json({
      success: true,
      data: {
        certificateId,
        ...updates,
        updatedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to update certificate',
      message: error.message
    });
  }
});

// DELETE /api/registry/certificate/:certificateId - Revoke certificate
router.delete('/certificate/:certificateId', async (req, res) => {
  try {
    const { certificateId } = req.params;
    const reason = req.body.reason || 'Certificate revoked by issuer';
    
    // Revoke certificate on blockchain
    const blockchainResult = await blockchainService.revokeCertificate(certificateId, reason);
    
    res.json({
      success: true,
      data: {
        certificateId,
        status: 'revoked',
        revokedAt: new Date().toISOString(),
        reason,
        blockchain: blockchainResult
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to revoke certificate',
      message: error.message
    });
  }
});

module.exports = router;
