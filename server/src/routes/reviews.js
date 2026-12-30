const express = require('express');
const router = express.Router();

// Placeholder routes for reviews
router.get('/listing/:listingId', async (req, res) => {
  res.json([]);
});

router.get('/user/:userId', async (req, res) => {
  res.json([]);
});

module.exports = router;
