// lib/databaseConnection.js
import pkg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pkg;

// Render provides DATABASE_URL automatically, use it if available
const connectionString = process.env.DATABASE_URL || 
  `postgresql://${process.env.DB_USER}:${encodeURIComponent(process.env.DB_PASSWORD)}@${process.env.DB_HOST}:5432/${process.env.DB_NAME}`;

// Configure pool with production settings
const pool = new Pool({
  connectionString,
  // For Render PostgreSQL, SSL is required
  ssl: process.env.NODE_ENV === 'production' ? {
    rejectUnauthorized: false // Required for Render's PostgreSQL
  } : false,
  
  // Pool configuration for better performance
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
  connectionTimeoutMillis: 5000, // Return error after 5 seconds if connection fails
  // For Render free tier, keep connections minimal
  ...(process.env.NODE_ENV === 'production' && {
    max: 10, // Limit connections on free tier
    idleTimeoutMillis: 10000
  })
});

// Test connection with proper error handling
const testConnection = async () => {
  const client = await pool.connect();
  try {
    await client.query('SELECT NOW()');
    console.log('✅ PostgreSQL database connected successfully');
    console.log(`📊 Database: ${process.env.DB_NAME || 'Render DB'}`);
    console.log(`🔌 Pool size: ${pool.options.max}`);
  } catch (err) {
    console.error('❌ Database connection failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
  }
};

// Handle pool errors
pool.on('error', (err) => {
  console.error('❌ Unexpected database error:', err.message);
  // Don't exit on error, let the pool recover
});

// Handle connection timeout
pool.on('connect', () => {
  console.log('🔌 New database client connected');
});

pool.on('remove', () => {
  console.log('🔌 Database client removed from pool');
});

// Test connection on startup
testConnection();

export default pool;