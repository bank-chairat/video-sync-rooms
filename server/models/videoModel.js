const pool = require('../db/pool');

async function addNewVideo ({ roomId, videoUrl }) {
  //find max q. in the room
  const maxQueueRes = await pool.query(
    `SELECT COALESCE(MAX(queue), 0) AS max_queue FROM videos WHERE room_id = $1`,
    [roomId]
  );
  const maxQueue = maxQueueRes.rows[0].max_queue;

  const result = await pool.query(
    `INSERT INTO videos (room_id, video_url, queue) VALUES ($1, $2, $3) RETURNING *`,
    [roomId, videoUrl, maxQueue + 1]
  );
  return result.rows[0]; //row that was just inserted 
}

async function getVideos (roomId) {
  const result = await pool.query(
    `SELECT * FROM videos WHERE room_id = $1 ORDER BY queue ASC`,
    [roomId]
  );
  return result.rows;
}

async function removeVideo(roomId, videoUrl) {
  const result = await pool.query(
    `DELETE FROM videos WHERE room_id = $1 AND video_url = $2 RETURNING *`,
    [roomId, videoUrl]
  );
  return result.rows[0];  // the deleted video row, or undefined if not found
}

async function setOrder(roomId, ids) {
  await pool.query(
    `UPDATE videos SET queue = array_position($2::int[], id)
     WHERE room_id = $1 AND id = ANY($2::int[])`,
    [roomId, ids]
  );
}

const isVideo = (row, videoId) => Boolean(videoId) && row.video_url.includes(videoId);

// The wanted order, with two limits: the playing video stays where it is, and nothing
// that is still to come can go above it. Videos added meanwhile keep their place at the end.
async function reorderVideos(roomId, ids, playingId) {
  const rows = await getVideos(roomId);
  const place = (row) => (ids.includes(row.id) ? ids.indexOf(row.id) : ids.length + rows.indexOf(row));
  const wanted = [...rows].sort((a, b) => place(a) - place(b));

  const at = rows.findIndex((row) => isVideo(row, playingId));
  if (at < 0) return setOrder(roomId, wanted.map((row) => row.id));

  const playing = rows[at];
  const played = rows.slice(0, at);
  const above = wanted.slice(0, wanted.indexOf(playing)).filter((row) => played.includes(row));
  const below = wanted.filter((row) => row !== playing && !above.includes(row));
  return setOrder(roomId, [...above, playing, ...below].map((row) => row.id));
}

async function placeAfter(roomId, videoId, otherId) {
  const rows = await getVideos(roomId);
  const row = rows.find((r) => isVideo(r, videoId));
  const other = rows.find((r) => isVideo(r, otherId));
  if (!row || !other || row === other) return;
  const rest = rows.filter((r) => r !== row);
  rest.splice(rest.indexOf(other) + 1, 0, row);
  await setOrder(roomId, rest.map((r) => r.id));
}

async function getFirstQueue(roomId) {
  const result = await pool.query(
   `SELECT * FROM videos WHERE room_id = $1 ORDER BY queue ASC LIMIT 1`,
    [roomId]
  );
  return result.rows[0];
}

async function getVideoInQueue(roomId, videoUrl) {
  const result = await pool.query(
    `SELECT * FROM videos WHERE room_id = $1 AND video_url = $2 LIMIT 1`,
    [roomId, videoUrl]
  );
  return result.rows[0]; 
}

async function getNextQueue(roomId, currentQueue) {
  const result = await pool.query(
    `SELECT * FROM videos WHERE room_id = $1 AND queue > $2 ORDER BY queue ASC LIMIT 1`,
    [roomId, currentQueue]
  );
  return result.rows[0]; // null if no next video
}

module.exports = {
  addNewVideo,
  getVideos,
  removeVideo,
  reorderVideos,
  placeAfter,
  getFirstQueue,
  getNextQueue,
  getVideoInQueue
}