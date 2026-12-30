const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');

// GET /api/users/me - Get current user profile
router.get('/me', protect, async (req, res) => {
  try {
    res.json(req.user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/users/me - Update profile
router.put('/me', protect, async (req, res) => {
  try {
    const { fullName, bio, city, state, avatar } = req.body;
    
    req.user.fullName = fullName || req.user.fullName;
    req.user.bio = bio || req.user.bio;
    req.user.city = city || req.user.city;
    req.user.state = state || req.user.state;
    req.user.avatar = avatar || req.user.avatar;
    
    await req.user.save();
    
    res.json(req.user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
