import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { listingAPI, bookingAPI } from '../lib/api';

export default function ListingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingData, setBookingData] = useState({
    startDate: '',
    endDate: ''
  });
  const [bookingLoading, setBookingLoading] = useState(false);
  const [error, setError] = useState('');
  const [priceCalculation, setPriceCalculation] = useState(null);
  const [isOwner, setIsOwner] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [isRented, setIsRented] = useState(false);

  useEffect(() => {
    // Check auth state
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    if (token && userData) {
      setIsLoggedIn(true);
      const user = JSON.parse(userData);
      // Will check ownership after listing is loaded
    }
  }, []);

  useEffect(() => {
    if (listing && isLoggedIn) {
      const userData = localStorage.getItem('user');
      if (userData) {
        const user = JSON.parse(userData);
        // Check if current user is the owner
        const ownerId = typeof listing.ownerId === 'object' ? listing.ownerId._id : listing.ownerId;
        // Use user.id (not user._id) as returned by the backend
        const userId = user.id || user._id;
        const isOwnerCheck = String(ownerId) === String(userId);
        console.log('Owner check:', { 
          listingOwnerId: ownerId, 
          userId: userId,
          isOwner: isOwnerCheck 
        });
        setIsOwner(isOwnerCheck);
      }
    }
  }, [listing, isLoggedIn]);

  useEffect(() => {
    fetchListing();
  }, [id]);

  const fetchListing = async () => {
    try {
      const response = await listingAPI.getById(id);
      setListing(response.data);
      
      // Check if listing has active bookings
      try {
        const bookingsRes = await bookingAPI.getLenderBookings();
        const activeBookings = bookingsRes.data?.filter(b => 
          b.listingId === id && 
          ['confirmed', 'active'].includes(b.bookingStatus) &&
          new Date(b.endDate) >= new Date()
        );
        setIsRented(activeBookings && activeBookings.length > 0);
      } catch (err) {
        console.error('Error checking bookings:', err);
      }
    } catch (error) {
      console.error('Error fetching listing:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateTotalDays = () => {
    if (!bookingData.startDate || !bookingData.endDate) return 0;
    const start = new Date(bookingData.startDate);
    const end = new Date(bookingData.endDate);
    const diffTime = end - start;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  const calculatePrice = () => {
    const totalDays = calculateTotalDays();
    if (totalDays === 0 || !listing) {
      setPriceCalculation(null);
      return;
    }

    const rentalFee = listing.pricePerDay * totalDays;
    const platformFee = Math.round(rentalFee * 0.10);
    const securityDeposit = listing.securityDeposit || 0;
    const totalAmount = rentalFee + securityDeposit + platformFee;

    setPriceCalculation({
      totalDays,
      rentalFee,
      platformFee,
      securityDeposit,
      totalAmount
    });
  };

  useEffect(() => {
    calculatePrice();
  }, [bookingData, listing]);

  const handleBookNow = () => {
    if (!isLoggedIn) {
      setError('Please login to book this item');
      setTimeout(() => navigate('/login'), 1500);
      return;
    }
    setShowBookingModal(true);
    setError('');
  };

  const handleConfirmBooking = async () => {
    setError('');
    
    if (!bookingData.startDate || !bookingData.endDate) {
      setError('Please select start and end dates');
      return;
    }

    const totalDays = calculateTotalDays();
    if (totalDays === 0) {
      setError('End date must be after start date');
      return;
    }

    setBookingLoading(true);

    try {
      const response = await bookingAPI.create({
        listingId: id,
        startDate: bookingData.startDate,
        endDate: bookingData.endDate
      });

      // Show success message
      alert('Booking created successfully! You will be redirected to payment.');
      setShowBookingModal(false);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create booking. Please try again.');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleDeleteListing = async () => {
    if (!window.confirm('Are you sure you want to delete this listing? This action cannot be undone.')) {
      return;
    }

    setDeleteLoading(true);
    try {
      await listingAPI.delete(id);
      alert('Listing deleted successfully!');
      navigate('/dashboard');
    } catch (error) {
      console.error('Error deleting listing:', error);
      alert('Failed to delete listing. Please try again.');
    } finally {
      setDeleteLoading(false);
      setShowDeleteConfirm(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading listing...</p>
      </div>
    </div>
  );
  if (!listing) return <div className="text-center py-8">Listing not found</div>;

  const totalDays = calculateTotalDays();

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          {listing.images && listing.images.length > 0 ? (
            <img src={listing.images[0].url} alt={listing.title} className="w-full h-96 object-cover" />
          ) : (
            <div className="w-full h-96 bg-gray-200 flex items-center justify-center">
              <span className="text-gray-500">No image</span>
            </div>
          )}
          
          <div className="p-6">
            <h1 className="text-3xl font-bold mb-4">{listing.title}</h1>
            <p className="text-gray-700 mb-4">{listing.description}</p>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <span className="text-gray-600">Price per day:</span>
                <span className="ml-2 font-bold text-primary">₹{listing.pricePerDay}</span>
              </div>
              <div>
                <span className="text-gray-600">Security deposit:</span>
                <span className="ml-2 font-bold">₹{listing.securityDeposit}</span>
              </div>
              <div>
                <span className="text-gray-600">Condition:</span>
                <span className="ml-2 capitalize">{listing.condition}</span>
              </div>
              <div>
                <span className="text-gray-600">Category:</span>
                <span className="ml-2 capitalize">{listing.category}</span>
              </div>
            </div>

            {listing.ownerId && (
              <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                <h3 className="font-semibold mb-2">Owner Information</h3>
                <p className="text-gray-700">
                  {listing.ownerId.fullName || listing.ownerId.username}
                </p>
                {listing.ownerId.trustScore && (
                  <p className="text-sm text-gray-600">
                    Trust Score: {listing.ownerId.trustScore}/10 ⭐
                  </p>
                )}
                {!isOwner && (
                  <button
                    onClick={() => navigate('/messages')}
                    className="mt-3 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition text-sm font-medium flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                    Message Owner
                  </button>
                )}
              </div>
            )}

            {/* Show different buttons based on ownership */}
            {isOwner ? (
              <div className="space-y-3">
                <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
                  <p className="text-blue-700 font-medium">✓ This is your listing</p>
                </div>
                <button 
                  onClick={() => setShowDeleteConfirm(true)}
                  disabled={deleteLoading}
                  className="w-full bg-red-500 text-white py-4 rounded-lg hover:bg-red-600 transition font-semibold text-lg shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {deleteLoading ? (
                    <>
                      <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Deleting...
                    </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Delete Listing
                    </>
                  )}
                </button>
              </div>
            ) : isRented ? (
              <div className="space-y-3">
                <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
                  <div className="flex items-center gap-2">
                    <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                    </svg>
                    <div>
                      <p className="text-red-800 font-bold text-lg">Currently Rented</p>
                      <p className="text-red-600 text-sm">This item is currently with another user</p>
                    </div>
                  </div>
                </div>
                <button 
                  disabled
                  className="w-full bg-gray-400 text-white py-4 rounded-lg font-semibold text-lg cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Unavailable - Check Back Later
                </button>
              </div>
            ) : (
              <button 
                onClick={handleBookNow}
                className="w-full bg-primary text-white py-4 rounded-lg hover:bg-blue-700 transition font-semibold text-lg shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              >
                Book Now - ₹{listing.pricePerDay}/day
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      {showBookingModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 animate-scale-in">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold">Book This Item</h2>
              <button 
                onClick={() => setShowBookingModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 rounded">
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Start Date
                </label>
                <input
                  type="date"
                  value={bookingData.startDate}
                  onChange={(e) => setBookingData({ ...bookingData, startDate: e.target.value })}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  End Date
                </label>
                <input
                  type="date"
                  value={bookingData.endDate}
                  onChange={(e) => setBookingData({ ...bookingData, endDate: e.target.value })}
                  min={bookingData.startDate || new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all outline-none"
                  required
                />
              </div>

              {priceCalculation && priceCalculation.totalDays > 0 && (
                <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                  <h3 className="font-semibold mb-3">Price Breakdown</h3>
                  <div className="flex justify-between text-sm">
                    <span>₹{listing.pricePerDay} × {priceCalculation.totalDays} days</span>
                    <span>₹{priceCalculation.rentalFee}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Platform Fee (10%)</span>
                    <span>₹{priceCalculation.platformFee}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Security Deposit (Refundable)</span>
                    <span>₹{priceCalculation.securityDeposit}</span>
                  </div>
                  <div className="border-t pt-2 mt-2">
                    <div className="flex justify-between font-bold text-lg">
                      <span>Total Amount</span>
                      <span className="text-primary">₹{priceCalculation.totalAmount}</span>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Late Return Warning */}
              <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-yellow-800">Late Return Policy</h3>
                    <div className="mt-2 text-sm text-yellow-700">
                      <ul className="list-disc pl-5 space-y-1">
                        <li><strong>5% deduction per day:</strong> For each day late, 5% of your deposit (₹{Math.round(listing.securityDeposit * 0.05)}/day) will be deducted</li>
                        <li><strong>Full forfeiture:</strong> If not returned within 4 days, entire deposit (₹{listing.securityDeposit}) goes to the lender</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={handleConfirmBooking}
              disabled={bookingLoading || !bookingData.startDate || !bookingData.endDate}
              className="w-full py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-semibold text-lg hover:from-blue-700 hover:to-blue-800 focus:ring-4 focus:ring-blue-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
            >
              {bookingLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Creating Booking...
                </span>
              ) : (
                `Confirm Booking - ₹${priceCalculation?.totalAmount || 0}`
              )}
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 animate-scale-in">
            <div className="text-center mb-6">
              <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold mb-2">Delete Listing?</h2>
              <p className="text-gray-600">
                Are you sure you want to delete "{listing.title}"? This action cannot be undone.
              </p>
            </div>

            <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 mb-6">
              <p className="text-yellow-800 text-sm">
                <strong>Warning:</strong> This will permanently remove your listing and all associated data.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleteLoading}
                className="flex-1 py-3 px-4 bg-gray-100 text-gray-700 rounded-lg font-semibold hover:bg-gray-200 transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteListing}
                disabled={deleteLoading}
                className="flex-1 py-3 px-4 bg-red-500 text-white rounded-lg font-semibold hover:bg-red-600 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {deleteLoading ? (
                  <>
                    <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Deleting...
                  </>
                ) : (
                  'Delete'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
