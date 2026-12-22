const { saveToDatabase } = require('./models/messageModel');
const roomUserModel = require('./models/roomUserModel');
const { getPeople } = require('./presence');
const videoModel = require('./models/videoModel');
const rooms = require('./roomState');

const LEAVE_DELAY = 4000; // a page refresh reconnects well within this, so it is not announced

function socketHandler(io) {
  const leaving = new Map(); // "room:user" -> timer

  const position = (r) => (r.playing ? r.time + (Date.now() - r.at) / 1000 : r.time);
  const update = (roomId, changes) => {
    rooms[roomId] = { videoId: null, time: 0, playing: false, ...rooms[roomId], ...changes, at: Date.now() };
  };

  const sendPeople = async (roomId) => {
    const people = await getPeople(io, roomId);
    io.to(roomId).emit('room-users', people);
    return people;
  };

  const personLeft = ({ roomId, userId, username }) => {
    if (!roomId || !userId) return;
    const key = `${roomId}:${userId}`;
    clearTimeout(leaving.get(key));
    leaving.set(key, setTimeout(async () => {
      leaving.delete(key);
      const people = await sendPeople(roomId);
      if (!people.some((p) => p.userId === userId)) io.to(roomId).emit('user-left', { userId, username });
      // nobody is watching: hold the video where it is
      if (people.length === 0 && rooms[roomId]) update(roomId, { time: position(rooms[roomId]), playing: false });
    }, LEAVE_DELAY));
  };

  io.on('connection', (socket) => {
    const leaveCurrent = () => {
      const { roomId, userId, username } = socket.data;
      if (!roomId) return;
      socket.leave(roomId);
      socket.data = {};
      personLeft({ roomId, userId, username });
    };

    socket.on('join-room', async ({ roomId, userId } = {}, reply = () => {}) => {
      if (!roomId || !userId) return reply({ ok: false });
      socket.wants = roomId;
      try {
        // the name comes from the database, so nobody can join under someone else's
        const person = await roomUserModel.getUserInRoom(userId, roomId);
        if (!person) return reply({ ok: false });
        if (socket.wants !== roomId) return; // left again while we were checking

        const before = await getPeople(io, roomId);
        const key = `${roomId}:${userId}`;
        const back = leaving.has(key) || before.some((p) => p.userId === userId);
        clearTimeout(leaving.get(key));
        leaving.delete(key);

        socket.data = { roomId, userId, username: person.username };
        socket.join(roomId);
        if (!back) socket.to(roomId).emit('user-joined', { userId, username: person.username });
        await sendPeople(roomId);
        reply({ ok: true });
      } catch (error) {
        console.error('Error joining room:', error);
        reply({ ok: false, retry: true });
      }
    });

    socket.on('leave-room', () => {
      socket.wants = null;
      leaveCurrent();
    });

    // the video to show and how far it is, for someone who just arrived
    socket.on('request-current-video', (roomId, reply = () => {}) => {
      const r = rooms[roomId];
      reply(r && r.videoId ? { videoId: r.videoId, time: position(r), playing: r.playing } : null);
    });

    // the first video of a room started by itself: remember it, nothing to broadcast
    socket.on('video-start', ({ roomId, videoId } = {}) => {
      if (roomId && videoId && !rooms[roomId]?.videoId) update(roomId, { videoId, time: 0, playing: true });
    });

    socket.on('video-change', async ({ roomId, videoId, after } = {}) => {
      if (!roomId || !videoId) return;
      // when a video ends, every viewer asks for the next one; only the first request counts
      if (after && rooms[roomId]?.videoId !== after) return;
      const before = rooms[roomId]?.videoId;
      update(roomId, { videoId, time: 0, playing: true });
      io.to(roomId).emit('video-change', { roomId, videoId });
      // picked out of turn: it goes right after the one that was playing, so nothing gets skipped
      if (!after && before && before !== videoId) {
        try {
          await videoModel.placeAfter(roomId, videoId, before);
          io.to(roomId).emit('queue-updated');
        } catch (error) {
          console.error('Error moving video:', error);
        }
      }
    });

    socket.on('video-event', ({ type, time, roomId } = {}) => {
      if (!roomId) return;
      update(roomId, { time, playing: type === 'play' });
      socket.to(roomId).emit('video-event', { type, time, roomId });
    });

    socket.on('video-time-update', ({ roomId, time } = {}) => {
      if (roomId && rooms[roomId]) update(roomId, { time });
    });

    socket.on('chat:send', async ({ text, time } = {}) => {
      const { roomId, userId, username } = socket.data;
      if (!roomId || typeof text !== 'string' || !text.trim()) return;
      try {
        await saveToDatabase(roomId, userId, text);
        io.to(roomId).emit('chat:receive', {
          roomId, text, userid: userId, user: username,
          time: time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
        });
      } catch (error) {
        console.error('Error saving message:', error);
      }
    });

    socket.on('disconnect', () => personLeft(socket.data));
  });
}

module.exports = socketHandler;
