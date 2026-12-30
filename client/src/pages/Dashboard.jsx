import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listingAPI, bookingAPI } from '../lib/api';

export default function Dashboard() {
  const [listings, setListings] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [newPrice, setNewPrice] = useState('');
  const [priceMessage, setPriceMessage] = useState('');
  const [updatingPrice, setUpdatingPrice] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [listingsRes, myBookingsRes, lenderBookingsRes] = await Promise.all([
        listingAPI.getMyListings(),
        bookingAPI.getMyBookings(),
        bookingAPI.getLenderBookings()
      ]);
      
      if (listingsRes.data) {
        setListings(listingsRes.data);
      }
      
      // Combine both renter and lender bookings
      const allBookings = [
        ...(myBookingsRes.data || []),
        ...(lenderBookingsRes.data || [])
      ];
      setBookings(allBookings);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePrice = async (booking) => {
    setSelectedBooking(booking);
    setNewPrice(booking.pricePerDay);
    setPriceMessage('');
    setShowPriceModal(true);
  };

  const submitPriceUpdate = async () => {
    if (!selectedBooking || !newPrice || updatingPrice) return;

    setUpdatingPrice(true);
    try {
      await bookingAPI.negotiatePrice(selectedBooking._id, {
        newPricePerDay: parseFloat(newPrice),
        message: priceMessage
      });

      alert('Price updated successfully!');
      setShowPriceModal(false);
      setSelectedBooking(null);
      setNewPrice('');
      setPriceMessage('');
      fetchData(); // Refresh bookings
    } catch (error) {
      console.error('Error updating price:', error);
      alert('Failed to update price. Please try again.');
    } finally {
      setUpdatingPrice(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Welcome back, {user?.fullName || user?.username || 'User'}!</h1>
          <p className="text-gray-600">Manage your listings and bookings</p>
        </div>
        
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Listings</p>
                <p className="text-3xl font-bold text-blue-600">{listings.length}</p>
              </div>
              <div className="bg-blue-100 p-3 rounded-lg">
                <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-xl shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Active Listings</p>
                <p className="text-3xl font-bold text-green-600">{listings.filter(l => l.status === 'active').length}</p>
              </div>
              <div className="bg-green-100 p-3 rounded-lg">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-xl shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Total Bookings</p>
                <p className="text-3xl font-bold text-purple-600">{bookings.length}</p>
              </div>
              <div className="bg-purple-100 p-3 rounded-lg">
                <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* My Listings */}
          <div className="bg-white p-6 rounded-xl shadow-md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">My Listings</h2>
              <Link to="/listings/new" className="text-blue-600 hover:text-blue-700 font-medium">
                + Add New
              </Link>
            </div>
            
            {listings.length === 0 ? (
              <div className="text-center py-8">
                <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                </svg>
                <p className="text-gray-600 mb-4">You have no listings yet</p>
                <Link to="/listings/new" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                  Create Your First Listing
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {listings.slice(0, 5).map((listing) => (
                  <Link key={listing._id} to={`/listings/${listing._id}`} className="block">
                    <div className="flex gap-4 p-3 border border-gray-200 rounded-lg hover:border-blue-300 hover:shadow-md transition-all">
                      {listing.images && listing.images.length > 0 ? (
                        <img src={listing.images[0].url} alt={listing.title} className="w-20 h-20 object-cover rounded-lg" />
                      ) : (
                        <div className="w-20 h-20 bg-gray-200 rounded-lg flex items-center justify-center">
                          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                      )}
                      <div className="flex-1">
                        <h3 className="font-semibold mb-1">{listing.title}</h3>
                        <p className="text-sm text-gray-600">₹{listing.pricePerDay}/day</p>
                        <span className={`inline-block mt-1 px-2 py-1 text-xs rounded-full ${
                          listing.status === 'active' ? 'bg-green-100 text-green-700' :
                          listing.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {listing.status}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
                {listings.length > 5 && (
                  <p className="text-center text-blue-600 font-medium">+ {listings.length - 5} more listings</p>
                )}
              </div>
            )}
          </div>
          
          {/* My Bookings */}
          <div className="bg-white p-6 rounded-xl shadow-md">
            <h2 className="text-xl font-bold mb-4">My Bookings</h2>
            
            {bookings.length === 0 ? (
              <div className="text-center py-8">
                <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <p className="text-gray-600">You have no bookings yet</p>
                <p className="text-sm text-gray-500 mt-2">Browse listings to make your first booking</p>
              </div>
            ) : (
              <div className="space-y-4">
                {bookings.slice(0, 5).map((booking) => {
                  // Determine if user is renter or lender for this booking
                  const currentUserId = user?._id || user?.id;
                  const lenderId = booking.lenderId?._id || booking.lenderId;
                  const isLender = lenderId === currentUserId;
                  const otherParty = isLender ? booking.renterId : booking.lenderId;
                  const listingTitle = booking.listingId?.title || 'Listing';
                  
                  // Debug logging
                  console.log('Booking check:', {
                    bookingId: booking._id,
                    currentUserId,
                    lenderId,
                    isLender,
                    bookingStatus: booking.bookingStatus,
                    willShowButton: isLender && ['confirmed', 'active', 'pending_approval'].includes(booking.bookingStatus)
                  });
                  
                  // Check if booking is clickable (pending payment and user is renter)
                  const isClickable = !isLender && booking.bookingStatus === 'pending_payment';
                  
                  return (
                    <div 
                      key={booking._id} 
                      className={`p-4 border border-gray-200 rounded-lg transition-all ${
                        isClickable 
                          ? 'hover:shadow-md cursor-pointer hover:border-blue-300 bg-blue-50' 
                          : 'hover:shadow-md'
                      }`}
                      onClick={() => isClickable && navigate(`/payment/${booking._id}`)}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-semibold text-base">{listingTitle}</h3>
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          booking.bookingStatus === 'confirmed' || booking.bookingStatus === 'active' ? 'bg-green-100 text-green-700' :
                          booking.bookingStatus === 'pending_payment' ? 'bg-yellow-100 text-yellow-700' :
                          booking.bookingStatus === 'pending_approval' ? 'bg-blue-100 text-blue-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {booking.bookingStatus.replace('_', ' ')}
                        </span>
                      </div>
                      
                      <div className="text-sm text-gray-600 space-y-1">
                        <p>
                          <span className="font-medium">{isLender ? 'Renter:' : 'Owner:'}</span>{' '}
                          {otherParty?.fullName || otherParty?.username || 'User'}
                        </p>
                        <p>
                          <span className="font-medium">Dates:</span>{' '}
                          {new Date(booking.startDate).toLocaleDateString()} - {new Date(booking.endDate).toLocaleDateString()}
                        </p>
                        <p>
                          <span className="font-medium">Amount:</span>{' '}
                          ₹{booking.totalAmountPaid}
                        </p>
                      </div>
                      
                      {/* Payment pending indicator for renter */}
                      {isClickable && (
                        <div className="mt-3 pt-3 border-t border-blue-200 flex items-center gap-2 text-blue-600">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                          </svg>
                          <span className="text-sm font-medium">Click to complete payment</span>
                        </div>
                      )}
                      
                      {/* Action buttons for lender */}
                      {isLender && booking.bookingStatus === 'pending_approval' && (
                        <div className="mt-3 pt-3 border-t border-gray-200 flex gap-2">
                          <button className="px-3 py-1 bg-green-500 text-white text-sm rounded hover:bg-green-600 transition">
                            Approve
                          </button>
                          <button className="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600 transition">
                            Decline
                          </button>
                        </div>
                      )}
                      
                      {/* Update Price button for lender on active/confirmed/pending bookings */}
                      {isLender && ['confirmed', 'active', 'pending_approval', 'pending_payment'].includes(booking.bookingStatus) && (
                        <div className="mt-3 pt-3 border-t border-gray-200">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUpdatePrice(booking);
                            }}
                            className="w-full px-3 py-2 bg-gradient-to-r from-green-500 to-teal-600 text-white text-sm rounded-lg hover:from-green-600 hover:to-teal-700 transition-all font-medium flex items-center justify-center gap-2"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Update Price
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Price Update Modal */}
      {showPriceModal && selectedBooking && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">Update Booking Price</h3>
              <button
                onClick={() => {
                  setShowPriceModal(false);
                  setSelectedBooking(null);
                  setNewPrice('');
                  setPriceMessage('');
                }}
                className="text-gray-400 hover:text-gray-600 transition"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              {/* Booking Info */}
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Booking for:</p>
                <p className="font-semibold text-gray-900">{selectedBooking.listingId?.title || 'Listing'}</p>
                <p className="text-sm text-gray-600 mt-2">
                  Current Price: <span className="font-bold text-blue-600">₹{selectedBooking.pricePerDay}/day</span>
                </p>
              </div>

              {/* New Price Input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  New Price Per Day *
                </label>
                <input
                  type="number"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="Enter new price"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="1"
                  required
                />
              </div>

              {/* Optional Message */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message to Renter (Optional)
                </label>
                <textarea
                  value={priceMessage}
                  onChange={(e) => setPriceMessage(e.target.value)}
                  placeholder="Explain the price change..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows="3"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  onClick={submitPriceUpdate}
                  disabled={updatingPrice || !newPrice}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-green-500 to-teal-600 text-white rounded-lg hover:from-green-600 hover:to-teal-700 transition-all font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {updatingPrice ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                      Updating...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Update Price
                    </>
                  )}
                </button>
                <button
                  onClick={() => {
                    setShowPriceModal(false);
                    setSelectedBooking(null);
                    setNewPrice('');
                    setPriceMessage('');
                  }}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-medium"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
