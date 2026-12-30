const { CronJob } = require('cron');
const Booking = require('../models/Booking');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { sendEmail, emailTemplates } = require('../config/email');

// Check every 6 hours for return reminders
const returnReminderJob = new CronJob('0 */6 * * *', async () => {
  console.log('Running return reminder check...');
  const now = new Date();
  
  try {
    // 1. Send reminder 24 hours before return deadline
    const upcomingReturns = await Booking.find({
      returnDeadline: { 
        $gte: now,
        $lte: new Date(now.getTime() + 24 * 60 * 60 * 1000) // Next 24 hours
      },
      returnStatus: 'pending',
      bookingStatus: 'active',
      returnReminderSent: { $ne: true }
    }).populate('renterId').populate('listingId');
    
    for (const booking of upcomingReturns) {
      try {
        const renter = booking.renterId;
        
        // Send email
        const emailData = {
          renterName: renter.fullName || renter.username,
          listingTitle: booking.listingId?.title || 'Item',
          returnDeadline: booking.returnDeadline,
          securityDeposit: booking.securityDeposit
        };
        
        const template = emailTemplates.returnReminder(emailData);
        await sendEmail(renter.email, template.subject, template.html);
        
        // Create in-app notification
        await Notification.create({
          userId: renter._id,
          type: 'return_reminder',
          title: 'Return Reminder',
          body: `Your rental period for ${booking.listingId?.title} ends in 24 hours. Return on time to avoid deposit deductions!`,
          refType: 'booking',
          refId: booking._id,
          channels: ['in_app', 'email'],
          sentChannels: [{ channel: 'email', sentAt: new Date(), status: 'sent' }]
        });
        
        // Mark reminder as sent
        booking.returnReminderSent = true;
        await booking.save();
        
        console.log(`Return reminder sent for booking ${booking._id}`);
      } catch (error) {
        console.error(`Error sending reminder for booking ${booking._id}:`, error);
      }
    }
    
    // 2. Send overdue warnings for bookings past return deadline
    const overdueBookings = await Booking.find({
      returnDeadline: { $lt: now },
      returnStatus: 'pending',
      bookingStatus: 'active'
    }).populate('renterId').populate('listingId');
    
    for (const booking of overdueBookings) {
      try {
        const daysOverdue = Math.floor((now - booking.returnDeadline) / (1000 * 60 * 60 * 24));
        
        // Only send if it's been 1, 2, 3 days overdue (not on the 4th day - deposit already forfeited)
        if (daysOverdue >= 1 && daysOverdue < 4) {
          const renter = booking.renterId;
          
          // Calculate late fee (5% per day)
          const lateFeeAccrued = booking.securityDeposit * (daysOverdue * 0.05);
          
          // Send overdue warning email
          const emailData = {
            renterName: renter.fullName || renter.username,
            listingTitle: booking.listingId?.title || 'Item',
            returnDeadline: booking.returnDeadline,
            daysOverdue,
            securityDeposit: booking.securityDeposit,
            lateFeeAccrued: Math.round(lateFeeAccrued)
          };
          
          const template = emailTemplates.overdueWarning(emailData);
          await sendEmail(renter.email, template.subject, template.html);
          
          // Create in-app notification
          await Notification.create({
            userId: renter._id,
            type: 'return_overdue',
            title: 'URGENT: Return Overdue',
            body: `You're ${daysOverdue} day(s) late returning ${booking.listingId?.title}. ${Math.round((4 - daysOverdue) * 25)}% of your deposit will be forfeited if not returned within ${4 - daysOverdue} days!`,
            refType: 'booking',
            refId: booking._id,
            channels: ['in_app', 'email'],
            sentChannels: [{ channel: 'email', sentAt: new Date(), status: 'sent' }]
          });
          
          console.log(`Overdue warning sent for booking ${booking._id} (${daysOverdue} days overdue)`);
        }
        
        // 3. Forfeit deposit if 4 days overdue
        if (daysOverdue >= 4 && booking.depositStatus !== 'forfeited') {
          booking.depositStatus = 'forfeited';
          booking.depositForfeitedAt = new Date();
          booking.adminNotes = `Deposit forfeited: Item not returned within 4 days of return deadline. Full amount (₹${booking.securityDeposit}) transferred to lender.`;
          await booking.save();
          
          const renter = booking.renterId;
          
          // Notify renter about forfeiture
          await Notification.create({
            userId: renter._id,
            type: 'deposit_forfeited',
            title: 'Deposit Forfeited',
            body: `Your security deposit of ₹${booking.securityDeposit} has been forfeited and transferred to the lender due to non-return of ${booking.listingId?.title}.`,
            refType: 'booking',
            refId: booking._id,
            channels: ['in_app', 'email']
          });
          
          console.log(`Deposit forfeited for booking ${booking._id} after ${daysOverdue} days overdue`);
        }
      } catch (error) {
        console.error(`Error processing overdue booking ${booking._id}:`, error);
      }
    }
    
  } catch (error) {
    console.error('Error in return reminder job:', error);
  }
});

returnReminderJob.start();
console.log('Return reminder worker started');
module.exports = returnReminderJob;
