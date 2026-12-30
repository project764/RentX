import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { messageAPI, bookingAPI } from '../lib/api';
import io from 'socket.io-client';

export default function Messages() {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [showBookingSuggestions, setShowBookingSuggestions] = useState(false);
  const [activeBooking, setActiveBooking] = useState(null);
  const [showPriceNegotiation, setShowPriceNegotiation] = useState(false);
  const [newPrice, setNewPrice] = useState('');
  const [priceMessage, setPriceMessage] = useState('');
  const [updatingPrice, setUpdatingPrice] = useState(false);
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const selectedUserRef = useRef(null);

  useEffect(() => {
    selectedUserRef.current = selectedUser;
  }, [selectedUser]);

  useEffect(() => {
    // Check auth
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    // Initialize Socket.IO
    socketRef.current = io('http://localhost:5000', {
      auth: { token }
    });

    // Listen for incoming messages
    socketRef.current.on('receive_message', (message) => {
      console.log('Received message:', message);
      const currentSelectedUser = selectedUserRef.current;
      const selectedUserId = currentSelectedUser?._id || currentSelectedUser?.id;
      const senderId = message.senderId?._id || message.senderId;
      
      // Add message if chatting with this user
      if (currentSelectedUser && senderId === selectedUserId) {
        setMessages(prev => [...prev, message]);
      }
      fetchConversations(); // Refresh conversation list
    });

    socketRef.current.on('message_sent', (message) => {
      console.log('Message sent confirmation:', message);
      setMessages(prev => [...prev, message]);
    });

    socketRef.current.on('message_error', (error) => {
      console.error('Message error:', error);
      alert('Failed to send message. Please try again.');
    });

    fetchConversations();
    fetchBookingContacts();

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [navigate]);

  useEffect(() => {
    if (selectedUser) {
      const userId = selectedUser._id || selectedUser.id;
      if (userId) {
        fetchMessages(userId);
      }
    }
  }, [selectedUser]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchConversations = async () => {
    try {
      const response = await messageAPI.getConversations();
      setConversations(response.data);
    } catch (error) {
      console.error('Error fetching conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchBookingContacts = async () => {
    try {
      const [myBookingsRes, lenderBookingsRes] = await Promise.all([
        bookingAPI.getMyBookings(),
        bookingAPI.getLenderBookings()
      ]);

      // Combine and extract unique contacts
      const allBookings = [
        ...(myBookingsRes.data || []),
        ...(lenderBookingsRes.data || [])
      ];

      // Get unique users from bookings
      const userData = localStorage.getItem('user');
      const currentUser = userData ? JSON.parse(userData) : null;
      const uniqueContacts = new Map();

      allBookings.forEach(booking => {
        let contact;
        let isLender;

        // Check if renterId/lenderId is populated (object) or just an ID (string)
        const renterId = typeof booking.renterId === 'object' ? booking.renterId._id : booking.renterId;
        const lenderId = typeof booking.lenderId === 'object' ? booking.lenderId._id : booking.lenderId;

        // If I'm the renter, contact is the lender
        if (renterId === currentUser?.id) {
          contact = booking.lenderId;
          isLender = false; // Current user is the RENTER
        } else {
          // If I'm the lender, contact is the renter
          contact = booking.renterId;
          isLender = true; // Current user is the LENDER
        }

        // Extract the user ID (handle both string and object)
        const contactId = typeof contact === 'object' ? (contact._id || contact.id) : contact;

        if (contactId && !uniqueContacts.has(contactId)) {
          // If contact is just an ID string, create a minimal user object
          const userObj = typeof contact === 'object' ? contact : {
            _id: contact,
            id: contact,
            username: 'User',
            fullName: null
          };

          uniqueContacts.set(contactId, {
            user: userObj,
            booking,
            isLender
          });
        }
      });

      setBookings(Array.from(uniqueContacts.values()));
    } catch (error) {
      console.error('Error fetching booking contacts:', error);
    }
  };

  const fetchMessages = async (userId) => {
    try {
      if (!userId) {
        console.error('fetchMessages called with undefined userId');
        return;
      }
      const response = await messageAPI.getMessages(userId);
      setMessages(response.data);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser || sending) return;

    setSending(true);
    const messageContent = newMessage.trim();
    setNewMessage('');

    try {
      const recipientId = selectedUser._id || selectedUser.id;
      console.log('Sending message to:', recipientId, 'Content:', messageContent);
      
      // Send via Socket.IO
      socketRef.current.emit('send_message', {
        recipientId,
        content: messageContent
      });
    } catch (error) {
      console.error('Error sending message:', error);
      setNewMessage(messageContent); // Restore message on error
      alert('Failed to send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleUpdatePrice = async () => {
    if (!activeBooking || !newPrice || updatingPrice) return;

    setUpdatingPrice(true);
    try {
      console.log('Negotiating price for booking:', {
        bookingId: activeBooking._id,
        newPricePerDay: parseFloat(newPrice),
        message: priceMessage
      });
      
      await bookingAPI.negotiatePrice(activeBooking._id, {
        newPricePerDay: parseFloat(newPrice),
        message: priceMessage
      });

      alert('Price updated successfully!');
      setShowPriceNegotiation(false);
      setNewPrice('');
      setPriceMessage('');
    } catch (error) {
      console.error('Error updating price:', error);
      alert('Failed to update price. Please try again.');
    } finally {
      setUpdatingPrice(false);
    }
  };

  const getUserInfo = (conversation) => {
    return conversation._id;
  };

  const startConversation = (contact) => {
    const userId = contact.user._id || contact.user.id;
    if (!userId) {
      console.error('No user ID found for contact:', contact);
      return;
    }
    setSelectedUser(contact.user);
    setShowBookingSuggestions(false);
    
    // Find active booking with this user
    const userBooking = bookings.find(b => {
      const bookingUserId = b.isLender ? 
        (typeof b.booking.lenderId === 'object' ? b.booking.lenderId._id : b.booking.lenderId) :
        (typeof b.booking.renterId === 'object' ? b.booking.renterId._id : b.booking.renterId);
      return bookingUserId === userId && ['confirmed', 'active', 'pending_payment'].includes(b.booking.bookingStatus);
    });
    
    setActiveBooking(userBooking?.booking || null);
    fetchMessages(userId);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading messages...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        <h1 className="text-3xl font-bold mb-6">Messages</h1>

        <div className="bg-white rounded-lg shadow-lg overflow-hidden" style={{ height: '600px' }}>
          <div className="grid grid-cols-1 md:grid-cols-3 h-full">
            {/* Conversations List */}
            <div className="border-r border-gray-200 overflow-y-auto">
              <div className="p-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
                <h2 className="font-semibold text-gray-700">Conversations</h2>
                {bookings.length > 0 && conversations.length > 0 && (
                  <button
                    onClick={() => setShowBookingSuggestions(!showBookingSuggestions)}
                    className="text-xs bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600 transition"
                  >
                    + New Chat
                  </button>
                )}
              </div>

              {showBookingSuggestions && bookings.length > 0 && (
                <div className="border-b border-gray-200 bg-blue-50">
                  <div className="p-3 border-b border-blue-100">
                    <h3 className="font-semibold text-blue-900 text-sm">Select a contact:</h3>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {bookings.map((contact) => (
                      <div
                        key={contact.user._id}
                        onClick={() => startConversation(contact)}
                        className="p-3 border-b border-blue-100 cursor-pointer hover:bg-blue-100 transition"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-teal-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                            {(contact.user.fullName || contact.user.username || 'U').charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-900 text-sm truncate">
                              {contact.user.fullName || contact.user.username || 'Unknown User'}
                            </p>
                            <p className="text-xs text-gray-600">
                              {contact.isLender ? 'Lender' : 'Renter'}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {conversations.length === 0 ? (
                <div>
                  <div className="p-4 border-b border-gray-200 bg-yellow-50">
                    <h3 className="font-semibold text-gray-700 text-sm mb-1">Start a Conversation</h3>
                    <p className="text-xs text-gray-600">Message people from your bookings</p>
                  </div>

                  {bookings.length === 0 ? (
                    <div className="p-6 text-center text-gray-500">
                      <p>No conversations or bookings yet</p>
                      <p className="text-sm mt-2">Book an item to start messaging</p>
                    </div>
                  ) : (
                    <div className="max-h-96 overflow-y-auto">
                      {bookings.map((contact, index) => (
                        <div
                          key={contact.user._id}
                          onClick={() => startConversation(contact)}
                          className="p-4 border-b border-gray-100 cursor-pointer hover:bg-green-50 transition"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-teal-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                              {(contact.user.fullName || contact.user.username || 'U').charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-gray-900 truncate">
                                {contact.user.fullName || contact.user.username || 'Unknown User'}
                              </p>
                              <p className="text-sm text-gray-600">
                                {contact.isLender ? 'Lender' : 'Renter'} • {contact.booking.listingId?.title || 'Booking'}
                              </p>
                            </div>
                            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                conversations.map((conv) => {
                  const user = getUserInfo(conv);
                  
                  // Skip conversations with no user
                  if (!user) return null;
                  
                  return (
                    <div
                      key={conv._id}
                      onClick={() => setSelectedUser(user)}
                      className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-blue-50 transition ${
                        selectedUser?._id === user._id ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                          {((user.fullName || user.username || 'U').charAt(0).toUpperCase())}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-900 truncate">
                            {user.fullName || user.username || 'Unknown User'}
                          </p>
                          <p className="text-sm text-gray-600 truncate">
                            {conv.lastMessage.content}
                          </p>
                        </div>
                        {conv.unreadCount > 0 && (
                          <div className="bg-blue-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                            {conv.unreadCount}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Chat Area */}
            <div className="md:col-span-2 flex flex-col">
              {selectedUser ? (
                <>
                  {/* Chat Header */}
                  <div className="p-4 border-b border-gray-200 bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold">
                          {((selectedUser.fullName || selectedUser.username || 'U').charAt(0).toUpperCase())}
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">
                            {selectedUser.fullName || selectedUser.username || 'Unknown User'}
                          </h3>
                          <p className="text-xs text-gray-500">{selectedUser.email}</p>
                        </div>
                      </div>
                      
                      {/* Price Negotiation Button for Lender Only */}
                      {activeBooking && bookings.find(b => b.booking._id === activeBooking._id)?.isLender && (
                        <button
                          onClick={() => setShowPriceNegotiation(!showPriceNegotiation)}
                          className="px-3 py-1 bg-green-500 text-white text-sm rounded hover:bg-green-600 transition"
                        >
                          💰 Update Price
                        </button>
                      )}
                    </div>
                    
                    {/* Price Negotiation Form */}
                    {showPriceNegotiation && activeBooking && (
                      <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                        <h4 className="font-semibold text-green-900 mb-2">Update Booking Price</h4>
                        <div className="space-y-2">
                          <div>
                            <label className="text-xs text-gray-600">Current Price: ₹{activeBooking.pricePerDay}/day</label>
                            <input
                              type="number"
                              value={newPrice}
                              onChange={(e) => setNewPrice(e.target.value)}
                              placeholder="New price per day"
                              className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                              min="1"
                            />
                          </div>
                          <div>
                            <textarea
                              value={priceMessage}
                              onChange={(e) => setPriceMessage(e.target.value)}
                              placeholder="Optional message to renter..."
                              className="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                              rows="2"
                            />
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={handleUpdatePrice}
                              disabled={updatingPrice || !newPrice}
                              className="flex-1 px-3 py-2 bg-green-500 text-white rounded text-sm hover:bg-green-600 disabled:opacity-50"
                            >
                              {updatingPrice ? 'Updating...' : 'Update Price'}
                            </button>
                            <button
                              onClick={() => {
                                setShowPriceNegotiation(false);
                                setNewPrice('');
                                setPriceMessage('');
                              }}
                              className="px-3 py-2 bg-gray-300 text-gray-700 rounded text-sm hover:bg-gray-400"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Messages */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {messages.map((msg) => {
                      const selectedUserId = selectedUser._id || selectedUser.id;
                      const senderId = msg.senderId?._id || msg.senderId || null;
                      const isSender = senderId && senderId === selectedUserId;
                      
                      // Skip messages with no sender
                      if (!senderId) return null;
                      
                      return (
                        <div
                          key={msg._id}
                          className={`flex ${isSender ? 'justify-start' : 'justify-end'}`}
                        >
                          <div
                            className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                              isSender
                                ? 'bg-gray-100 text-gray-900'
                                : 'bg-blue-500 text-white'
                            }`}
                          >
                            <p className="text-sm">{msg.content}</p>
                            <p
                              className={`text-xs mt-1 ${
                                isSender ? 'text-gray-500' : 'text-blue-100'
                              }`}
                            >
                              {new Date(msg.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Message Input */}
                  <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-200 bg-gray-50">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Type a message..."
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        disabled={sending}
                      />
                      <button
                        type="submit"
                        disabled={sending || !newMessage.trim()}
                        className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                      >
                        {sending ? 'Sending...' : 'Send'}
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-gray-500">
                  <div className="text-center">
                    <svg
                      className="w-16 h-16 mx-auto mb-4 text-gray-300"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                      />
                    </svg>
                    <p className="text-lg font-medium">Select a conversation</p>
                    <p className="text-sm mt-2">Choose a conversation from the list to start messaging</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
