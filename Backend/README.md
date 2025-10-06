# RentBazaar Backend (Node.js API)

## Overview
The RentBazaar Backend is a comprehensive Node.js REST API built with Express.js and MongoDB that powers the RentBazaar rental marketplace platform. It provides authentication, product management, rental tracking, real-time communication, and administrative features.

## 🚀 Key Features

### Authentication & User Management
- **User Registration & Login**
  - JWT-based authentication
  - Password hashing with bcrypt
  - Role-based access control (Renter/Owner/Admin)
  - User profile management
  - CNIC verification system

- **User Profiles**
  - Personal information management
  - Profile picture and CNIC image upload
  - Location-based user registration
  - Social media profile linking
  - User rating and review system

### Product Management
- **Product CRUD Operations**
  - Create, read, update, delete products
  - Image upload and management
  - Category-based organization
  - Location-based product placement
  - Price and rental period configuration

- **Product Discovery**
  - Advanced search and filtering
  - Location-based product search
  - Category filtering
  - Distance-based search
  - Product availability tracking

### Rental System
- **Rental Request Management**
  - Send and manage rental requests
  - Request status tracking
  - Rental period management
  - Automatic rental completion
  - Rental history tracking

- **Rental Tracking**
  - Real-time rental status updates
  - Rental duration monitoring
  - Automatic completion detection
  - Rental analytics and reporting

### Real-time Communication
- **Chat System**
  - Socket.io based real-time messaging
  - Chat room management
  - Message history persistence
  - Real-time notifications
  - Chat moderation features

### Rating & Review System
- **User Rating**
  - Post-rental rating system
  - Rating aggregation and display
  - Review management
  - Rating-based user trust system

### Payment System
- **Payment Management**
  - Payment proof upload
  - Payment status tracking
  - Transaction history
  - Payment verification

### Reporting System
- **User Reporting**
  - Report inappropriate content
  - Report fake profiles
  - Report payment issues
  - Report system abuse
  - Admin review system

### Notification System
- **Real-time Notifications**
  - Rental request notifications
  - Chat message notifications
  - System announcements
  - Email notifications
  - Push notifications

### Admin Features
- **Administrative Control**
  - User management and moderation
  - Product approval and management
  - Rental oversight
  - System analytics
  - Content moderation

## 🛠 Technology Stack

### Core Technologies
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM for MongoDB
- **Socket.io** - Real-time communication

### Key Dependencies
- **bcryptjs** - Password hashing
- **jsonwebtoken** - JWT authentication
- **multer** - File upload handling
- **cors** - Cross-origin resource sharing
- **dotenv** - Environment variable management

### Development Tools
- **nodemon** - Development server with auto-restart

## 📁 File Structure

