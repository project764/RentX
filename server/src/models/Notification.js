const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { 
    type: String, 
    required: true,
    enum: [
      'booking_confirmed', 'booking_request', 'booking_cancelled',
      'rental_started', 'return_reminder', 'return_overdue',
      'deposit_released', 'deposit_forfeited', 'late_fee_charged',
      'dispute_raised', 'dispute_resolved', 'dispute_evidence_needed',
      'review_received', 'listing_approved', 'listing_rejected',
      'account_suspended', 'new_message', 'promo'
    ]
  },
  title: { type: String, required: true },
  body: { type: String, required: true },
  imageUrl: { type: String },
  refType: { type: String, enum: ['booking', 'listing', 'dispute', 'review', 'user'] },
  refId: { type: mongoose.Schema.Types.ObjectId },
  actionUrl: { type: String },
  channels: [{ type: String, enum: ['in_app', 'email', 'sms', 'push'] }],
  sentChannels: [{ channel: String, sentAt: Date, status: String }],
  isRead: { type: Boolean, default: false },
  readAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date }
}, { timestamps: false });

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 7776000 }); // 90 days TTL
notificationSchema.index({ type: 1, userId: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
