const pool = require('../db/pool');

async function createRoom (roomId, hostId) {
  const result = await pool.query(
    `INSERT INTO rooms (id, name, host_id) VALUES ($1, $2, $3) RETURNING *`,
    [roomId, `Room-${roomId}`, hostId]
  );
  console.log('Query result:', result.rows[0]); // debug log
  return result.rows[0]; //row that was just inserted 
};

async function getRoomById (id) {
  const result = await pool.query(
    `SELECT * FROM rooms WHERE id = $1`, 
    [id]
  );
  return result.rows[0];
}

module.exports = {
  createRoom,
  getRoomById

};
