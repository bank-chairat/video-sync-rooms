// Runs the whole app on this computer: npm run try
// Uses a small built-in PostgreSQL that lives in memory, so nothing is kept after you stop it.
const fs = require('fs');
const path = require('path');
const { PGlite } = require('@electric-sql/pglite');

(async () => {
  const db = new PGlite();
  await db.exec(fs.readFileSync(path.join(__dirname, 'db/schema.sql'), 'utf8'));

  // stands in for db/pool.js: same query() and connect()
  const query = (text, params) => db.query(text, params);
  const file = require.resolve('./db/pool');
  require.cache[file] = { id: file, filename: file, loaded: true, exports: { query, connect: async () => ({ query, release() {} }) } };

  process.env.CLIENT_BUILD = path.join(__dirname, '../client/build');
  process.env.PORT = process.env.PORT || '3001';
  if (!fs.existsSync(process.env.CLIENT_BUILD)) {
    console.error('Build the client first: cd client && npm install && npm run build');
    process.exit(1);
  }
  require('./index');
  console.log(`\n  WeTube is ready: http://localhost:${process.env.PORT}\n`);
})();
