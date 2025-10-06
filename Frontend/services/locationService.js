import * as Location from 'expo-location';
import { Alert, Linking } from 'react-native';

/**
 * Request location permissions using Expo Location API
 * @returns {Promise<boolean>} - Returns true if permission granted, false otherwise
 */
export const requestLocationPermission = async () => {
  try {
    // Request foreground location permission
    const { status } = await Location.requestForegroundPermissionsAsync();
    
    if (status !== 'granted') {
      // Show alert to guide user to settings
      Alert.alert(
        'Location Permission Required',
        'This app needs location access to function properly. Please enable location permissions in Settings.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() }
        ]
      );
      return false;
    }

    return true;
  } catch (err) {
    console.warn("Permission request error:", err);
    return false;
  }
};

/**
 * Get current location using Expo Location API
 * @param {Object} options - Location options
 * @param {number} options.timeout - Timeout in milliseconds (default: 20000)
 * @param {number} options.accuracy - Location accuracy (default: Location.Accuracy.High)
 * @returns {Promise<Object|null>} - Returns location object or null if failed
 */
export const getCurrentLocation = async (options = {}) => {
  const {
    timeout = 20000,
    accuracy = Location.Accuracy.High
  } = options;

  try {
    const hasLocationPermission = await requestLocationPermission();
    if (!hasLocationPermission) {
      console.warn("Location permission denied");
      return null;
    }

    // Check if location services are enabled
    const isLocationEnabled = await Location.hasServicesEnabledAsync();
    if (!isLocationEnabled) {
      Alert.alert(
        'Location Services Disabled',
        'Please enable location services in your device settings and try again.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() }
        ]
      );
      return null;
    }

    // Get current position with timeout
    const location = await Location.getCurrentPositionAsync({
      accuracy,
      timeInterval: 1000,
    });

    console.log("Got position:", location);
    
    return {
      lat: location.coords.latitude,
      lng: location.coords.longitude,
      accuracy: location.coords.accuracy,
      timestamp: location.timestamp,
    };

  } catch (error) {
    console.warn("Location error:", error);
    
    // Handle different error types
    if (error.message?.includes('denied') || error.message?.includes('permission')) {
      Alert.alert(
        'Location Access Denied',
        'Location access is required to create location-based content. Please enable location permissions in Settings.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() }
        ]
      );
    } else if (error.message?.includes('timeout') || error.code === 'TIMEOUT') {
      Alert.alert(
        'Location Timeout',
        'Unable to get your location. Please make sure location services are enabled and try again.'
      );
    } else if (error.message?.includes('unavailable') || error.code === 'UNAVAILABLE') {
      Alert.alert(
        'Location Services Unavailable',
        'Location services are currently unavailable. Please try again later.'
      );
    } else {
      Alert.alert(
        'Location Error',
        'Unable to get your current location. Please try again.'
      );
    }
    
    return null;
  }
};

/**
 * Get address from coordinates using reverse geocoding
 * @param {number} latitude - Latitude coordinate
 * @param {number} longitude - Longitude coordinate
 * @returns {Promise<string|null>} - Returns formatted address or null if failed
 */
export const getAddressFromCoordinates = async (latitude, longitude) => {
  try {
    const addresses = await Location.reverseGeocodeAsync({
      latitude,
      longitude,
    });

    if (addresses && addresses.length > 0) {
      const address = addresses[0];
      const addressParts = [];
      
      if (address.street) addressParts.push(address.street);
      if (address.city) addressParts.push(address.city);
      if (address.region) addressParts.push(address.region);
      if (address.country) addressParts.push(address.country);
      
      return addressParts.join(', ');
    }
    
    return null;
  } catch (error) {
    console.warn("Reverse geocoding error:", error);
    return null;
  }
};

/**
 * Get coordinates from address using forward geocoding
 * @param {string} address - Address string
 * @returns {Promise<Object|null>} - Returns coordinates object or null if failed
 */
export const getCoordinatesFromAddress = async (address) => {
  try {
    const locations = await Location.geocodeAsync(address);
    
    if (locations && locations.length > 0) {
      const location = locations[0];
      return {
        lat: location.latitude,
        lng: location.longitude,
      };
    }
    
    return null;
  } catch (error) {
    console.warn("Forward geocoding error:", error);
    return null;
  }
};

/**
 * Watch user's location for real-time updates
 * @param {Function} callback - Callback function to receive location updates
 * @param {Object} options - Watch options
 * @returns {Promise<Object>} - Returns subscription object
 */
export const watchLocation = async (callback, options = {}) => {
  const {
    accuracy = Location.Accuracy.High,
    timeInterval = 1000,
    distanceInterval = 10
  } = options;

  try {
    const hasPermission = await requestLocationPermission();
    if (!hasPermission) {
      throw new Error('Location permission denied');
    }

    const subscription = await Location.watchPositionAsync(
      {
        accuracy,
        timeInterval,
        distanceInterval,
      },
      (location) => {
        callback({
          lat: location.coords.latitude,
          lng: location.coords.longitude,
          accuracy: location.coords.accuracy,
          timestamp: location.timestamp,
        });
      }
    );

    return subscription;
  } catch (error) {
    console.warn("Watch location error:", error);
    throw error;
  }
};

/**
 * Calculate distance between two coordinates in kilometers
 * @param {number} lat1 - First latitude
 * @param {number} lng1 - First longitude
 * @param {number} lat2 - Second latitude
 * @param {number} lng2 - Second longitude
 * @returns {number} - Distance in kilometers
 */
export const calculateDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371; // Radius of the Earth in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  const distance = R * c;
  return distance;
};
