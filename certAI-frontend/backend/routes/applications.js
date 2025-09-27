const express = require('express');
const { body, validationResult } = require('express-validator');
const applicationRegistryService = require('../services/application_registry_service');
const deploymentCertificationPipeline = require('../services/deployment_certification_pipeline_service');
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

// POST /api/applications/register - Register a new application
router.post('/register', [
  body('githubUrl')
    .notEmpty()
    .withMessage('GitHub URL is required')
    .isURL()
    .withMessage('Must be a valid URL'),
  body('domain')
    .optional()
    .isString()
    .withMessage('Domain must be a string'),
], async (req, res) => {
  try {
    console.log('🚀 Registering new application...');
    
    // Register application
    const registrationResult = await applicationRegistryService.registerApplication(req.body);
    
    if (!registrationResult.success) {
      return res.status(500).json({
        error: 'Application registration failed',
        message: 'Failed to register application'
      });
    }

    // Start async certification analysis: URL → AI → IPFS → Blockchain
    console.log('🔍 Starting async certification analysis...');
    
    // Add default developer info if not provided
    const application = registrationResult.data.application;
    if (!application.developerInfo) {
      application.developerInfo = {
        name: 'Unknown Developer',
        email: 'developer@example.com',
        organization: 'Unknown Organization'
      };
    }
    
    const initialAnalysis = await performSimplifiedCertification(application);

    res.status(201).json({
      success: true,
      message: 'Application registered successfully. AI analysis started in background.',
      data: {
        appId: registrationResult.data.appId,
        webhookUrl: registrationResult.data.webhookUrl,
        webhookSecret: registrationResult.data.webhookSecret,
        initialAnalysis: initialAnalysis.success ? {
          pipelineId: initialAnalysis.pipelineId,
          status: initialAnalysis.status,
          message: initialAnalysis.message,
          estimatedDuration: initialAnalysis.estimatedDuration,
          checkStatusUrl: initialAnalysis.checkStatusUrl,
          startedAt: initialAnalysis.startedAt
        } : {
          error: initialAnalysis.error,
          pipelineId: initialAnalysis.pipelineId
        },
        application: registrationResult.data.application
      }
    });
  } catch (error) {
    console.error('❌ Application registration error:', error.message);
    res.status(500).json({
      error: 'Application registration failed',
      message: error.message
    });
  }
});

// GET /api/applications/:appId - Get application details
router.get('/:appId', async (req, res) => {
  try {
    const { appId } = req.params;
    const application = await applicationRegistryService.getApplication(appId);
    
    if (!application) {
      return res.status(404).json({
        error: 'Application not found',
        message: `Application ${appId} not found`
      });
    }
    
    res.json({
      success: true,
      data: application
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to get application',
      message: error.message
    });
  }
});

// GET /api/applications/:appId/deployments - Get deployment history
router.get('/:appId/deployments', async (req, res) => {
  try {
    const { appId } = req.params;
    const limit = parseInt(req.query.limit) || 20;
    
    const history = await applicationRegistryService.getDeploymentHistory(appId, limit);
    
    if (!history.success) {
      return res.status(404).json({
        error: 'Application not found',
        message: `Application ${appId} not found`
      });
    }
    
    res.json(history);
  } catch (error) {
    res.status(500).json({
      error: 'Failed to get deployment history',
      message: error.message
    });
  }
});

