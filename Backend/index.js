import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { createServer } from 'http';
import { Server } from 'socket.io';

// routes
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';  
import productRoutes from './routes/productRoutes.js';
import rentalRequestRoutes from './routes/rentalRequestRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import trackingRoutes from './routes/trackingRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import ratingRoutes from './routes/ratingRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import rentalTracker from './utils/rentalTracker.js';

dotenv.config();

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"]
  },
  transports: ['websocket', 'polling'],
  allowEIO3: true
});

const PORT = process.env.PORT || 3000;

// middleware
app.use(cors());
app.use(express.json());

const uploadsFolder = path.join(process.cwd(), 'uploads');
app.use('/uploads', express.static(uploadsFolder));

// routes
app.use('/api/auth', authRoutes);              
app.use('/api/users', userRoutes);             
app.use('/api/products', productRoutes);       
app.use('/rentalRequests', rentalRequestRoutes); 
app.use('/api/notifications', notificationRoutes); 
app.use('/api/chat', chatRoutes);
app.use('/api/tracking', trackingRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/ratings', ratingRoutes);
app.use('/api/admin', adminRoutes);

// Debug: Log all registered routes
console.log('Registered routes:');
console.log('- /api/auth');
console.log('- /api/users');
console.log('- /api/products');
console.log('- /rentalRequests');
console.log('- /api/notifications');
console.log('- /api/chat');
console.log('- /api/tracking');
console.log('- /api/reports');
console.log('- /api/ratings');
console.log('- /api/admin');

// socket.IO connection 
const connectedUsers = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('authenticate', (userId) => {
    connectedUsers.set(userId, socket.id);
    socket.userId = userId;
    console.log(`User ${userId} authenticated`);
  });

  // joining a conversation room
  socket.on('join-conversation', (conversationId) => {
    socket.join(conversationId);
    console.log(`User joined conversation: ${conversationId}`);
  });

  // leaving a conversation room
  socket.on('leave-conversation', (conversationId) => {
    socket.leave(conversationId);
    console.log(`User left conversation: ${conversationId}`);
  });

  // new message
  socket.on('send-message', (data) => {
    socket.to(data.conversationId).emit('new-message', {
      message: data.message,
      conversationId: data.conversationId
    });
  });

  // Handle typing indicator
  socket.on('typing', (data) => {
    socket.to(data.conversationId).emit('user-typing', {
      userId: socket.userId,
      conversationId: data.conversationId
    });
  });

  // Handle stop typing
  socket.on('stop-typing', (data) => {
    socket.to(data.conversationId).emit('user-stop-typing', {
      userId: socket.userId,
      conversationId: data.conversationId
    });
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    if (socket.userId) {
      connectedUsers.delete(socket.userId);
      console.log(`User ${socket.userId} disconnected`);
    }
    console.log('User disconnected:', socket.id);
  });
});

// io available to routes
app.set('io', io);

app.get('/', (req, res) => {
  res.json({ 
    message: 'RentBazaar API is running!',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      products: '/api/products',
      rentalRequests: '/rentalRequests',
      notifications: '/api/notifications',
      chat: '/api/chat',
      tracking: '/api/tracking',
      reports: '/api/reports'
    }
  });
});

app.get('/api/reports/test', (req, res) => {
  res.json({ message: 'Reports endpoint is working!' });
});

app.get('/rentalRequests/test', (req, res) => {
  res.json({ message: 'Rental requests endpoint is working!', timestamp: new Date().toISOString() });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal Server Error'
  });
});

app.use('*', (req, res) => {
  res.status(404).json({ 
    message: 'Route not found',
    availableRoutes: [
      '/api/auth',
      '/api/users', 
      '/api/products',
      '/rentalRequests',
      '/api/notifications',
      '/api/chat',
      '/api/tracking',
      '/api/reports'
    ]
  });
});

mongoose.connect(process.env.DB_URI)
  .then(() => {
    console.log('MongoDB connected successfully!');
    console.log(`RentBazaar Backend is ready!`);
    
    // Start the rental tracking system
    rentalTracker.start();
    console.log('Rental tracking system started');
  })
  .catch(err => {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  });

process.on('SIGINT', async () => {
  console.log('\nShutting down server...');
  
  // Stop the rental tracker
  rentalTracker.stop();
  console.log('Rental tracking system stopped');
  
  await mongoose.connection.close();
  console.log('MongoDB connection closed.');
  process.exit(0);
});

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Socket.IO server running on ws://localhost:${PORT}`);
  console.log(`Static files served from: ${uploadsFolder}`);
  console.log(`API Documentation available at http://localhost:${PORT}`);
});

export default app;