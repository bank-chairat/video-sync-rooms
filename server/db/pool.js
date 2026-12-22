const { Pool } = require('pg');
require('dotenv').config();

const connectionString = process.env.DATABASE_URL;
// a database on this computer has no certificate; Supabase needs SSL
const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(connectionString || '');

const pool = new Pool({
  connectionString,
  ssl: isLocal ? false : { rejectUnauthorized: false },
});

module.exports = pool;
