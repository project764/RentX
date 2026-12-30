const express = require('express');
const router = express.Router();
const Listing = require('../models/Listing');
const Booking = require('../models/Booking');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { uploadToLocal } = require('../config/aws');
const multer = require('multer');

const upload = multer({ storage: multer.memoryStorage() });

// GET /api/listings - Search with geolocation
router.get('/', async (req, res) => {
  try {
    const { lat, lng, radius = 10, category, minPrice, maxPrice, startDate, endDate, q } = req.query;
    
    let query = { status: 'active' };
    
    // Text search
    if (q) {
      query.$text = { $search: q };
    }
    
    // Geospatial query
    if (lat && lng) {
      query.location = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)]
          },
          $maxDistance: parseInt(radius) * 1000 // Convert km to meters
        }
      };
    }
    
    // Category filter
    if (category) {
      query.category = category;
    }
    
    // Price range filter
    if (minPrice || maxPrice) {
      query.pricePerDay = {};
      if (minPrice) query.pricePerDay.$gte = parseFloat(minPrice);
      if (maxPrice) query.pricePerDay.$lte = parseFloat(maxPrice);
    }
    
    // Date availability check
    if (startDate && endDate) {
      const conflictingBookings = await Booking.find({
        bookingStatus: { $in: ['confirmed', 'active'] },
        $or: [
          { 
            startDate: { $lte: new Date(endDate) }, 
            endDate: { $gte: new Date(startDate) } 
          }
        ]
      }).distinct('listingId');
      
      if (conflictingBookings.length > 0) {
        query._id = { $nin: conflictingBookings };
      }
    }
    
    const listings = await Listing.find(query)
      .populate('ownerId', 'username fullName trustScore avatar')
      .sort(q ? { score: { $meta: 'textScore' } } : { createdAt: -1 })
      .select(q ? { score: { $meta: 'textScore' } } : {})
      .limit(50);
    
    res.json(listings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /api/listings - Create listing
router.post('/', protect, upload.array('images', 10), async (req, res) => {
  try {
    const { title, description, category, condition, pricePerDay, securityDeposit, location } = req.body;
    
    // Upload images to local storage
    const images = await Promise.all(
      req.files.map(async (file, index) => {
        const result = await uploadToLocal(file, 'local', `listings/${Date.now()}-${file.originalname}`);
        return {
          url: result.Location,
          isPrimary: index === 0,
          uploadedAt: new Date()
        };
      })
    );
    
    const locationData = typeof location === 'string' ? JSON.parse(location) : location;
    
    const listing = new Listing({
      ownerId: req.user._id,
      title,
      description,
      category,
      condition,
      pricePerDay: parseFloat(pricePerDay),
      securityDeposit: parseFloat(securityDeposit),
      location: {
        type: 'Point',
        coordinates: [parseFloat(locationData.lng), parseFloat(locationData.lat)],
        address: locationData.address,
        city: locationData.city,
        state: locationData.state
      },
      images
    });
    
    await listing.save();
    
    // Update user's total listings
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { totalListings: 1 }
    });
    
    res.status(201).json(listing);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/listings/my-listings - Get current user's listings
router.get('/my-listings', protect, async (req, res) => {
  try {
    const listings = await Listing.find({ ownerId: req.user._id })
      .sort({ createdAt: -1 });
    
    res.json(listings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE /api/listings/:id - Delete listing (owner only)
router.delete('/:id', protect, async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }
    
    // Check if user is the owner
    if (listing.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this listing' });
    }
    
    await Listing.findByIdAndDelete(req.params.id);
    
    // Update user's total listings
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { totalListings: -1 }
    });
    
    res.json({ message: 'Listing deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/listings/:id
router.get('/:id', async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id)
      .populate('ownerId', 'username fullName trustScore avatar badges');
    
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }
    
    // Increment view count
    listing.viewCount += 1;
    await listing.save();
    
    res.json(listing);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
