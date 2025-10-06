# RentBazaar Frontend (React Native)

## Overview
The RentBazaar Frontend is a React Native mobile application built with Expo that provides a comprehensive rental marketplace platform. Users can rent electronics, furniture, appliances, and other items from local owners, or list their own items for rent.

## 🚀 Key Features

### User Management
- **User Registration & Authentication**
  - Multi-step registration with profile verification
  - CNIC verification with image upload
  - Social media profile linking (Facebook/Instagram)
  - Location-based registration
  - Role-based access (Renter/Owner)

- **Profile Management**
  - Personal profile editing
  - Password change functionality
  - Profile picture and CNIC management
  - Social media links management

### Product Management
- **Product Listing**
  - Add new products with images
  - Category-based organization
  - Location-based product placement
  - Price and rental period configuration
  - Product description and details

- **Product Discovery**
  - Advanced search and filtering
  - Category-based browsing
  - Location-based filtering
  - Distance-based search
  - Product favorites system

### Rental System
- **Rental Requests**
  - Send rental requests to owners
  - Track request status
  - Rental period selection
  - Request management for both renters and owners

- **Rental Tracking**
  - Real-time rental status tracking
  - Rental duration monitoring
  - Automatic completion detection
  - Rental history management

### Communication
- **Real-time Chat**
  - Socket.io based messaging
  - Chat between renters and owners
  - Message history
  - Real-time notifications

### Rating & Review System
- **User Rating**
  - Rate users after rental completion
  - View user ratings and reviews
  - Rating-based user trust system

### Payment System
- **Payment Submission**
  - Payment proof upload
  - Payment status tracking
  - Transaction history

### Location Services
- **Location Features**
  - GPS-based location detection
  - Location-based product filtering
  - Distance calculation
  - City-based filtering

## 📱 App Structure

### Main Screens

#### Authentication Screens
- `LoginScreen.jsx` - User login with email/password
- `Registration.jsx` - Multi-step user registration
- `ChangePasswordScreen.jsx` - Password change functionality

#### Dashboard Screens
- `(renter)/RenterDashboard.jsx` - Main dashboard for renters
- `(ownertabs)/OwnerDashboard.jsx` - Main dashboard for owners

#### Product Screens
- `AddProductScreen.jsx` - Add new products for rent
- `EditProductScreen.jsx` - Edit existing products
- `RenterProductDetailsScreen.jsx` - Product details for renters
- `OwnerProductDetailsScreen.jsx` - Product details for owners

#### Request Management
- `(renter)/RenterRequests.jsx` - Renter's rental requests
- `(ownertabs)/OwnerRequests.jsx` - Owner's rental requests

#### Communication
- `ChatConversationScreen.jsx` - Individual chat conversations
- `(renter)/ChatScreen.jsx` - Renter's chat interface
- `(ownertabs)/OwnerChatScreen.jsx` - Owner's chat interface

#### Profile & Settings
- `ProfileScreen.jsx` - User profile management
- `EditProfileScreen.jsx` - Edit user profile
- `PaymentSubmissionScreen.jsx` - Submit payment proofs

#### Rental Tracking
- `(renter)/RentalTrackingScreen.jsx` - Renter's rental tracking
- `(ownertabs)/RentalTrackingScreen.jsx` - Owner's rental tracking

### Components

#### UI Components
- `ThemedText.tsx` - Themed text component
- `ThemedView.tsx` - Themed view component
- `Collapsible.tsx` - Collapsible content component
- `ExternalLink.tsx` - External link component
- `HapticTab.tsx` - Haptic feedback tab component
- `HelloWave.tsx` - Animated wave component
- `ParallaxScrollView.tsx` - Parallax scroll view

#### Feature Components
- `LocationSelector.jsx` - Location selection component
- `LocationExample.jsx` - Location services example
- `RatingBanner.jsx` - Rating display banner
- `RatingPrompt.jsx` - Rating prompt component
- `StartChatButton.jsx` - Chat initiation button

#### UI Library Components
- `ui/IconSymbol.tsx` - Icon symbol component
- `ui/TabBarBackground.tsx` - Tab bar background

### Context & State Management
- `context/MyContext.jsx` - Global app state management
  - User role management
  - Authentication state
  - App-wide data sharing

## 🛠 Technology Stack

