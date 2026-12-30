const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Listing = require('../models/Listing');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');
const { redisConnection } = require('../config/redis');
const { sendEmail, emailTemplates } = require('../config/email');
const Razorpay = require('razorpay');
require('dotenv').config();

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

// POST /api/bookings - Create booking with atomic slot lock
router.post('/', protect, async (req, res) => {
  const { listingId, startDate, endDate } = req.body;
  
  // Try to acquire Redis lock (skip if Redis unavailable)
  let lockAcquired = true;
  try {
    const lockKey = `booking_lock:${listingId}:${startDate}:${endDate}`;
    lockAcquired = await redisConnection.set(lockKey, req.user._id, 'EX', 600, 'NX');
    
    if (!lockAcquired) {
      return res.status(409).json({ message: 'These dates are being booked by another user' });
    }
  } catch (error) {
    console.warn('Redis not available, skipping lock');
  }
  
  try {
    const listing = await Listing.findById(listingId);
    if (!listing || listing.status !== 'active') {
      return res.status(404).json({ message: 'Listing not available' });
    }
    
    // Check for date conflicts
    const totalDays = Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24));
    const conflictingBooking = await Booking.findOne({
      listingId,
      bookingStatus: { $in: ['confirmed', 'active'] },
      $or: [
        { startDate: { $lte: new Date(endDate) }, endDate: { $gte: new Date(startDate) } }
      ]
    });
    
    if (conflictingBooking) {
      return res.status(409).json({ message: 'Selected dates are not available' });
    }
    
    // Calculate pricing
    const rentalFee = listing.pricePerDay * totalDays;
    const platformFee = Math.round(rentalFee * 0.10); // 10% commission
    const totalAmount = rentalFee + listing.securityDeposit + platformFee;
    
    // Create Razorpay order
    const order = await razorpay.orders.create({
      amount: totalAmount * 100, // Convert to paise
      currency: 'INR',
      receipt: `booking_${Date.now()}`,
      notes: {
        listingId,
        renterId: req.user._id,
        lenderId: listing.ownerId.toString()
      }
    });
    
    // Create booking record
    const booking = new Booking({
      renterId: req.user._id,
      lenderId: listing.ownerId,
      listingId,
      startDate,
      endDate,
      totalDays,
      pricePerDay: listing.pricePerDay,
      rentalFee,
      platformFee,
      securityDeposit: listing.securityDeposit,
      totalAmountPaid: totalAmount,
      lateFeePerHour: listing.lateFeePerHour,
      returnDeadline: new Date(new Date(endDate).getTime() + 2 * 60 * 60 * 1000), // +2h grace
      bookingStatus: 'pending_payment',
      paymentOrderId: order.id,
      paymentMethod: 'razorpay'
    });
    
    await booking.save();
    
    // Send booking warning email to renter
    try {
      const renter = await User.findById(req.user._id);
      const emailData = {
        renterName: renter.fullName || renter.username,
        listingTitle: listing.title,
        startDate: booking.startDate,
        endDate: booking.endDate,
        returnDeadline: booking.returnDeadline,
        securityDeposit: booking.securityDeposit
      };
      
      const template = emailTemplates.bookingWarning(emailData);
      await sendEmail(renter.email, template.subject, template.html);
      
      // Create in-app notification
      await Notification.create({
        userId: renter._id,
        type: 'booking_confirmed',
        title: 'Booking Confirmed - Please Read Late Return Policy',
        body: `Your booking for ${listing.title} is confirmed. Important: Late returns incur 5% deposit deduction per day. Full forfeiture after 4 days.`,
        refType: 'booking',
        refId: booking._id,
        channels: ['in_app', 'email'],
        sentChannels: [{ channel: 'email', sentAt: new Date(), status: 'sent' }]
      });
    } catch (emailError) {
      console.error('Error sending booking warning email:', emailError);
    }
    
    res.status(201).json({
      booking,
      orderId: order.id,
      amount: totalAmount * 100,
      currency: 'INR'
    });
  } finally {
    // Release lock (if Redis is available)
    try {
      const lockKey = `booking_lock:${listingId}:${startDate}:${endDate}`;
      await redisConnection.del(lockKey);
    } catch (error) {
      // Ignore if Redis unavailable
    }
  }
});

