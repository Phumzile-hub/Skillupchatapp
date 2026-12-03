// Runs every .sql file in database/migrations in order. Works on Windows, macOS and Linux.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

(async () => {
  const url = process.env.DATABASE_URL;
  if (!url) { console.error('DATABASE_URL is not set in .env'); process.exit(1); }
  const client = new Client({
    connectionString: url,
    ssl: url.includes('sslmode=require') ? { rejectUnauthorized: false } : undefined,
  });
  await client.connect();
  const dir = path.join(__dirname, '..', 'database', 'migrations');
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    console.log('Running', file);
    await client.query(fs.readFileSync(path.join(dir, file), 'utf8'));
  }
  await client.end();
  console.log('Done');
})().catch((err) => { console.error(err.message); process.exit(1); });
