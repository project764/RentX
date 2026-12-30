const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const Booking = require('../models/Booking');
const { protect } = require('../middleware/auth');

// GET /api/messages/conversations - Get all conversations for current user
router.get('/conversations', protect, async (req, res) => {
  try {
    const conversations = await Message.aggregate([
      { $match: { $or: [{ senderId: req.user._id }, { recipientId: req.user._id }] } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: {
            $cond: [
              { $eq: ['$senderId', req.user._id] },
              '$recipientId',
              '$senderId'
            ]
          },
          lastMessage: { $first: '$$ROOT' },
          unreadCount: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$isRead', false] }, { $eq: ['$recipientId', req.user._id] }] },
                1,
                0
              ]
            }
          }
        }
      },
      { $sort: { 'lastMessage.createdAt': -1 } }
    ]);

    // Populate user data
    const populatedConversations = await Message.populate(conversations, {
      path: '_id',
      select: 'username fullName avatar email'
    });

    res.json(populatedConversations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/messages/unread-count - Get total unread message count
router.get('/unread-count', protect, async (req, res) => {
  try {
    const count = await Message.countDocuments({
      recipientId: req.user._id,
      isRead: false
    });

    res.json({ count });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/messages/:userId - Get messages with specific user
router.get('/:userId', protect, async (req, res) => {
  try {
    const messages = await Message.find({
      $or: [
        { senderId: req.user._id, recipientId: req.params.userId },
        { senderId: req.params.userId, recipientId: req.user._id }
      ]
    })
    .sort({ createdAt: 1 })
    .populate('senderId', 'username fullName avatar')
    .populate('recipientId', 'username fullName avatar');

    // Mark messages as read
    await Message.updateMany(
      {
        senderId: req.params.userId,
        recipientId: req.user._id,
        isRead: false
      },
      {
        isRead: true,
        readAt: new Date()
      }
    );

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/messages - Send a message
router.post('/', protect, async (req, res) => {
  try {
    const { recipientId, content, bookingId } = req.body;

    const message = new Message({
      senderId: req.user._id,
      recipientId,
      content,
      bookingId: bookingId || null,
      messageType: 'text'
    });

    await message.save();

    // Populate sender info
    const populatedMessage = await Message.findById(message._id)
      .populate('senderId', 'username fullName avatar')
      .populate('recipientId', 'username fullName avatar');

    res.status(201).json(populatedMessage);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PATCH /api/messages/:id/read - Mark message as read
router.patch('/:id/read', protect, async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);

    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    if (message.recipientId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    message.isRead = true;
    message.readAt = new Date();
    await message.save();

    res.json(message);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