// POST /api/bookings/:id/approve - Lender approves booking
router.post('/:id/approve', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    
    if (booking.lenderId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    if (booking.bookingStatus !== 'pending_approval') {
      return res.status(400).json({ message: 'Booking cannot be approved' });
    }
    
    booking.bookingStatus = 'confirmed';
    await booking.save();
    
    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/bookings/my-bookings - Get current user's bookings as renter
router.get('/my-bookings', protect, async (req, res) => {
  try {
    const bookings = await Booking.find({ renterId: req.user._id })
      .populate('listingId', 'title images pricePerDay')
      .populate('lenderId', 'username fullName email phone')
      .sort({ createdAt: -1 });
    
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/bookings/lender/bookings - Get bookings for lender's listings
router.get('/lender/bookings', protect, async (req, res) => {
  try {
    const bookings = await Booking.find({ lenderId: req.user._id })
      .populate('listingId', 'title images pricePerDay')
      .populate('renterId', 'username fullName email phone')
      .sort({ createdAt: -1 });
    
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/bookings/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('renterId', 'username fullName email phone')
      .populate('lenderId', 'username fullName email phone')
      .populate('listingId');
    
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    
    // Check authorization
    if (booking.renterId._id.toString() !== req.user._id.toString() && 
        booking.lenderId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PATCH /api/bookings/:id/negotiate-price - Lender can update price
router.patch('/:id/negotiate-price', protect, async (req, res) => {
  try {
    console.log('Request received for price negotiation:', {
      bookingId: req.params.id,
      userId: req.user._id,
      userStatus: req.user.status,
      body: req.body
    });
    
    const { newPricePerDay, message } = req.body;
    
    const booking = await Booking.findById(req.params.id);
    
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    
    // Debug logging
    console.log('Price negotiation attempt:', {
      bookingId: req.params.id,
      currentUser: req.user._id.toString(),
      bookingLender: booking.lenderId.toString(),
      bookingRenter: booking.renterId.toString(),
      lenderType: typeof booking.lenderId,
      currentUserType: typeof req.user._id,
      isMatch: booking.lenderId.toString() === req.user._id.toString()
    });
    
    // Only lender can negotiate price
    if (booking.lenderId.toString() !== req.user._id.toString()) {
      console.log('403 Forbidden - Lender ID mismatch');
      return res.status(403).json({ message: 'Only the lender can update the price' });
    }
    
    console.log('Authorization passed - updating price');
    
    // Store original price if not already stored
    if (!booking.originalPricePerDay) {
      booking.originalPricePerDay = booking.pricePerDay;
    }
    
    booking.negotiatedPrice = newPricePerDay;
    booking.pricePerDay = newPricePerDay;
    booking.lenderMessage = message || '';
    booking.totalDays = Math.ceil((new Date(booking.endDate) - new Date(booking.startDate)) / (1000 * 60 * 60 * 24));
    booking.rentalFee = booking.pricePerDay * booking.totalDays;
    booking.totalAmountPaid = booking.rentalFee + booking.platformFee + booking.securityDeposit;
    
    console.log('Saving booking with updated price:', {
      bookingId: booking._id,
      newPricePerDay: booking.pricePerDay,
      totalDays: booking.totalDays,
      rentalFee: booking.rentalFee,
      totalAmountPaid: booking.totalAmountPaid
    });
    
    await booking.save();
    
    console.log('Booking saved successfully');
    
    // Notify renter about price change
    try {
      await Notification.create({
        userId: booking.renterId,
        type: 'price_negotiation',
        title: 'Price Updated',
        message: `The lender has updated the price to ₹${newPricePerDay}/day${message ? ': ' + message : ''}`,
        relatedBooking: booking._id
      });
      console.log('Notification created successfully');
    } catch (notificationError) {
      console.error('Error creating notification:', notificationError);
      // Don't fail the request if notification fails
    }
    
    res.json(booking);
  } catch (error) {
    console.error('Error in negotiate-price endpoint:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
