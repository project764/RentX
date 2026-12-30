const nodemailer = require('nodemailer');
require('dotenv').config();

// Create transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER || 'your-email@gmail.com',
    pass: process.env.SMTP_PASS || 'your-app-password'
  }
});

// Email templates
const emailTemplates = {
  returnReminder: (booking) => ({
    subject: '⏰ Return Reminder: Your rental period is ending soon',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0;">⏰ Return Reminder</h1>
        </div>
        
        <div style="padding: 30px; background: #f9fafb;">
          <p style="font-size: 16px; color: #333;">Hi <strong>${booking.renterName}</strong>,</p>
          
          <p style="font-size: 16px; color: #333;">This is a friendly reminder that your rental period for <strong>${booking.listingTitle}</strong> is ending soon.</p>
          
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea;">
            <h3 style="margin-top: 0; color: #333;">Booking Details:</h3>
            <p style="margin: 5px 0;"><strong>Return Date:</strong> ${new Date(booking.returnDeadline).toLocaleDateString()}</p>
            <p style="margin: 5px 0;"><strong>Return Time:</strong> ${new Date(booking.returnDeadline).toLocaleTimeString()}</p>
            <p style="margin: 5px 0;"><strong>Item:</strong> ${booking.listingTitle}</p>
          </div>
          
          <div style="background: #fff3cd; padding: 20px; border-radius: 8px; border-left: 4px solid #ffc107; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #856404;">⚠️ Important - Late Return Policy:</h3>
            <ul style="color: #856404; line-height: 1.8;">
              <li><strong>5% deduction per day:</strong> For each day you return the item late, 5% will be deducted from your security deposit</li>
              <li><strong>Full forfeiture:</strong> If you don't return the item within 4 days of the return date, your entire security deposit (₹${booking.securityDeposit}) will be given to the lender</li>
              <li><strong>Current deposit:</strong> ₹${booking.securityDeposit}</li>
            </ul>
          </div>
          
          <div style="background: #d4edda; padding: 20px; border-radius: 8px; border-left: 4px solid #28a745; margin: 20px 0;">
            <p style="margin: 0; color: #155724;"><strong>✅ Tip:</strong> Return the item on time to get your full security deposit refund!</p>
          </div>
          
          <p style="font-size: 16px; color: #333; margin-top: 30px;">If you have any questions, please contact the lender or our support team.</p>
          
          <p style="color: #666; margin-top: 30px;">Best regards,<br><strong>RentX Team</strong></p>
        </div>
        
        <div style="background: #333; color: #999; padding: 20px; text-align: center; font-size: 12px;">
          <p>This is an automated message from RentX. Please do not reply to this email.</p>
        </div>
      </div>
    `
  }),
  
  overdueWarning: (booking) => ({
    subject: '🚨 URGENT: Item return overdue - Deposit at risk!',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #ff416c 0%, #ff4b2b 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0;">🚨 URGENT - Return Overdue</h1>
        </div>
        
        <div style="padding: 30px; background: #f9fafb;">
          <p style="font-size: 16px; color: #333;">Hi <strong>${booking.renterName}</strong>,</p>
          
          <div style="background: #f8d7da; padding: 20px; border-radius: 8px; border-left: 4px solid #dc3545; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #721c24;">⚠️ ACTION REQUIRED IMMEDIATELY</h3>
            <p style="color: #721c24;">Your return deadline for <strong>${booking.listingTitle}</strong> has passed!</p>
          </div>
          
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc3545;">
            <h3 style="margin-top: 0; color: #333;">Booking Details:</h3>
            <p style="margin: 5px 0;"><strong>Return Deadline:</strong> ${new Date(booking.returnDeadline).toLocaleDateString()}</p>
            <p style="margin: 5px 0;"><strong>Days Overdue:</strong> ${booking.daysOverdue} day(s)</p>
            <p style="margin: 5px 0;"><strong>Item:</strong> ${booking.listingTitle}</p>
          </div>
          
          <div style="background: #fff3cd; padding: 20px; border-radius: 8px; border-left: 4px solid #ffc107; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #856404;">💰 Financial Impact:</h3>
            <ul style="color: #856404; line-height: 1.8;">
              <li><strong>Current deduction:</strong> ₹${booking.lateFeeAccrued} (${booking.daysOverdue * 5}% of deposit)</li>
              <li><strong>Remaining deposit:</strong> ₹${booking.securityDeposit - booking.lateFeeAccrued}</li>
              <li><strong>Daily deduction:</strong> 5% per day (₹${booking.securityDeposit * 0.05}/day)</li>
            </ul>
          </div>
          
          <div style="background: #f8d7da; padding: 20px; border-radius: 8px; border-left: 4px solid #dc3545; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #721c24;">🚨 CRITICAL WARNING:</h3>
            <p style="color: #721c24; font-weight: bold;">If you don't return the item within ${4 - booking.daysOverdue} days, your ENTIRE security deposit of ₹${booking.securityDeposit} will be forfeited and given to the lender!</p>
          </div>
          
          <p style="font-size: 16px; color: #333; margin-top: 30px;"><strong>Please return the item immediately to avoid further deductions!</strong></p>
          
          <p style="color: #666; margin-top: 30px;">Best regards,<br><strong>RentX Team</strong></p>
        </div>
        
        <div style="background: #333; color: #999; padding: 20px; text-align: center; font-size: 12px;">
          <p>This is an automated message from RentX. Please do not reply to this email.</p>
        </div>
      </div>
    `
  }),
  
  bookingWarning: (booking) => ({
    subject: '⚠️ Important: Please read our late return policy',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
          <h1 style="color: white; margin: 0;">Booking Confirmed</h1>
        </div>
        
        <div style="padding: 30px; background: #f9fafb;">
          <p style="font-size: 16px; color: #333;">Hi <strong>${booking.renterName}</strong>,</p>
          
          <p style="font-size: 16px; color: #333;">Your booking for <strong>${booking.listingTitle}</strong> has been confirmed!</p>
          
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea;">
            <h3 style="margin-top: 0; color: #333;">Booking Details:</h3>
            <p style="margin: 5px 0;"><strong>Start Date:</strong> ${new Date(booking.startDate).toLocaleDateString()}</p>
            <p style="margin: 5px 0;"><strong>End Date:</strong> ${new Date(booking.endDate).toLocaleDateString()}</p>
            <p style="margin: 5px 0;"><strong>Return Deadline:</strong> ${new Date(booking.returnDeadline).toLocaleDateString()}</p>
            <p style="margin: 5px 0;"><strong>Security Deposit:</strong> ₹${booking.securityDeposit}</p>
          </div>
          
          <div style="background: #fff3cd; padding: 20px; border-radius: 8px; border-left: 4px solid #ffc107; margin: 20px 0;">
            <h3 style="margin-top: 0; color: #856404;">⚠️ Late Return Policy - Please Read Carefully:</h3>
            <ul style="color: #856404; line-height: 1.8;">
              <li><strong>5% deduction per day:</strong> For each day you return the item late, 5% of your security deposit will be deducted</li>
              <li><strong>Full forfeiture:</strong> If you don't return the item within 4 days of the return date, your entire security deposit will be given to the lender</li>
              <li><strong>Example:</strong> On a ₹${booking.securityDeposit} deposit, late return costs ₹${booking.securityDeposit * 0.05}/day</li>
            </ul>
          </div>
          
          <div style="background: #d4edda; padding: 20px; border-radius: 8px; border-left: 4px solid #28a745; margin: 20px 0;">
            <p style="margin: 0; color: #155724;"><strong>✅ Tip:</strong> Mark your calendar and return the item on time to get your full deposit back!</p>
          </div>
          
          <p style="color: #666; margin-top: 30px;">Best regards,<br><strong>RentX Team</strong></p>
        </div>
        
        <div style="background: #333; color: #999; padding: 20px; text-align: center; font-size: 12px;">
          <p>This is an automated message from RentX. Please do not reply to this email.</p>
        </div>
      </div>
    `
  })
};

// Send email function
const sendEmail = async (to, subject, html) => {
  try {
    const mailOptions = {
      from: process.env.SMTP_FROM || '"RentX" <noreply@rentx.com>',
      to,
      subject,
      html
    };

    const result = await transporter.sendMail(mailOptions);
    console.log(`Email sent to ${to}: ${result.messageId}`);
    return result;
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
};

module.exports = {
  sendEmail,
  emailTemplates
};