### Core Technologies
- **React Native** - Mobile app framework
- **Expo** - Development platform and tools
- **Expo Router** - File-based routing system
- **React Navigation** - Navigation library

### Key Dependencies
- **@expo/vector-icons** - Icon library
- **expo-image-picker** - Image selection and capture
- **expo-location** - Location services
- **expo-linear-gradient** - Gradient backgrounds
- **@react-native-async-storage/async-storage** - Local storage
- **socket.io-client** - Real-time communication
- **@react-native-community/datetimepicker** - Date/time picker

### Development Tools
- **TypeScript** - Type safety
- **Jest** - Testing framework
- **ESLint** - Code linting

## 📁 File Structure

```
Frontend/
├── app/                          # Main app screens
│   ├── (ownertabs)/             # Owner-specific screens
│   │   ├── _layout.jsx          # Owner tab layout
│   │   ├── OwnerDashboard.jsx   # Owner dashboard
│   │   ├── OwnerRequests.jsx    # Owner requests
│   │   ├── OwnerChatScreen.jsx  # Owner chat
│   │   └── RentalTrackingScreen.jsx
│   ├── (renter)/                # Renter-specific screens
│   │   ├── _layout.jsx          # Renter tab layout
│   │   ├── RenterDashboard.jsx  # Renter dashboard
│   │   ├── RenterRequests.jsx   # Renter requests
│   │   ├── ChatScreen.jsx       # Renter chat
│   │   └── RentalTrackingScreen.jsx
│   ├── context/                 # Context providers
│   │   └── MyContext.jsx        # Global state management
│   ├── _layout.jsx              # Root layout
│   ├── index.jsx                # App entry point
│   ├── LoginScreen.jsx          # Authentication
│   ├── Registration.jsx         # User registration
│   ├── ProfileScreen.jsx        # User profile
│   ├── AddProductScreen.jsx     # Product management
│   ├── ChatConversationScreen.jsx # Chat functionality
│   └── ...                      # Other screens
├── components/                   # Reusable components
│   ├── ui/                      # UI library components
│   ├── LocationSelector.jsx     # Location features
│   ├── RatingBanner.jsx         # Rating system
│   ├── StartChatButton.jsx      # Chat features
│   └── ...                      # Other components
├── services/                     # API services
├── assets/                       # Static assets
│   ├── images/                  # Image assets
│   └── fonts/                   # Font files
├── constants/                    # App constants
├── hooks/                        # Custom hooks
└── package.json                  # Dependencies
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Expo CLI
- Android Studio (for Android development)
- Xcode (for iOS development, macOS only)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Start the development server**
   ```bash
   npm start
   # or
   expo start
   ```

4. **Run on device/emulator**
   ```bash
   # Android
   npm run android
   
   # iOS
   npm run ios
   
   # Web
   npm run web
   ```

### Environment Configuration

The app connects to the backend API. Make sure to update the API URL in the relevant service files to match your backend server.

## 🔧 Key Features Implementation

### Authentication Flow
1. User registration with multi-step verification
2. CNIC and profile image upload
3. Location-based registration
4. Social media profile linking
5. Role selection (Renter/Owner)

### Product Management
1. Image capture/selection using expo-image-picker
2. Location-based product placement
3. Category-based organization
4. Price and rental period configuration

### Real-time Communication
1. Socket.io integration for chat
2. Real-time message delivery
3. Chat history persistence
4. Notification system

### Location Services
1. GPS-based location detection
2. Distance calculation between users
3. Location-based product filtering
4. City-based search functionality

### Rating System
1. Post-rental rating prompts
2. User rating display
3. Rating-based trust system
4. Review management

## 📱 User Roles

### Renter
- Browse and search products
- Send rental requests
- Chat with owners
- Track rental status
- Rate owners after rental
- Manage rental history

### Owner
- List products for rent
- Manage rental requests
- Chat with renters
- Track rental status
- Rate renters after rental
- Manage product listings

## 🔒 Security Features

- JWT-based authentication
- Secure image upload
- Input validation
- Role-based access control
- Secure API communication

## 📊 Performance Optimizations

- Image optimization
- Lazy loading
- Efficient state management
- Memory management
- Network optimization

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test -- --watchAll
```

## 📦 Building for Production

```bash
# Build for Android
expo build:android

# Build for iOS
expo build:ios

# Build for web
expo build:web
```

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