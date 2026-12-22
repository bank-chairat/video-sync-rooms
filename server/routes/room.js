const express = require('express');
const { nanoid } = require('nanoid');
const roomModel = require('../models/roomModel');
const userModel = require('../models/userModel');
const roomUserModel = require('../models/roomUserModel');
const { getPeople } = require('../presence');

const cleanName = (value) => (typeof value === 'string' ? value.trim().slice(0, 40) : '');

module.exports = function (io) {
  const router = express.Router();

  // create a room; the person who creates it becomes the host
  router.post('/', async (req, res) => {
    const username = cleanName(req.body?.username);
    if (!username) return res.status(400).json({ error: 'Enter your name first' });

    try {
      const roomId = nanoid(8);
      const user = await userModel.createUser(nanoid(8), username);
      const room = await roomModel.createRoom(roomId, user.id);
      await roomUserModel.addUserToRoom(user.id, roomId, 'host');
      res.status(201).json({ room: { id: room.id }, user: { id: user.id, username: user.username } });
    } catch (error) {
      console.error('Error creating room:', error);
      res.status(500).json({ error: 'Could not create the room' });
    }
  });

  // look at a room before joining: changes nothing, so an invite page can call it freely
  router.get('/:roomId', async (req, res) => {
    const { roomId } = req.params;
    try {
      const room = await roomModel.getRoomById(roomId);
      if (!room) return res.status(404).json({ error: 'This room does not exist' });

      const host = room.host_id ? await userModel.getUserById(room.host_id) : null;
      const people = await getPeople(io, roomId);
      res.json({ room: { id: room.id }, host: host?.username || null, here: people.map((p) => p.username) });
    } catch (error) {
      console.error('Error reading room:', error);
      res.status(500).json({ error: 'Could not open the room' });
    }
  });

  // join a room as a new person
  router.post('/:roomId/join', async (req, res) => {
    const { roomId } = req.params;
    const username = cleanName(req.body?.username);
    if (!username) return res.status(400).json({ error: 'Enter your name first' });

    try {
      const room = await roomModel.getRoomById(roomId);
      if (!room) return res.status(404).json({ error: 'This room does not exist' });

      const user = await userModel.createUser(nanoid(8), username);
      await roomUserModel.addUserToRoom(user.id, roomId, 'viewer');
      res.status(201).json({ room: { id: room.id }, user: { id: user.id, username: user.username } });
    } catch (error) {
      console.error('Error joining room:', error);
      res.status(500).json({ error: 'Could not join the room' });
    }
  });

  return router;
};
