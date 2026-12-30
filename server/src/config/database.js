const mongoose = require('mongoose');
require('dotenv').config();

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    
    // Create indexes on startup
    await Promise.all([
      mongoose.model('User').createIndexes(),
      mongoose.model('Listing').createIndexes(),
      mongoose.model('Booking').createIndexes(),
      mongoose.model('Review').createIndexes(),
      mongoose.model('Dispute').createIndexes(),
      mongoose.model('Payment').createIndexes(),
      mongoose.model('Notification').createIndexes(),
      mongoose.model('Message').createIndexes(),
    ]);
    
    console.log('Database indexes created successfully');
  } catch (error) {
    console.error(`Error connecting to database: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
