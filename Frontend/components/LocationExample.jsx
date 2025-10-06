import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { getCurrentLocation, getAddressFromCoordinates } from '../services/locationService';
import LocationSelector from './LocationSelector';

const LocationExample = () => {
  const [currentLocation, setCurrentLocation] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleGetCurrentLocation = async () => {
    setLoading(true);
    try {
      const location = await getCurrentLocation();
      if (location) {
        const address = await getAddressFromCoordinates(location.lat, location.lng);
        setCurrentLocation({
          ...location,
          address: address || 'Address not available',
        });
        Alert.alert(
          'Location Retrieved',
          `Lat: ${location.lat.toFixed(6)}\nLng: ${location.lng.toFixed(6)}\nAddress: ${address || 'Not available'}`
        );
      }
    } catch (error) {
      console.error('Error getting location:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLocationSelect = (locationData) => {
    setSelectedLocation(locationData);
    Alert.alert(
      'Location Selected',
      `Lat: ${locationData.lat.toFixed(6)}\nLng: ${locationData.lng.toFixed(6)}\nAddress: ${locationData.address}`
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Location Services Example</Text>
      
      {/* Current Location Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Get Current Location</Text>
        <TouchableOpacity
          style={styles.button}
          onPress={handleGetCurrentLocation}
          disabled={loading}
        >
          <LinearGradient
            colors={['#036969', '#0b7f7f']}
            style={styles.buttonGradient}
          >
            {loading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <MaterialIcons name="my-location" size={20} color="white" />
            )}
            <Text style={styles.buttonText}>
              {loading ? 'Getting Location...' : 'Get Current Location'}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
        
        {currentLocation && (
          <View style={styles.locationInfo}>
            <Text style={styles.locationTitle}>Current Location:</Text>
            <Text style={styles.locationText}>
              {currentLocation.address}
            </Text>
            <Text style={styles.coordinatesText}>
              {currentLocation.lat.toFixed(6)}, {currentLocation.lng.toFixed(6)}
            </Text>
            <Text style={styles.accuracyText}>
              Accuracy: {currentLocation.accuracy?.toFixed(0)}m
            </Text>
          </View>
        )}
      </View>

      {/* Location Selector Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Select Location on Map</Text>
        <LocationSelector
          onLocationSelect={handleLocationSelect}
          placeholder="Tap to select location on map"
        />
        
        {selectedLocation && (
          <View style={styles.locationInfo}>
            <Text style={styles.locationTitle}>Selected Location:</Text>
            <Text style={styles.locationText}>
              {selectedLocation.address}
            </Text>
            <Text style={styles.coordinatesText}>
              {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
            </Text>
          </View>
        )}
      </View>

      {/* Usage Instructions */}
      <View style={styles.instructionsSection}>
        <Text style={styles.instructionsTitle}>How to Use:</Text>
        <Text style={styles.instructionText}>
          1. Tap "Get Current Location" to use GPS
        </Text>
        <Text style={styles.instructionText}>
          2. Tap the location selector to open map
        </Text>
        <Text style={styles.instructionText}>
          3. Tap on map to select location or use current location button
        </Text>
        <Text style={styles.instructionText}>
          4. Confirm your selection
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f0f9f9',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#036969',
    textAlign: 'center',
    marginBottom: 30,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0e3030',
    marginBottom: 15,
  },
  button: {
    borderRadius: 12,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  locationInfo: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  locationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#036969',
    marginBottom: 8,
  },
  locationText: {
    fontSize: 14,
    color: '#0e3030',
    marginBottom: 4,
  },
  coordinatesText: {
    fontSize: 12,
    color: '#666',
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  accuracyText: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
  instructionsSection: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#036969',
    marginBottom: 12,
  },
  instructionText: {
    fontSize: 14,
    color: '#0e3030',
    marginBottom: 6,
    lineHeight: 20,
  },
});

export default LocationExample;
