//room-users roles & relationships
//default host is xyzabc
const pool = require('../db/pool');

async function addUserToRoom(user_id, room_id, role = 'viewer') {
  try {
    await pool.query(
      `INSERT INTO room_users (user_id, room_id, role, joined_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (user_id, room_id) DO NOTHING`,
      [user_id, room_id, role]
    );
  } catch (error) {
    console.error('addUserToRoom error:', error);
    throw error;
  }
}

async function assignHost (user_id, room_id) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');    //succeed or fail together

    await client.query(
      `UPDATE room_users SET role = 'host' WHERE user_id = $1 AND room_id = $2`,
      [user_id, room_id]
    );
    await client.query(
      `UPDATE rooms SET host_id = $1 WHERE id = $2`,
      [user_id, room_id]
    );

    await client.query('COMMIT');   //commit to db
  } catch (error) {
    await client.query('ROLLBACK'); //if error, undo everything keep db unchanged
    console.error('assignHost error:', error);
    throw error;
  } finally {
    client.release(); 
  }
}

//just for this, i will use roomId to keep it consistent
async function getUsersInRoom(roomId) {
  try {
    const result = await pool.query(
      `SELECT u.username
       FROM users u
       INNER JOIN room_users ru ON u.id = ru.user_id
       WHERE ru.room_id = $1`,
      [roomId]
    );
    return result.rows;
  } catch (error) {
    console.error('getUsersInRoom error:', error);
    throw error;
  }
}

//one person, only if they really joined this room
async function getUserInRoom(userId, roomId) {
  const result = await pool.query(
    `SELECT u.id, u.username
     FROM users u
     INNER JOIN room_users ru ON u.id = ru.user_id
     WHERE ru.user_id = $1 AND ru.room_id = $2`,
    [userId, roomId]
  );
  return result.rows[0];
}

module.exports = {
  getUserInRoom,
  assignHost,
  addUserToRoom,
  getUsersInRoom
}