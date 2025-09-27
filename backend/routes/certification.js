const express = require('express');
const { body, validationResult } = require('express-validator');
const githubService = require('../services/github_service');
const aiAgentService = require('../services/ai_agent_service');
const ipfsService = require('../services/ipfs_service');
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

// POST /api/certification/analyze - Start certification pipeline (legacy)
router.post('/analyze', [
  body('githubUrl')
    .notEmpty()
    .withMessage('GitHub URL is required')
    .isURL()
    .withMessage('Must be a valid URL'),
  body('developerInfo.name')
    .notEmpty()
    .withMessage('Developer name is required'),
  body('developerInfo.email')
    .isEmail()
    .withMessage('Valid developer email is required'),
  body('developerInfo.organization')
    .optional()
    .isString()
    .withMessage('Organization must be a string'),
  body('developerInfo.website')
    .optional()
    .isURL()
    .withMessage('Website must be a valid URL'),
  body('developerInfo.description')
    .optional()
    .isString()
    .withMessage('Description must be a string'),
  body('registerOnBlockchain')
    .optional()
    .isBoolean()
    .withMessage('registerOnBlockchain must be a boolean'),
  body('certificateExpiry')
    .optional()
    .isISO8601()
    .withMessage('Certificate expiry must be a valid ISO date')
], checkValidation, async (req, res) => {
  try {
    console.log('🚀 Starting legacy certification analysis pipeline...');
    console.log('⚠️  Consider using /api/applications/register for new applications');
    
    const result = await executeLegacyPipeline(req.body);
    
    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'Certification analysis completed successfully',
        data: result.data,
        pipelineId: result.pipelineId,
        duration: result.duration
      });
    } else {
      res.status(500).json({
        error: 'Certification analysis failed',
        message: result.error,
        pipelineId: result.pipelineId,
        status: result.status
      });
    }
  } catch (error) {
    console.error('❌ Certification analysis error:', error.message);
    res.status(500).json({
      error: 'Certification analysis failed',
      message: error.message
    });
  }
});

// GET /api/certification/status/:pipelineId - Get pipeline status (legacy)
router.get('/status/:pipelineId', (req, res) => {
  res.json({
    success: true,
    message: 'Legacy pipeline status endpoint - use /api/applications/register for new applications',
    data: {
      pipelineId: req.params.pipelineId,
      status: 'legacy',
      message: 'This endpoint is deprecated. Use the new application registration system.'
    }
  });
});

// GET /api/certification/steps - Get pipeline steps (legacy)
router.get('/steps', (req, res) => {
  res.json({
    success: true,
    message: 'Legacy pipeline steps endpoint - use /api/applications/register for new applications',
    data: {
      steps: ['validation', 'github_fetch', 'repository_analysis', 'security_analysis', 'quality_analysis', 'certification_analysis', 'ipfs_upload', 'blockchain_registration'],
      totalSteps: 8,
      deprecated: true
    }
  });
});

// GET /api/certification/service-status - Get all service statuses (legacy)
router.get('/service-status', async (req, res) => {
  try {
    const status = {
      isInitialized: true,
      services: {
        github: githubService.getStatus(),
        ai: aiAgentService.getStatus(),
        ipfs: ipfsService.getStatus(),
        blockchain: blockchainService.getStatus()
      },
      deprecated: true,
      message: 'Use /api/applications/status/service for new applications'
    };
    
    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to get service status',
      message: error.message
    });
  }
});

// POST /api/certification/quick-analysis - Quick analysis without blockchain registration
router.post('/quick-analysis', [
  body('githubUrl')
    .notEmpty()
    .withMessage('GitHub URL is required')
    .isURL()
    .withMessage('Must be a valid URL'),
  body('developerInfo.name')
    .notEmpty()
    .withMessage('Developer name is required'),
  body('developerInfo.email')
    .isEmail()
    .withMessage('Valid developer email is required')
], checkValidation, async (req, res) => {
  try {
    console.log('⚡ Starting quick certification analysis...');
    
    // Add registerOnBlockchain: false to request
    const requestData = {
      ...req.body,
      registerOnBlockchain: false
    };
    
    const result = await executeLegacyPipeline(requestData);
    
    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'Quick certification analysis completed successfully',
        data: {
          repository: result.data.repository,
          developerInfo: result.data.developerInfo,
          reports: result.data.reports,
          ipfs: result.data.ipfs,
          // Exclude blockchain data for quick analysis
          metadata: {
            ...result.data.metadata,
            pipeline: {
              ...result.data.metadata.pipeline,
              type: 'quick-analysis'
            }
          }
        },
        pipelineId: result.pipelineId,
        duration: result.duration
      });
    } else {
      res.status(500).json({
        error: 'Quick certification analysis failed',
        message: result.error,
        pipelineId: result.pipelineId,
        status: result.status
      });
    }
  } catch (error) {
    console.error('❌ Quick certification analysis error:', error.message);
    res.status(500).json({
      error: 'Quick certification analysis failed',
      message: error.message
    });
  }
});

