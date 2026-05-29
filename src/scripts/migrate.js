import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';
import pg from 'pg';

const { Client } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigration() {
  const dbName = process.env.DB_NAME || 'global_class_booking';

  // 1. Connect to default 'postgres' database to ensure target DB exists
  console.log(`Ensuring database "${dbName}" exists...`);
  const adminClient = new Client({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432', 10),
    database: 'postgres',
  });

  try {
    await adminClient.connect();
    const checkRes = await adminClient.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [dbName]
    );

    if (checkRes.rowCount === 0) {
      // Create target database
      await adminClient.query(`CREATE DATABASE ${dbName}`);
      console.log(`Database "${dbName}" created successfully!`);
    } else {
      console.log(`Database "${dbName}" already exists.`);
    }
  } catch (error) {
    console.error('Error checking/creating database:', error);
    process.exit(1);
  } finally {
    await adminClient.end();
  }

  // 2. Connect to target database to execute DDL schema migrations
  console.log(`Connecting to target database "${dbName}" to run schema migrations...`);
  const client = new Client({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432', 10),
    database: dbName,
  });

  try {
    await client.connect();
    const schemaPath = path.join(__dirname, 'schema.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');
    
    await client.query(sql);
    console.log('Database schema tables and indices migrated successfully!');
  } catch (error) {
    console.error('Error executing database DDL migrations:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

runMigration();
