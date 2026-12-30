const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import all models
require('./src/models/User');
require('./src/models/Listing');
require('./src/models/Booking');
require('./src/models/Review');
require('./src/models/Dispute');
require('./src/models/Payment');
require('./src/models/Notification');
require('./src/models/Message');

const User = mongoose.model('User');
const Listing = mongoose.model('Listing');
const Booking = mongoose.model('Booking');
const Review = mongoose.model('Review');

const connectDB = require('./src/config/database');

const seedDatabase = async () => {
  try {
    // Connect to database
    await connectDB();
    
    // Clear existing data
    console.log('Clearing existing data...');
    await User.deleteMany({});
    await Listing.deleteMany({});
    await Booking.deleteMany({});
    await Review.deleteMany({});
    
    console.log('Creating demo users...');
    
    // Create demo users (password will be hashed by pre-save hook)
    const users = await User.create([
      {
        username: 'demo_lender',
        email: 'lender@demo.com',
        phone: '+911234567890',
        passwordHash: 'demo123', // Will be hashed by pre-save hook
        fullName: 'John Lender',
        city: 'Mumbai',
        state: 'Maharashtra',
        role: 'both',
        emailVerified: true,
        phoneVerified: true,
        idVerified: true,
        avatar: 'https://ui-avatars.com/api/?name=John+Lender&size=200',
        trustScore: 8.5,
        badges: ['verified_identity', 'top_lender']
      },
      {
        username: 'demo_renter',
        email: 'renter@demo.com',
        phone: '+911234567891',
        passwordHash: 'demo123', // Will be hashed by pre-save hook
        fullName: 'Jane Renter',
        city: 'Delhi',
        state: 'Delhi',
        role: 'both',
        emailVerified: true,
        phoneVerified: true,
        idVerified: true,
        avatar: 'https://ui-avatars.com/api/?name=Jane+Renter&size=200',
        trustScore: 7.8,
        badges: ['verified_identity', 'trusted_renter']
      },
      {
        username: 'demo_user3',
        email: 'user3@demo.com',
        phone: '+911234567892',
        passwordHash: 'demo123', // Will be hashed by pre-save hook
        fullName: 'Mike Wilson',
        city: 'Bangalore',
        state: 'Karnataka',
        role: 'both',
        emailVerified: true,
        phoneVerified: true,
        idVerified: false,
        avatar: 'https://ui-avatars.com/api/?name=Mike+Wilson&size=200',
        trustScore: 6.5,
        badges: ['new_member']
      }
    ]);
    
    console.log('Creating demo listings...');
    
    // Create demo listings
    const listings = await Listing.create([
      {
        title: 'Professional DSLR Camera',
        description: 'Canon EOS 5D Mark IV with 24-70mm lens. Perfect for photography enthusiasts and professionals. Includes battery, charger, and carrying case.',
        category: 'electronics',
        subcategory: 'Cameras',
        condition: 'like_new',
        pricePerDay: 1500,
        securityDeposit: 5000,
        ownerId: users[0]._id,
        location: {
          type: 'Point',
          coordinates: [72.8777, 19.0760],
          address: 'Mumbai, Maharashtra',
          city: 'Mumbai',
          state: 'Maharashtra'
        },
        images: [
          {
            url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=800',
            isPrimary: true,
            uploadedAt: new Date()
          }
        ],
        availableFrom: new Date(),
        availableTo: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        status: 'active'
      },
      {
        title: 'Mountain Bike - Trek Marlin 7',
        description: 'High-quality mountain bike, perfect for trails and off-road adventures. Well-maintained with recent service. Helmet included.',
        category: 'sports',
        subcategory: 'Bicycles',
        condition: 'good',
        pricePerDay: 500,
        securityDeposit: 3000,
        ownerId: users[0]._id,
        location: {
          type: 'Point',
          coordinates: [72.8777, 19.0760],
          address: 'Mumbai, Maharashtra',
          city: 'Mumbai',
          state: 'Maharashtra'
        },
        images: [
          {
            url: 'https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?w=800',
            isPrimary: true,
            uploadedAt: new Date()
          }
        ],
        availableFrom: new Date(),
        availableTo: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        status: 'active'
      },
      {
        title: 'MacBook Pro 16" M2',
        description: 'Latest MacBook Pro with M2 Pro chip, 16GB RAM, 512GB SSD. Perfect for developers and creative professionals.',
        category: 'electronics',
        subcategory: 'Laptops',
        condition: 'like_new',
        pricePerDay: 2000,
        securityDeposit: 10000,
        ownerId: users[1]._id,
        location: {
          type: 'Point',
          coordinates: [77.1025, 28.7041],
          address: 'Delhi, NCR',
          city: 'Delhi',
          state: 'Delhi'
        },
        images: [
          {
            url: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800',
            isPrimary: true,
            uploadedAt: new Date()
          }
        ],
        availableFrom: new Date(),
        availableTo: new Date(Date.now() + 120 * 24 * 60 * 60 * 1000),
        status: 'active'
      }
    ]);
    
    console.log('\n✅ Demo data created successfully!');
    console.log('\n📧 Demo Accounts:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('Lender Account:');
    console.log('  Email: lender@demo.com');
    console.log('  Password: demo123');
    console.log('');
    console.log('Renter Account:');
    console.log('  Email: renter@demo.com');
    console.log('  Password: demo123');
    console.log('');
    console.log('Third User:');
    console.log('  Email: user3@demo.com');
    console.log('  Password: demo123');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    
    console.log(`📊 Summary:`);
    console.log(`  - Users: ${users.length}`);
    console.log(`  - Listings: ${listings.length}`);
    console.log('');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
};

seedDatabase();