// POST /api/certification/register-existing - Register existing analysis on blockchain
router.post('/register-existing', [
  body('pipelineId')
    .notEmpty()
    .withMessage('Pipeline ID is required'),
  body('domain')
    .optional()
    .isString()
    .withMessage('Domain must be a string'),
  body('expiresAt')
    .optional()
    .isISO8601()
    .withMessage('Expiry date must be a valid ISO date')
], checkValidation, async (req, res) => {
  try {
    const { pipelineId, domain, expiresAt } = req.body;
    
    // Get pipeline result (you might want to store this in a database)
    const status = { status: 'legacy', message: 'Use /api/applications/register for new applications' };
    
    if (!status || status.status !== 'completed') {
      return res.status(400).json({
        error: 'Pipeline not completed',
        message: 'Pipeline must be completed before blockchain registration'
      });
    }
    
    // For now, return a placeholder response
    // You would need to implement storage/retrieval of pipeline results
    res.json({
      success: true,
      message: 'Blockchain registration initiated',
      data: {
        pipelineId,
        domain: domain || 'example.com',
        expiresAt: expiresAt || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        registeredAt: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to register on blockchain',
      message: error.message
    });
  }
});

// GET /api/certification/history - Get certification history (placeholder)
router.get('/history', (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    
    // Placeholder response - implement with actual data storage
    res.json({
      success: true,
      data: {
        certifications: [],
        pagination: {
          page,
          limit,
          total: 0,
          totalPages: 0,
          hasNext: false,
          hasPrev: false
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to get certification history',
      message: error.message
    });
  }
});

// GET /api/certification/verify/:certificateId - Verify a certificate
router.get('/verify/:certificateId', async (req, res) => {
  try {
    const { certificateId } = req.params;
    
    // This would integrate with your blockchain verification
    // For now, return a placeholder response
    res.json({
      success: true,
      data: {
        certificateId,
        isValid: true,
        verifiedAt: new Date().toISOString(),
        status: 'valid',
        issuer: 'CertAI',
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to verify certificate',
      message: error.message
    });
  }
});

/**
 * Execute legacy certification pipeline
 * @param {Object} requestData - Pipeline request data
 * @returns {Object} Pipeline result
 */
async function executeLegacyPipeline(requestData) {
  try {
    console.log('🔧 Executing legacy certification pipeline...');
    
    // Step 1: Fetch repository information
    const repositoryInfo = await githubService.getRepositoryInfo(requestData.githubUrl);
    if (!repositoryInfo.success) {
      throw new Error('Failed to fetch repository information');
    }

    // Step 2: Fetch additional repository data
    const [commits, issues, pullRequests, contributors] = await Promise.all([
      githubService.getRepositoryCommits(requestData.githubUrl, 50),
      githubService.getRepositoryIssues(requestData.githubUrl, 'open', 30),
      githubService.getRepositoryPullRequests(requestData.githubUrl, 'open', 30),
      githubService.getRepositoryContributors(requestData.githubUrl)
    ]);

    // Step 3: Generate AI reports
    const [securityReport, qualityReport, certificationReport] = await Promise.all([
      aiAgentService.generateSecurityReport(repositoryInfo.data, requestData.developerInfo),
      aiAgentService.generateQualityReport(repositoryInfo.data, requestData.developerInfo),
      aiAgentService.generateCertificationReport(repositoryInfo.data, requestData.developerInfo)
    ]);

    // Step 4: Upload reports to IPFS
    const reportPackage = {
      metadata: {
        repository: repositoryInfo.data.fullName,
        analysisDate: new Date().toISOString(),
        pipelineVersion: '1.0.0',
        reportTypes: ['security', 'quality', 'certification'],
        type: 'legacy-certification'
      },
      repository: repositoryInfo.data,
      reports: {
        security: securityReport.data,
        quality: qualityReport.data,
        certification: certificationReport.data
      },
      additionalData: {
        commits: commits.data,
        issues: issues.data,
        pullRequests: pullRequests.data,
        contributors: contributors.data
      }
    };

    const comprehensiveReportCID = await ipfsService.upload(
      reportPackage,
      `${repositoryInfo.data.name}-legacy-certification-report.json`
    );

    await ipfsService.pinContent(comprehensiveReportCID);

    const result = {
      success: true,
      repository: repositoryInfo.data,
      reports: {
        security: securityReport.data,
        quality: qualityReport.data,
        certification: certificationReport.data
      },
      ipfs: {
        comprehensiveReportCID,
        pinned: true
      }
    };

    // Step 5: Register on blockchain if requested
    if (requestData.registerOnBlockchain) {
      const resourceHash = generateResourceHash('legacy', 'main');
      const blockchainData = {
        domain: requestData.domain || `${repositoryInfo.data.owner}.github.io/${repositoryInfo.data.name}`,
        resourceHash,
        developerDID: requestData.developerInfo.email,
        expiresAt: requestData.certificateExpiry || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        aiReportCID: comprehensiveReportCID,
        metadata: {
          repository: repositoryInfo.data.fullName,
          language: repositoryInfo.data.language,
          stars: repositoryInfo.data.stars,
          forks: repositoryInfo.data.forks,
          certificationScore: certificationReport.data.report?.overallScore || 0,
          riskLevel: certificationReport.data.riskLevel || 'medium',
          confidence: certificationReport.data.confidence || 0.5,
          analysisDate: new Date().toISOString(),
          type: 'legacy-certification'
        }
      };

      const blockchainResult = await blockchainService.registerNewDeployment(blockchainData);
      result.blockchain = blockchainResult;
    }

    return result;
  } catch (error) {
    console.error('❌ Legacy pipeline execution failed:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Generate resource hash for legacy certification
 * @param {string} sha - SHA or identifier
 * @param {string} ref - Reference
 * @returns {string} Resource hash
 */
function generateResourceHash(sha, ref) {
  const crypto = require('crypto');
  const hashInput = `${sha}-${ref}-${Date.now()}`;
  return crypto.createHash('sha256').update(hashInput).digest('hex');
}

module.exports = router;