```
Backend/
├── controllers/                  # Request handlers
│   ├── adminController.js       # Admin operations
│   ├── authController.js        # Authentication
│   ├── chatController.js        # Chat functionality
│   ├── notificationController.js # Notifications
│   ├── productController.js     # Product management
│   ├── ratingController.js      # Rating system
│   ├── rentalRequestController.js # Rental requests
│   ├── reportController.js      # Reporting system
│   └── userController.js        # User management
├── models/                       # Database models
│   ├── User.js                  # User schema
│   ├── productModel.js          # Product schema
│   ├── rentalRequestModel.js    # Rental request schema
│   ├── chatModel.js             # Chat schema
│   ├── ratingModel.js           # Rating schema
│   ├── reportModel.js           # Report schema
│   └── notificationModel.js     # Notification schema
├── routes/                       # API routes
│   ├── adminRoutes.js           # Admin endpoints
│   ├── authRoutes.js            # Authentication endpoints
│   ├── chatRoutes.js            # Chat endpoints
│   ├── notificationRoutes.js    # Notification endpoints
│   ├── productRoutes.js         # Product endpoints
│   ├── ratingRoutes.js          # Rating endpoints
│   ├── rentalRequestRoutes.js   # Rental request endpoints
│   ├── reportRoutes.js          # Report endpoints
│   ├── trackingRoutes.js        # Tracking endpoints
│   └── userRoutes.js            # User endpoints
├── middleware/                   # Custom middleware
│   ├── authMiddleware.js        # Authentication middleware
│   └── multer.js                # File upload middleware
├── utils/                        # Utility functions
│   └── rentalTracker.js         # Rental tracking utilities
├── uploads/                      # File uploads directory
├── index.js                      # Main server file
├── package.json                  # Dependencies
└── .env                          # Environment variables
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   Create a `.env` file in the root directory:
   ```env
   PORT=3000
   MONGODB_URI=mongodb://localhost:27017/rentbazaar
   JWT_SECRET=your_jwt_secret_key
   NODE_ENV=development
   ```

4. **Start MongoDB**
   ```bash
   # Start MongoDB service
   mongod
   ```

5. **Start the server**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

### Database Setup

1. **Create Admin User**
   ```bash
   npm run create-admin
   ```

2. **Run Migrations** (if any)
   ```bash
   node run-migration.js
   ```

## 📡 API Endpoints

### Authentication Routes (`/api/auth`)
- `POST /register` - User registration
- `POST /login` - User login
- `GET /verify` - Token verification
- `POST /logout` - User logout

### User Routes (`/api/users`)
- `GET /profile` - Get user profile
- `PUT /profile` - Update user profile
- `GET /:id` - Get user by ID
- `PUT /:id/status` - Update user status
- `GET /:id/ratings` - Get user ratings

### Product Routes (`/api/products`)
- `GET /` - Get all products
- `POST /create` - Create new product
- `GET /:id` - Get product by ID
- `PUT /:id` - Update product
- `DELETE /:id` - Delete product
- `GET /search` - Search products
- `GET /category/:category` - Get products by category
- `GET /user/:userId` - Get user's products

### Rental Request Routes (`/api/rental-requests`)
- `POST /create` - Create rental request
- `GET /` - Get rental requests
- `GET /:id` - Get rental request by ID
- `PUT /:id/status` - Update request status
- `GET /user/:userId` - Get user's requests
- `GET /owner/:ownerId` - Get owner's requests

### Chat Routes (`/api/chat`)
- `GET /conversations` - Get user conversations
- `GET /messages/:conversationId` - Get conversation messages
- `POST /send` - Send message
- `PUT /read/:messageId` - Mark message as read

### Rating Routes (`/api/ratings`)
- `POST /create` - Create rating
- `GET /user/:userId` - Get user ratings
- `GET /:id` - Get rating by ID
- `PUT /:id` - Update rating

### Report Routes (`/api/reports`)
- `POST /create` - Create report
- `GET /` - Get all reports
- `GET /:id` - Get report by ID
- `PUT /:id/status` - Update report status

### Admin Routes (`/api/admin`)
- `GET /dashboard` - Admin dashboard data
- `GET /users` - Get all users
- `PUT /users/:id/status` - Update user status
- `GET /products` - Get all products
- `PUT /products/:id/status` - Update product status
- `GET /rentals` - Get all rentals
- `GET /reports` - Get all reports
- `PUT /reports/:id/status` - Update report status

### Notification Routes (`/api/notifications`)
- `GET /` - Get user notifications
- `POST /mark-read` - Mark notification as read
- `POST /mark-all-read` - Mark all notifications as read

### Tracking Routes (`/api/tracking`)
- `GET /rentals` - Get rental tracking data
- `POST /update-status` - Update rental status
- `GET /analytics` - Get rental analytics

## 🔧 Key Features Implementation

### Authentication System
```javascript
// JWT-based authentication
const token = jwt.sign(
  { userId: user._id, role: user.role },
  process.env.JWT_SECRET,
  { expiresIn: '24h' }
);
```

### File Upload System
```javascript
// Multer configuration for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
```

### Real-time Communication
```javascript
// Socket.io integration
io.on('connection', (socket) => {
  socket.on('join-room', (roomId) => {
    socket.join(roomId);
  });
  
  socket.on('send-message', (data) => {
    io.to(data.roomId).emit('new-message', data);
  });
});
```

### Rental Tracking System
```javascript
// Automatic rental completion
const checkRentalCompletion = async () => {
  const expiredRentals = await RentalRequest.find({
    status: 'active',
    endDate: { $lt: new Date() }
  });
  
  for (const rental of expiredRentals) {
    await updateRentalStatus(rental._id, 'completed');
  }
};
```

## 🗄️ Database Models

### User Model
```javascript
const userSchema = new mongoose.Schema({
  username: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['renter', 'owner', 'admin'] },
  status: { type: String, enum: ['active', 'suspended', 'pending'] },
  location: { type: String, required: true },
  socialMedia: {
    facebook: String,
    instagram: String
  },
  averageRating: { type: Number, default: 0 },
  totalRatings: { type: Number, default: 0 }
}, { timestamps: true });
```

### Product Model
```javascript
const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  category: { type: String, required: true },
  price: { type: Number, required: true },
  timePeriod: { type: String, required: true },
  location: { type: String, required: true },
  images: [{ type: String }],
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['active', 'inactive', 'rented'] },
  availability: { type: Boolean, default: true }
}, { timestamps: true });
```

### Rental Request Model
```javascript
const rentalRequestSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  renter: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'active', 'completed'] },
  totalAmount: { type: Number, required: true },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'refunded'] }
}, { timestamps: true });
```

## 🔒 Security Features

### Authentication & Authorization
- JWT token-based authentication
- Password hashing with bcrypt
- Role-based access control
- Token expiration and refresh

### Input Validation
- Request body validation
- File upload validation
- SQL injection prevention
- XSS protection

### File Upload Security
- File type validation
- File size limits
- Secure file storage
- Image processing and optimization

## 📊 Performance Optimizations

### Database Optimization
- Indexed queries
- Aggregation pipelines
- Connection pooling
- Query optimization

### Caching
- Response caching
- Session caching
- File caching

### Real-time Optimization
- Socket.io room management
- Message batching
- Connection pooling

## 🧪 Testing

### Test Scripts
```bash
# Test migration
node test-migration.js

