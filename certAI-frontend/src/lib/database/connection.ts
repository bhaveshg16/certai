import Database from 'better-sqlite3';
import { join } from 'path';
import { readFileSync } from 'fs';

// Database configuration
const DB_PATH = process.env.DATABASE_PATH || join(process.cwd(), 'data', 'certai.db');
const DB_DIR = join(process.cwd(), 'data');

// Ensure data directory exists
try {
  const fs = require('fs');
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
} catch (error) {
  console.warn('Could not create data directory:', error);
}

class DatabaseConnection {
  private static instance: DatabaseConnection;
  private db: Database.Database | null = null;

  private constructor() {}

  public static getInstance(): DatabaseConnection {
    if (!DatabaseConnection.instance) {
      DatabaseConnection.instance = new DatabaseConnection();
    }
    return DatabaseConnection.instance;
  }

  public getDatabase(): Database.Database {
    if (!this.db) {
      this.initializeDatabase();
    }
    return this.db!;
  }

  private initializeDatabase(): void {
    try {
      // Create database connection
      this.db = new Database(DB_PATH);
      
      // Enable foreign keys
      this.db.pragma('foreign_keys = ON');
      
      // Set journal mode to WAL for better concurrency
      this.db.pragma('journal_mode = WAL');
      
      // Set synchronous mode for better performance
      this.db.pragma('synchronous = NORMAL');
      
      // Set cache size
      this.db.pragma('cache_size = 10000');
      
      console.log(`✅ Connected to SQLite database: ${DB_PATH}`);
      
      // Initialize schema
      this.initializeSchema();
      
    } catch (error) {
      console.error('❌ Failed to initialize database:', error);
      throw error;
    }
  }

  private initializeSchema(): void {
    try {
      // Use process.cwd() to get the correct path in Next.js environment
      const schemaPath = join(process.cwd(), 'src', 'lib', 'database', 'schema.sql');
      const schema = readFileSync(schemaPath, 'utf8');
      
      // Execute schema
      this.db!.exec(schema);
      console.log('✅ Database schema initialized successfully');
      
    } catch (error) {
      console.error('❌ Failed to initialize schema:', error);
      throw error;
    }
  }

  public close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
      console.log('🔌 Database connection closed');
    }
  }

  // Utility method to run migrations
  public runMigrations(): void {
    try {
      console.log('🔄 Running database migrations...');
      
      // Check if we need to add any new columns or tables
      // This is where you'd add migration logic in the future
      
      console.log('✅ Database migrations completed');
      
    } catch (error) {
      console.error('❌ Migration failed:', error);
      throw error;
    }
  }

  // Utility method to backup database
  public backup(backupPath: string): void {
    if (!this.db) {
      throw new Error('Database not initialized');
    }
    
    try {
      const fs = require('fs');
      const backup = this.db.serialize();
      fs.writeFileSync(backupPath, backup);
      console.log(`✅ Database backed up to: ${backupPath}`);
    } catch (error) {
      console.error('❌ Backup failed:', error);
      throw error;
    }
  }

  // Health check method
  public healthCheck(): boolean {
    try {
      if (!this.db) {
        return false;
      }
      
      const result = this.db.prepare('SELECT 1 as health').get() as { health: number };
      return result.health === 1;
    } catch (error) {
      console.error('❌ Database health check failed:', error);
      return false;
    }
  }
}

// Export singleton instance
export const db = DatabaseConnection.getInstance();

// Export types for better TypeScript support
export interface DatabaseHealth {
  status: 'healthy' | 'unhealthy';
  message: string;
  timestamp: string;
}

export interface DatabaseStats {
  pipelineRuns: number;
  pipelineSteps: number;
  issues: number;
  artifacts: number;
  logs: number;
}
