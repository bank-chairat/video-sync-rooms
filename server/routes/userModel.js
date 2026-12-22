const express = require('express');
const router = express.Router();
const userModel = require('../models/userModel');

router.post('/', async (req, res) => {
  const { user_id, username } = req.body;

  if (!user_id) {
    return res.status(400).json({ error: 'user_id is required' });
  }

  try {
    const user = await userModel.createUser(user_id, username || 'Anonymous');
    res.status(201).json(user);
  } catch (error) {
    console.error('User creation failed:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

module.exports = router;
