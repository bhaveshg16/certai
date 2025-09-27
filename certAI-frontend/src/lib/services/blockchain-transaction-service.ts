import { db } from '@/lib/database/connection';

interface PendingBlockchainTransaction {
  id?: number;
  pipelineId: string;
  githubUrl: string;
  blockchainData: any;
  aiReport: any;
  timestamp: string;
  status: 'pending_signature' | 'signed' | 'failed';
  transactionHash?: string;
  error?: string;
  signedAt?: string;
  signedBy?: string;
}

class BlockchainTransactionService {
  private db = db;

  constructor() {
    this.initializeTable();
  }

  private initializeTable() {
    const createTable = `
      CREATE TABLE IF NOT EXISTS pending_blockchain_transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pipelineId TEXT UNIQUE NOT NULL,
        githubUrl TEXT NOT NULL,
        blockchainData TEXT NOT NULL,
        aiReport TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        status TEXT DEFAULT 'pending_signature',
        transactionHash TEXT,
        error TEXT,
        signedAt TEXT,
        signedBy TEXT,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `;
    
    this.db.getDatabase().exec(createTable);
  }

  async storePendingTransaction(transaction: Omit<PendingBlockchainTransaction, 'id'>): Promise<number> {
    const insert = `
      INSERT INTO pending_blockchain_transactions 
      (pipelineId, githubUrl, blockchainData, aiReport, timestamp, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    
    const stmt = this.db.getDatabase().prepare(insert);
    const result = stmt.run([
      transaction.pipelineId,
      transaction.githubUrl,
      JSON.stringify(transaction.blockchainData),
      JSON.stringify(transaction.aiReport),
      transaction.timestamp,
      transaction.status
    ]);
    
    return result.lastInsertRowid as number;
  }

  async getPendingTransactions(): Promise<PendingBlockchainTransaction[]> {
    const select = `
      SELECT * FROM pending_blockchain_transactions 
      WHERE status = 'pending_signature'
      ORDER BY createdAt DESC
    `;
    
    const stmt = this.db.getDatabase().prepare(select);
    const rows = stmt.all();
    
    return rows.map(row => ({
      id: row.id,
      pipelineId: row.pipelineId,
      githubUrl: row.githubUrl,
      blockchainData: JSON.parse(row.blockchainData),
      aiReport: JSON.parse(row.aiReport),
      timestamp: row.timestamp,
      status: row.status as 'pending_signature' | 'signed' | 'failed',
      transactionHash: row.transactionHash,
      error: row.error,
      signedAt: row.signedAt,
      signedBy: row.signedBy
    }));
  }

  async getTransactionByPipelineId(pipelineId: string): Promise<PendingBlockchainTransaction | null> {
    const select = `
      SELECT * FROM pending_blockchain_transactions 
      WHERE pipelineId = ?
    `;
    
    const stmt = this.db.getDatabase().prepare(select);
    const row = stmt.get([pipelineId]);
    
    if (!row) return null;
    
    return {
      id: row.id,
      pipelineId: row.pipelineId,
      githubUrl: row.githubUrl,
      blockchainData: JSON.parse(row.blockchainData),
      aiReport: JSON.parse(row.aiReport),
      timestamp: row.timestamp,
      status: row.status as 'pending_signature' | 'signed' | 'failed',
      transactionHash: row.transactionHash,
      error: row.error,
      signedAt: row.signedAt,
      signedBy: row.signedBy
    };
  }

  async updateTransactionStatus(
    pipelineId: string, 
    status: 'signed' | 'failed',
    transactionHash?: string,
    error?: string,
    signedBy?: string
  ): Promise<void> {
    const update = `
      UPDATE pending_blockchain_transactions 
      SET status = ?, transactionHash = ?, error = ?, signedAt = ?, signedBy = ?, updatedAt = CURRENT_TIMESTAMP
      WHERE pipelineId = ?
    `;
    
    const stmt = this.db.getDatabase().prepare(update);
    stmt.run([
      status,
      transactionHash || null,
      error || null,
      status === 'signed' ? new Date().toISOString() : null,
      signedBy || null,
      pipelineId
    ]);
  }

  async getAllTransactions(): Promise<PendingBlockchainTransaction[]> {
    const select = `
      SELECT * FROM pending_blockchain_transactions 
      ORDER BY createdAt DESC
    `;
    
    const stmt = this.db.getDatabase().prepare(select);
    const rows = stmt.all();
    
    return rows.map(row => ({
      id: row.id,
      pipelineId: row.pipelineId,
      githubUrl: row.githubUrl,
      blockchainData: JSON.parse(row.blockchainData),
      aiReport: JSON.parse(row.aiReport),
      timestamp: row.timestamp,
      status: row.status as 'pending_signature' | 'signed' | 'failed',
      transactionHash: row.transactionHash,
      error: row.error,
      signedAt: row.signedAt,
      signedBy: row.signedBy
    }));
  }

  getStatus() {
    const pendingStmt = this.db.getDatabase().prepare('SELECT COUNT(*) as count FROM pending_blockchain_transactions WHERE status = "pending_signature"');
    const pendingCount = pendingStmt.get()?.count || 0;
    
    const signedStmt = this.db.getDatabase().prepare('SELECT COUNT(*) as count FROM pending_blockchain_transactions WHERE status = "signed"');
    const signedCount = signedStmt.get()?.count || 0;
    
    const failedStmt = this.db.getDatabase().prepare('SELECT COUNT(*) as count FROM pending_blockchain_transactions WHERE status = "failed"');
    const failedCount = failedStmt.get()?.count || 0;

    return {
      isInitialized: true,
      pendingTransactions: pendingCount,
      signedTransactions: signedCount,
      failedTransactions: failedCount,
      totalTransactions: pendingCount + signedCount + failedCount
    };
  }
}

export const blockchainTransactionService = new BlockchainTransactionService();
