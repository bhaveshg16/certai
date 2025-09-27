import { db } from './connection';
import { pipelineService } from '@/lib/services/pipeline-service';

/**
 * Initialize the database with sample data for testing
 */
export async function initializeDatabase(): Promise<void> {
  try {
    console.log('🚀 Initializing database with sample data...');
    
    // Check if we already have data
    const stats = await pipelineService.getDatabaseStats();
    if (stats.pipelineRuns > 0) {
      console.log('📊 Database already contains data, skipping initialization');
      return;
    }

    // Create sample pipeline runs
    const sampleRuns = [
      {
        name: 'Uniswap V3',
        domain: 'app.uniswap.org',
        ens: 'uniswap.eth',
        description: 'Decentralized exchange protocol for automated market making',
        status: 'pending' as const
      },
      {
        name: 'Compound Finance',
        domain: 'app.compound.finance',
        ens: 'compound.eth',
        description: 'Algorithmic money markets protocol',
        status: 'in-progress' as const
      },
      {
        name: 'Aave Protocol',
        domain: 'app.aave.com',
        ens: 'aave.eth',
        description: 'Decentralized non-custodial liquidity protocol',
        status: 'in-progress' as const
      },
      {
        name: 'SushiSwap',
        domain: 'app.sushi.com',
        ens: 'sushi.eth',
        description: 'Decentralized exchange and automated market maker',
        status: 'completed' as const,
        attestation_hash: '0x1234567890abcdef1234567890abcdef12345678',
        tx_hash: '0xabcdef1234567890abcdef1234567890abcdef12'
      },
      {
        name: '1inch',
        domain: 'app.1inch.io',
        ens: '1inch.eth',
        description: 'DEX aggregator with the best prices',
        status: 'completed' as const,
        attestation_hash: '0x9876543210fedcba9876543210fedcba98765432',
        tx_hash: '0xfedcba0987654321fedcba0987654321fedcba09'
      }
    ];

    // Create pipeline runs
    for (const runData of sampleRuns) {
      const pipelineRunId = await pipelineService.createPipelineRun({
        name: runData.name,
        domain: runData.domain,
        ens: runData.ens,
        description: runData.description,
        created_by: 'system'
      });

      // Update status and completion data for completed runs
      if (runData.status === 'completed') {
        await pipelineService.completePipelineRun(
          pipelineRunId,
          runData.attestation_hash,
          runData.tx_hash
        );
      } else if (runData.status === 'in-progress') {
        await pipelineService.startPipelineRun(pipelineRunId);
        
        // Simulate some progress for in-progress runs
        const pipelineData = await pipelineService.getPipelineRun(pipelineRunId);
        if (pipelineData && pipelineData.steps.length > 0) {
          // Mark first step as completed for Compound
          if (runData.name === 'Compound Finance') {
            await pipelineService.updatePipelineStep(pipelineData.steps[0].id, 'completed');
          }
          
          // Mark first two steps as completed for Aave
          if (runData.name === 'Aave Protocol') {
            await pipelineService.updatePipelineStep(pipelineData.steps[0].id, 'completed');
            await pipelineService.updatePipelineStep(pipelineData.steps[1].id, 'completed');
            
            // Add some sample issues for Aave
            await pipelineService.createIssue({
              pipeline_run_id: pipelineRunId,
              severity: 'medium',
              title: 'Potential Reentrancy Vulnerability',
              description: 'The withdraw function may be vulnerable to reentrancy attacks. Consider using the checks-effects-interactions pattern.',
              category: 'smart-contract',
              suggested_fix: 'Implement reentrancy guards and follow the checks-effects-interactions pattern'
            });

            await pipelineService.createIssue({
              pipeline_run_id: pipelineRunId,
              severity: 'low',
              title: 'Missing Input Validation',
              description: 'Some input parameters are not properly validated before processing.',
              category: 'frontend',
              suggested_fix: 'Add comprehensive input validation and sanitization'
            });

            await pipelineService.createIssue({
              pipeline_run_id: pipelineRunId,
              severity: 'high',
              title: 'Third-party Tracker Detected',
              description: 'Google Analytics and other tracking scripts detected. May compromise user privacy.',
              category: 'tracker',
              suggested_fix: 'Review and remove unnecessary tracking scripts, implement privacy-first analytics'
            });
          }
        }
      }
    }

    console.log('✅ Database initialization completed successfully');
    console.log(`📊 Created ${sampleRuns.length} sample pipeline runs`);

  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
}

/**
 * Reset the database (useful for testing)
 */
export async function resetDatabase(): Promise<void> {
  try {
    console.log('🔄 Resetting database...');
    
    const database = db.getDatabase();
    
    // Delete all data in correct order (respecting foreign keys)
    database.exec(`
      DELETE FROM pipeline_logs;
      DELETE FROM pipeline_artifacts;
      DELETE FROM issues;
      DELETE FROM pipeline_steps;
      DELETE FROM pipeline_runs;
    `);
    
    console.log('✅ Database reset completed');
    
  } catch (error) {
    console.error('❌ Database reset failed:', error);
    throw error;
  }
}

/**
 * Health check for the database
 */
export async function healthCheck(): Promise<{
  status: 'healthy' | 'unhealthy';
  message: string;
  timestamp: string;
  stats?: any;
}> {
  try {
    const isHealthy = db.healthCheck();
    
    if (!isHealthy) {
      return {
        status: 'unhealthy',
        message: 'Database connection failed',
        timestamp: new Date().toISOString()
      };
    }

    const stats = await pipelineService.getDatabaseStats();
    
    return {
      status: 'healthy',
      message: 'Database is healthy',
      timestamp: new Date().toISOString(),
      stats
    };

  } catch (error) {
    return {
      status: 'unhealthy',
      message: `Database health check failed: ${error}`,
      timestamp: new Date().toISOString()
    };
  }
}