# Test rental tracking
node test-rental-tracking.js

# Test scheduling system
node test-scheduling-system.js

# Test owner products
node test-owner-products.js
```

### Manual Testing
```bash
# Check camera status
node check-camera-status.js

# Check recent rentals
node check-recent-rentals.js

# Manually complete camera
node manually-complete-camera.js

# Run completion check
node run-completion-check.js
```

## 📦 Deployment

### Production Setup
1. **Environment Configuration**
   ```env
   NODE_ENV=production
   PORT=3000
   MONGODB_URI=mongodb://your-production-db
   JWT_SECRET=your-production-secret
   ```

2. **Build and Start**
   ```bash
   npm start
   ```

3. **Process Management**
   ```bash
   # Using PM2
   pm2 start index.js --name "rentbazaar-api"
   ```

### Docker Deployment
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 🔧 Maintenance Scripts

### Database Maintenance
- `run-migration.js` - Run database migrations
- `fix-rental-durations.js` - Fix rental duration issues
- `create-admin-user.js` - Create admin user

### Monitoring Scripts
- `check-camera-status.js` - Check camera rental status
- `check-recent-rentals.js` - Check recent rental activity
- `run-completion-check.js` - Run rental completion checks

## 📈 Monitoring & Analytics

### System Monitoring
- Server health checks
- Database connection monitoring
- API response time tracking
- Error logging and tracking

### Business Analytics
- User registration trends
- Product listing analytics
- Rental completion rates
- Revenue tracking

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions, please contact the development team or create an issue in the repository.

