const express = require('express');
const router = express.Router();
const messageModel = require('../models/messageModel');

router.get('/:roomId', async (req, res) => {
  const { roomId } = req.params;
  try {
    const messages = await messageModel.getMessagesByRoom(roomId);
    res.json(messages);
    console.log('Messages recieved:', messages)
  } catch (err) {
    console.error("Error fetching messages:", err);
    res.status(500).json({ error: "Failed to fetch messages" });
  }
});

module.exports = router; 