// GET /api/applications/:appId/deployments/:deploymentId - Get specific deployment status
router.get('/:appId/deployments/:deploymentId', async (req, res) => {
  try {
    const { appId, deploymentId } = req.params;
    
    // Get application to verify it exists
    const application = await applicationRegistryService.getApplication(appId);
    if (!application) {
      return res.status(404).json({
        error: 'Application not found',
        message: `Application ${appId} not found`
      });
    }
    
    // Get deployment history to find specific deployment
    const history = await applicationRegistryService.getDeploymentHistory(appId, 100);
    if (!history.success) {
      return res.status(500).json({
        error: 'Failed to get deployment history',
        message: 'Could not retrieve deployment history'
      });
    }
    
    // Find the specific deployment
    const deployment = history.data.deployments.find(d => d.deploymentId === deploymentId);
    if (!deployment) {
      return res.status(404).json({
        error: 'Deployment not found',
        message: `Deployment ${deploymentId} not found for application ${appId}`
      });
    }
    
    res.json({
      success: true,
      data: {
        appId,
        deploymentId: deployment.deploymentId,
        sha: deployment.sha,
        environment: deployment.environment,
        certificateId: deployment.certificateId,
        previousCertificateId: deployment.previousCertificateId,
        status: deployment.status,
        statusDescription: deployment.statusDescription,
        createdAt: deployment.createdAt,
        updatedAt: deployment.updatedAt,
        repositoryName: history.data.repositoryName,
        currentCertificateId: history.data.currentCertificateId
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to get deployment status',
      message: error.message
    });
  }
});

// GET /api/applications/:appId/certificates - Get all certificates for an application
router.get('/:appId/certificates', async (req, res) => {
  try {
    const { appId } = req.params;
    const application = await applicationRegistryService.getApplication(appId);
    
    if (!application) {
      return res.status(404).json({
        error: 'Application not found',
        message: `Application ${appId} not found`
      });
    }

    const history = await applicationRegistryService.getDeploymentHistory(appId, 50);
    
    res.json({
      success: true,
      data: {
        appId,
        currentCertificateId: application.currentCertificateId,
        totalCertificates: history.data.totalDeployments,
        certificates: history.data.deployments.map(deployment => ({
          certificateId: deployment.certificateId,
          deploymentId: deployment.deploymentId,
          sha: deployment.sha,
          environment: deployment.environment,
          createdAt: deployment.createdAt,
          status: deployment.status
        }))
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to get certificates',
      message: error.message
    });
  }
});

// POST /api/applications/:appId/deactivate - Deactivate an application
router.post('/:appId/deactivate', async (req, res) => {
  try {
    const { appId } = req.params;
    const result = await applicationRegistryService.deactivateApplication(appId);
    
    if (!result.success) {
      return res.status(404).json({
        error: 'Application not found',
        message: `Application ${appId} not found`
      });
    }
    
    res.json({
      success: true,
      message: 'Application deactivated successfully',
      data: result.data
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to deactivate application',
      message: error.message
    });
  }
});

// GET /api/applications - List all applications
router.get('/', async (req, res) => {
  try {
    const applications = await applicationRegistryService.getAllApplications();
    const appList = Array.from(applications.values()).map(app => ({
      appId: app.appId,
      repositoryName: app.repositoryName,
      domain: app.domain,
      isActive: app.isActive,
      deploymentCount: app.deploymentCount,
      currentCertificateId: app.currentCertificateId,
      createdAt: app.createdAt,
      lastDeploymentAt: app.lastDeploymentAt
    }));
    
    res.json({
      success: true,
      data: {
        applications: appList,
        total: appList.length,
        active: appList.filter(app => app.isActive).length
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to list applications',
      message: error.message
    });
  }
});

// POST /api/applications/analyze-url - Analyze GitHub URL and get certificate
router.post('/analyze-url', [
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
    .withMessage('Website must be a valid URL')
], checkValidation, async (req, res) => {
  try {
    console.log('🔍 Starting async URL analysis...');
    
    const { githubUrl, developerInfo, webhookUrl } = req.body;
    
    // Use the deployment certification pipeline service for async flow
    const deploymentCertificationPipeline = require('../services/deployment_certification_pipeline_service');

    // Prepare options with webhook URL for notifications
    const options = {
      webhookUrl: webhookUrl || null
    };
    
    // Start async AI analysis pipeline
    const result = await deploymentCertificationPipeline.processUrlToCertificate(
      githubUrl,
      developerInfo,
      options
    );
    
    if (result.success) {
      res.json({
        success: true,
        message: 'AI analysis started successfully. Processing in background.',
        data: {
          githubUrl: result.githubUrl,
          pipelineId: result.pipelineId,
          status: result.status,
          message: result.message,
          estimatedDuration: result.estimatedDuration,
          checkStatusUrl: result.checkStatusUrl,
          startedAt: result.startedAt
        }
      });
    } else {
      res.status(500).json({
        error: 'Failed to start URL analysis',
        message: result.error,
        data: {
          githubUrl: result.githubUrl,
          pipelineId: result.pipelineId,
          error: result.error
        }
      });
    }
  } catch (error) {
    console.error('❌ URL analysis error:', error.message);
    res.status(500).json({
      error: 'URL analysis failed',
      message: error.message
    });
  }
});

// GET /api/applications/status/service - Get service status
router.get('/status/service', (req, res) => {
  try {
    const status = applicationRegistryService.getStatus();
    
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

// GET /api/applications/pipeline/status/:pipelineId - Get pipeline status
router.get('/pipeline/status/:pipelineId', async (req, res) => {
  try {
    const { pipelineId } = req.params;
    
    const status = deploymentCertificationPipeline.getPipelineStatus(pipelineId);
    
    if (!status) {
      return res.status(404).json({
        error: 'Pipeline not found',
        message: `Pipeline ${pipelineId} not found`
      });
    }
    
    res.json({
      success: true,
      data: {
        pipelineId,
        status: status.status,
        currentStep: status.currentStep,
        progress: status.progress,
        startedAt: status.startedAt,
        updatedAt: status.updatedAt,
        githubUrl: status.githubUrl,
        error: status.error || null,
        data: status.data || {}
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to get pipeline status',
      message: error.message
    });
  }
});

// GET /api/applications/deployments/:deploymentId/status - Get deployment status across all applications
router.get('/deployments/:deploymentId/status', async (req, res) => {
  try {
    const { deploymentId } = req.params;
    
    // Get all applications
    const applications = await applicationRegistryService.getAllApplications();
    let foundDeployment = null;
    let foundAppId = null;
    
    // Search through all applications for the deployment
    for (const [appId, app] of applications) {
      const history = await applicationRegistryService.getDeploymentHistory(appId, 100);
      if (history.success) {
        const deployment = history.data.deployments.find(d => d.deploymentId === deploymentId);
        if (deployment) {
          foundDeployment = deployment;
          foundAppId = appId;
          break;
        }
      }
    }
    
    if (!foundDeployment) {
      return res.status(404).json({
        error: 'Deployment not found',
        message: `Deployment ${deploymentId} not found in any application`
      });
    }
    
    res.json({
      success: true,
      data: {
        appId: foundAppId,
        deploymentId: foundDeployment.deploymentId,
        sha: foundDeployment.sha,
        environment: foundDeployment.environment,
        certificateId: foundDeployment.certificateId,
        previousCertificateId: foundDeployment.previousCertificateId,
        status: foundDeployment.status,
        statusDescription: foundDeployment.statusDescription,
        createdAt: foundDeployment.createdAt,
        updatedAt: foundDeployment.updatedAt
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to get deployment status',
      message: error.message
    });
  }
});

/**
 * Perform simplified certification analysis: URL → AI → IPFS → Blockchain (Async)
 * @param {Object} application - Application data
 * @returns {Object} Analysis result
 */
async function performSimplifiedCertification(application) {
  try {
    console.log('🔍 Starting async simplified certification analysis...');
    
    // Use the deployment certification pipeline service for async flow
    const deploymentCertificationPipeline = require('../services/deployment_certification_pipeline_service');

    // Prepare options with webhook URL for notifications
    const options = {
      webhookUrl: application.webhookUrl || null,
      appId: application.appId
    };

    // Start async AI analysis pipeline
    const result = await deploymentCertificationPipeline.processUrlToCertificate(
      application.githubUrl,
      application.developerInfo,
      options
    );

    if (result.success) {
      return {
        success: true,
        pipelineId: result.pipelineId,
        status: result.status,
        message: result.message,
        estimatedDuration: result.estimatedDuration,
        checkStatusUrl: result.checkStatusUrl,
        startedAt: result.startedAt
      };
    } else {
      return {
        success: false,
        error: result.error,
        pipelineId: result.pipelineId
      };
    }
  } catch (error) {
    console.error('❌ Simplified certification analysis failed:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Generate resource hash for initial certification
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
