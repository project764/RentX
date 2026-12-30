const { CronJob } = require('cron');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');

// Run every hour to check for overdue returns
const lateFeeJob = new CronJob('0 * * * *', async () => {
  console.log('Running late fee check...');
  const now = new Date();
  
  const overdueBookings = await Booking.find({
    returnDeadline: { $lt: now },
    returnStatus: 'pending',
    bookingStatus: 'active'
  });
  
  for (const booking of overdueBookings) {
    const hoursLate = Math.floor((now - booking.returnDeadline) / (1000 * 60 * 60));
    const lateFee = hoursLate * booking.lateFeePerHour;
    
    if (lateFee > booking.lateFeeAccrued) {
      booking.lateFeeAccrued = lateFee;
      await booking.save();
      
      // Add late fee charge record
      await Payment.create({
        bookingId: booking._id,
        userId: booking.renterId,
        type: 'late_fee_charge',
        amount: lateFee * 100,
        status: 'pending',
        initiatedBy: 'system'
      });
      
      console.log(`Late fee updated for booking ${booking._id}: ${lateFee}`);
    }
  }
});

lateFeeJob.start();
console.log('Late fee worker started');
module.exports = lateFeeJob;
