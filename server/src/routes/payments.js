const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
require('dotenv').config();

// POST /api/payments/webhook/razorpay
router.post('/webhook/razorpay', express.raw({ type: 'application/json' }), async (req, res) => {
  const webhookSecret = process.env.RAZORPAY_KEY_SECRET;
  const signature = req.headers['x-razorpay-signature'];
  
  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(JSON.stringify(req.body))
    .digest('hex');
  
  if (signature !== expectedSignature) {
    return res.status(400).json({ message: 'Invalid signature' });
  }
  
  const event = req.body;
  
  if (event.event === 'payment.captured') {
    const payment = event.payload.payment.entity;
    const booking = await Booking.findOne({ paymentOrderId: payment.order_id });
    
    if (booking) {
      booking.bookingStatus = 'confirmed';
      booking.paymentCapturedAt = new Date();
      await booking.save();
      
      // Record payment
      await Payment.create({
        bookingId: booking._id,
        userId: booking.renterId,
        type: 'booking_charge',
        amount: payment.amount,
        gateway: 'razorpay',
        gatewayTxnId: payment.id,
        gatewayStatus: payment.status,
        status: 'succeeded',
        initiatedBy: 'system'
      });
    }
  }
  
  res.json({ received: true });
});

module.exports = router;
