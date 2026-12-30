const { Worker } = require('bullmq');
const { redisConnection } = require('../config/redis');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');

const depositWorker = new Worker('deposit-processing', async (job) => {
  const { bookingId, action } = job.data;
  
  const booking = await Booking.findById(bookingId);
  if (!booking) return;
  
  switch (action) {
    case 'release':
      // Refund deposit to renter
      booking.depositStatus = 'released';
      booking.depositRefundedAt = new Date();
      await booking.save();
      
      await Payment.create({
        bookingId: booking._id,
        userId: booking.renterId,
        type: 'deposit_refund',
        amount: booking.securityDeposit * 100,
        gateway: booking.paymentMethod,
        status: 'processing',
        initiatedBy: 'system'
      });
      break;
      
    case 'forfeit':
      // Transfer deposit to lender
      booking.depositStatus = 'forfeited';
      booking.depositForfeitedAt = new Date();
      await booking.save();
      
      await Payment.create({
        bookingId: booking._id,
        userId: booking.lenderId,
        type: 'deposit_forfeit',
        amount: booking.securityDeposit * 100,
        gateway: booking.paymentMethod,
        status: 'processing',
        initiatedBy: 'system'
      });
      break;
  }
}, { connection: redisConnection });

console.log('Deposit worker started');
module.exports = depositWorker;
