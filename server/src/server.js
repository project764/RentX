const app = require('./app');
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

// Setup Socket.IO
const io = new Server(server, {
  cors: {
    origin: ['http://localhost:5173', 'http://localhost:5174', process.env.CLIENT_URL].filter(Boolean),
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Store online users
const onlineUsers = new Map();

// Socket.IO authentication and connection
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) {
    return next(new Error('Authentication error'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = decoded.id;
    next();
  } catch (error) {
    next(new Error('Authentication error'));
  }
});

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.userId}`);
  
  // Store user's socket ID
  onlineUsers.set(socket.userId, socket.id);
  console.log(`Online users:`, Array.from(onlineUsers.keys()));

  // Join user's personal room
  socket.join(socket.userId);

  // Handle sending messages
  socket.on('send_message', async (data) => {
    try {
      const { recipientId, content, bookingId } = data;
      console.log(`Sending message from ${socket.userId} to ${recipientId}: ${content}`);
      
      const Message = require('./models/Message');
      
      const message = new Message({
        senderId: socket.userId,
        recipientId,
        content,
        bookingId: bookingId || null,
        messageType: 'text'
      });

      await message.save();

      // Populate sender info
      const populatedMessage = await Message.findById(message._id)
        .populate('senderId', 'username fullName avatar')
        .populate('recipientId', 'username fullName avatar');

      // Send to recipient if online
      if (onlineUsers.has(recipientId)) {
        console.log(`Recipient ${recipientId} is online, sending message`);
        io.to(recipientId).emit('receive_message', populatedMessage);
      } else {
        console.log(`Recipient ${recipientId} is offline, message saved to database`);
      }

      // Send confirmation to sender
      socket.emit('message_sent', populatedMessage);
      console.log('Message sent confirmation sent to sender');
    } catch (error) {
      console.error('Error sending message:', error);
      socket.emit('message_error', { error: 'Failed to send message' });
    }
  });

  // Handle typing indicator
  socket.on('typing', (data) => {
    if (onlineUsers.has(data.recipientId)) {
      io.to(data.recipientId).emit('user_typing', {
        userId: socket.userId,
        isTyping: data.isTyping
      });
    }
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.userId}`);
    onlineUsers.delete(socket.userId);
  });
});

// Make io accessible to routes
app.set('io', io);
app.set('onlineUsers', onlineUsers);

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
});
