#!/usr/bin/env node

/**
 * Database initialization script
 * This script initializes the SQLite database with the schema and sample data
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

async function initializeDatabase() {
  console.log('🚀 Initializing CertAI Database...');
  
  try {
    // Ensure data directory exists
    const dataDir = path.join(process.cwd(), 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
      console.log('📁 Created data directory');
    }

    // Run the database initialization via API
    console.log('🔄 Initializing database schema and sample data...');
    
    const response = await fetch('http://localhost:3000/api/database/init', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action: 'init' })
    });

    if (response.ok) {
      const result = await response.json();
      console.log('✅', result.message);
    } else {
      const error = await response.text();
      console.error('❌ Database initialization failed:', error);
      process.exit(1);
    }

    console.log('🎉 Database initialization completed successfully!');
    console.log('📊 You can now start the application with: npm run dev');

  } catch (error) {
    console.error('❌ Failed to initialize database:', error.message);
    console.log('💡 Make sure the Next.js server is running on port 3000');
    console.log('💡 Run "npm run dev" first, then run this script in another terminal');
    process.exit(1);
  }
}

// Run the initialization
initializeDatabase();
