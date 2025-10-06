# Location Services Implementation for Rent Bazaar

This document explains the implementation of location services using Expo Location API for the Rent Bazaar app.

## Features Implemented

### 1. Location Services (`services/locationService.js`)
- **Permission Management**: Request location permissions using Expo Location API
- **Current Location**: Get user's current GPS location with high accuracy
- **Reverse Geocoding**: Convert coordinates to readable addresses
- **Forward Geocoding**: Convert addresses to coordinates
- **Location Watching**: Real-time location updates
- **Distance Calculation**: Calculate distance between two coordinates
- **Error Handling**: Comprehensive error handling with user-friendly alerts

### 2. Location Selector Component (`components/LocationSelector.jsx`)
- **Interactive Map**: WebView-based map using Leaflet.js
- **Current Location Button**: Quick access to GPS location
- **Map Pin Selection**: Tap to select location on map
- **Address Display**: Shows selected address and coordinates
- **Fallback Input**: Manual text input as backup
- **Modal Interface**: Full-screen map selection experience

### 3. Integration Updates
- **User Registration**: Updated to use map-based location selection
- **Product Addition**: Updated to use map-based location selection
- **Product Editing**: Updated to use map-based location selection
- **Backend Models**: Added latitude/longitude fields to User and Product models
- **API Controllers**: Updated to handle coordinate data

## Installation

### 1. Install Dependencies
```bash
cd Frontend
npm install expo-location@~18.1.0
```

### 2. Update app.json (if needed)
Add location permissions to your `app.json`:
```json
{
  "expo": {
    "permissions": [
      "ACCESS_FINE_LOCATION",
      "ACCESS_COARSE_LOCATION"
    ]
  }
}
```

## Usage Examples

### Basic Location Service Usage

```javascript
import { getCurrentLocation, getAddressFromCoordinates } from '../services/locationService';

// Get current location
const location = await getCurrentLocation();
if (location) {
  console.log('Coordinates:', location.lat, location.lng);
  console.log('Accuracy:', location.accuracy);
  console.log('Timestamp:', location.timestamp);
}

// Get address from coordinates
const address = await getAddressFromCoordinates(location.lat, location.lng);
console.log('Address:', address);
```

### Location Selector Component Usage

```javascript
import LocationSelector from '../components/LocationSelector';

const MyComponent = () => {
  const [selectedLocation, setSelectedLocation] = useState(null);

  const handleLocationSelect = (locationData) => {
    setSelectedLocation(locationData);
    console.log('Selected:', locationData);
    // locationData contains: { lat, lng, address }
  };

  return (
    <LocationSelector
      onLocationSelect={handleLocationSelect}
      placeholder="Select your location"
      initialLocation={selectedLocation}
    />
  );
};
```

### Form Integration

```javascript
// In your form submission
const handleSubmit = async () => {
  const formData = new FormData();
  
  // Use selected location if available, otherwise fall back to text input
  const finalLocation = selectedLocation?.address || location.trim();
  formData.append('location', finalLocation);
  
  // Also send coordinates if available
  if (selectedLocation) {
    formData.append('latitude', selectedLocation.lat.toString());
    formData.append('longitude', selectedLocation.lng.toString());
  }
  
  // Submit form...
};
```

## API Reference

### Location Service Functions

#### `requestLocationPermission()`
Requests location permissions from the user.
- **Returns**: `Promise<boolean>` - true if permission granted

#### `getCurrentLocation(options?)`
Gets the user's current location.
- **Parameters**: 
  - `options.timeout` (number): Timeout in milliseconds (default: 20000)
  - `options.accuracy` (Location.Accuracy): Location accuracy (default: High)
- **Returns**: `Promise<Object|null>` - Location object with lat, lng, accuracy, timestamp

#### `getAddressFromCoordinates(latitude, longitude)`
Converts coordinates to readable address.
- **Parameters**: latitude (number), longitude (number)
- **Returns**: `Promise<string|null>` - Formatted address string

#### `getCoordinatesFromAddress(address)`
Converts address to coordinates.
- **Parameters**: address (string)
- **Returns**: `Promise<Object|null>` - Object with lat, lng properties

#### `watchLocation(callback, options?)`
Watches user's location for real-time updates.
- **Parameters**: 
  - `callback` (Function): Function to receive location updates
  - `options` (Object): Watch options
- **Returns**: `Promise<Object>` - Subscription object

#### `calculateDistance(lat1, lng1, lat2, lng2)`
Calculates distance between two coordinates.
- **Parameters**: Two sets of latitude/longitude coordinates
- **Returns**: `number` - Distance in kilometers

### Location Selector Props

#### `onLocationSelect` (required)
Callback function called when location is selected.
- **Parameters**: `locationData` (Object) - Contains lat, lng, address

#### `initialLocation` (optional)
Initial location to display.
- **Type**: Object with lat, lng, address properties

#### `placeholder` (optional)
Placeholder text for the selector.
- **Type**: string
- **Default**: "Select Location"

#### `style` (optional)
Custom styles for the selector.
- **Type**: StyleSheet object

#### `disabled` (optional)
Whether the selector is disabled.
- **Type**: boolean
- **Default**: false

## Error Handling

The location services include comprehensive error handling:

- **Permission Denied**: Shows alert with option to open settings
- **Location Timeout**: Informs user to check location services
- **Location Unavailable**: Handles temporary unavailability
- **Network Errors**: Graceful fallback for network issues

## Backend Integration

### Database Schema Updates

#### User Model
```javascript
{
  location: String,        // Human-readable address
  latitude: Number,        // GPS latitude (optional)
  longitude: Number,       // GPS longitude (optional)
}
```

#### Product Model
```javascript
{
  location: String,        // Human-readable address
  latitude: Number,        // GPS latitude (optional)
  longitude: Number,       // GPS longitude (optional)
}
```

### API Endpoints

The following endpoints now accept latitude and longitude parameters:
- `POST /api/auth/register`
- `POST /api/products/create`
- `PUT /api/products/:productId`

## Testing

Use the `LocationExample` component to test location services:

```javascript
import LocationExample from '../components/LocationExample';

// Add to your app for testing
<LocationExample />
```

## Troubleshooting

### Common Issues

1. **Location Permission Denied**
   - Check if location permissions are granted in device settings
   - Ensure the app has proper permission configuration

2. **Location Timeout**
   - Check if location services are enabled
   - Ensure device has GPS signal
   - Try increasing timeout value

3. **Map Not Loading**
   - Check internet connection
   - Ensure WebView is properly configured
   - Verify Leaflet.js CDN is accessible

4. **Address Not Found**
   - Some remote locations may not have address data
   - Fallback to manual text input is available

### Debug Mode

Enable debug logging by checking console output:
```javascript
// Location service calls will log to console
console.log("Got position:", location);
```

## Future Enhancements

1. **Offline Maps**: Implement offline map support
2. **Location History**: Save recent locations
3. **Geofencing**: Set up location-based notifications
4. **Route Planning**: Add navigation features
5. **Location Sharing**: Share locations between users

## Support

For issues or questions regarding location services implementation, refer to:
- [Expo Location Documentation](https://docs.expo.dev/versions/latest/sdk/location/)
- [Leaflet.js Documentation](https://leafletjs.com/)
- [React Native WebView Documentation](https://github.com/react-native-webview/react-native-webview)
