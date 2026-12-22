const pool = require('../db/pool');

async function createUser(user_id, username = null) {
  const result = await pool.query(
    `INSERT INTO users (id, username, created_at)
     VALUES ($1, $2, NOW())
     RETURNING *`,
    [user_id, username]
  );
  return result.rows[0];
}

async function getUserById(user_id) {
  const result = await pool.query(
    `SELECT * FROM users WHERE id = $1`,
    [user_id]
  );
  return result.rows[0];
}

module.exports = {
  getUserById,
  createUser,
};
