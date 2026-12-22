const pool = require('../db/pool');

async function saveToDatabase (roomId, userId, message) {
  const result = await pool.query(
    `INSERT INTO messages (room_id, user_id, message)
    VALUES ($1, $2, $3)
    RETURNING *`,
    [roomId, userId, message]
  )
  return result.rows[0];
}

//join messages with users to get usernames
async function getMessagesByRoom(roomId) {
  const result = await pool.query(
    `SELECT 
       m.room_id, 
       m.message AS text, 
       m.sent_at,
       m.user_id AS userId,
       u.username AS user  
     FROM messages m
     JOIN users u ON m.user_id = u.id
     WHERE m.room_id = $1
     ORDER BY m.sent_at ASC`,
    [roomId]
  );

  // Format message time for frontend
  return result.rows.map(msg => ({
    ...msg,
    time: new Date(msg.sent_at).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    })
  }));
}

module.exports = {
  saveToDatabase,
  getMessagesByRoom
};
