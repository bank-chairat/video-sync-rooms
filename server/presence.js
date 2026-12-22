// Who is in a room right now, read from the live sockets (room_users keeps everyone who ever joined).
async function getPeople(io, roomId) {
  const sockets = await io.in(roomId).fetchSockets();
  const people = new Map();
  for (const s of sockets) {
    if (s.data.userId) people.set(s.data.userId, { userId: s.data.userId, username: s.data.username });
  }
  return [...people.values()];
}

module.exports = { getPeople };
