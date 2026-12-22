const express = require('express');
const router = express.Router();
const roomUserModel = require('../models/roomUserModel');

//use for host promotion
router.post('/assign-host', async (req, res) => {
  const { user_id, room_id } = req.body;

  if (!user_id || !room_id) {
    return res.status(400).json({ error: 'user_id and room_id are required' });
  }

  try {
    await roomUserModel.assignHost(user_id, room_id);
    res.json({ success: true, message: 'Host assigned' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to assign host' });
  }
});

//get users in room
router.get('/rooms/:roomId/users', async (req, res) => {
  const { roomId } = req.params;

  if (!roomId) {
    return res.status(400).json({ error: 'roomId is required' });
  }

  try {
    const users = await roomUserModel.getUsersInRoom(roomId);
    res.json({ success: true, users });
  } catch (err) {
    console.error('Error fetching users in room:', err);
    res.status(500).json({ error: 'Failed to fetch users in room' });
  }
});


module.exports = router;