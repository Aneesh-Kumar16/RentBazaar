import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Modal,
  Dimensions,
  TextInput,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { getCurrentLocation, getAddressFromCoordinates } from '../services/locationService';

const { width, height } = Dimensions.get('window');

const THEME = {
  primary: '#036969',
  primaryDark: '#0b7f7f',
  secondary: '#6BAED6',
  error: '#FF4444',
  success: '#52C41A',
  background: '#f0f9f9',
};

const LocationSelector = ({
  onLocationSelect,
  initialLocation = null,
  placeholder = "Select Location",
  style = {},
  disabled = false,
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(initialLocation);
  const [selectedAddress, setSelectedAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [mapCenter, setMapCenter] = useState({ lat: 24.8607, lng: 67.0011 }); // Default to Karachi
  const [mapLoadError, setMapLoadError] = useState(false);
  const [useSimpleMap, setUseSimpleMap] = useState(false);
  const webViewRef = useRef(null);

  useEffect(() => {
    if (initialLocation) {
      setSelectedLocation(initialLocation);
      if (initialLocation.address) {
        setSelectedAddress(initialLocation.address);
      }
    }
  }, [initialLocation]);

  const handleGetCurrentLocation = async () => {
    setLoading(true);
    try {
      const location = await getCurrentLocation();
      if (location) {
        const address = await getAddressFromCoordinates(location.lat, location.lng);
        setMapCenter({ lat: location.lat, lng: location.lng });
        
        // Update map to show current location
        const jsCode = `
          map.setView([${location.lat}, ${location.lng}], 16);
          if (marker) {
            marker.setLatLng([${location.lat}, ${location.lng}]);
          } else {
            marker = L.marker([${location.lat}, ${location.lng}]).addTo(map);
          }
          marker.bindPopup('<b>Your Current Location</b><br/>${address || 'Address not available'}').openPopup();
          true;
        `;
        webViewRef.current?.injectJavaScript(jsCode);
        
        setSelectedLocation({
          lat: location.lat,
          lng: location.lng,
          address: address || 'Current Location',
        });
        setSelectedAddress(address || 'Current Location');
      }
    } catch (error) {
      console.error('Error getting current location:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMapClick = (lat, lng) => {
    setSelectedLocation({ lat, lng });
    // Get address for the selected location
    getAddressFromCoordinates(lat, lng).then(address => {
      setSelectedAddress(address || 'Selected Location');
      setSelectedLocation(prev => ({ ...prev, address: address || 'Selected Location' }));
    });
  };

  const handleConfirmLocation = () => {
    if (selectedLocation) {
      onLocationSelect(selectedLocation);
      setModalVisible(false);
    } else {
      Alert.alert('No Location Selected', 'Please select a location on the map or use your current location.');
    }
  };



  const generateMapHTML = () => {
    const initialLat = selectedLocation?.lat || mapCenter.lat;
    const initialLng = selectedLocation?.lng || mapCenter.lng;

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Location Selector</title>
          <style>
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              overflow: hidden;
              background-color: #f0f0f0;
            }
            
            #map { 
              width: 100vw; 
              height: 100vh; 
              cursor: crosshair;
              background-color: #e9ecef;
              position: relative;
            }
            
            .map-error {
              position: absolute;
              top: 50%;
              left: 50%;
              transform: translate(-50%, -50%);
              text-align: center;
              color: #666;
              font-size: 16px;
              background: white;
              padding: 20px;
              border-radius: 8px;
              box-shadow: 0 2px 8px rgba(0,0,0,0.1);
              z-index: 1000;
            }
            

          </style>
        </head>
        <body>
          <div id="map">
            <div id="error" class="map-error" style="display: none;">
              <p>Loading map...</p>
              <p>If the map doesn't appear, please check your internet connection.</p>
            </div>
          </div>
          
          <script>
            console.log('Loading map...');
            
            // Load Leaflet automatically
            var link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
            document.head.appendChild(link);
            
            var script = document.createElement('script');
            script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
            script.onload = function() {
              console.log('Leaflet loaded successfully');
              initializeMap();
            };
            script.onerror = function() {
              console.error('Failed to load Leaflet');
              document.getElementById('error').style.display = 'block';
              document.getElementById('error').innerHTML = '<p>Failed to load Leaflet library</p>';
            };
            document.head.appendChild(script);
            
            function initializeMap() {
              try {
                console.log('Initializing map...');
                
                // Check if Leaflet is loaded
                if (typeof L === 'undefined') {
                  throw new Error('Leaflet library not loaded');
                }
                
                var map = L.map('map', {
                  zoomControl: true,
                  scrollWheelZoom: true,
                  doubleClickZoom: true,
                  boxZoom: true,
                  keyboard: true,
                  dragging: true,
                  touchZoom: true
                }).setView([${initialLat}, ${initialLng}], 13);
                
                var marker = null;
                
                console.log('Map created, adding tile layer...');
                
                // Add tile layer with error handling
                var tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                  maxZoom: 19,
                  attribution: '© OpenStreetMap contributors',
                  subdomains: 'abc'
                }).addTo(map);
                
                // Handle tile layer errors
                tileLayer.on('tileerror', function(e) {
                  console.error('Tile error:', e);
                  document.getElementById('error').style.display = 'block';
                  document.getElementById('error').innerHTML = '<p>Map tiles failed to load</p><p>Please check your internet connection</p>';
                });
                
                // Handle tile layer load
                tileLayer.on('tileload', function() {
                  console.log('Tiles loaded successfully');
                  document.getElementById('error').style.display = 'none';
                });
                
                console.log('Adding initial marker...');
                
                // Add initial marker if location is selected
                if (${selectedLocation ? 'true' : 'false'}) {
                  marker = L.marker([${initialLat}, ${initialLng}]).addTo(map);
                  marker.bindPopup('<b>Selected Location</b><br/>${selectedAddress || 'Location selected'}').openPopup();
                }
                
                console.log('Setting up click handler...');
                
                // Handle map clicks
                map.on('click', function(e) {
                  var lat = e.latlng.lat;
                  var lng = e.latlng.lng;
                  
                  console.log('Map clicked at:', lat, lng);
                  
                  if (marker) {
                    marker.setLatLng([lat, lng]);
                  } else {
                    marker = L.marker([lat, lng]).addTo(map);
                  }
                  
                  marker.bindPopup('<b>Selected Location</b><br/>Lat: ' + lat.toFixed(6) + '<br/>Lng: ' + lng.toFixed(6));
                  
                  // Send coordinates to React Native
                  if (window.ReactNativeWebView) {
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                      type: 'locationSelected',
                      lat: lat,
                      lng: lng
                    }));
                  } else {
                    console.log('ReactNativeWebView not available');
                  }
                });
                
                // Add current location button functionality
                window.setCurrentLocation = function(lat, lng) {
                  console.log('Setting current location:', lat, lng);
                  map.setView([lat, lng], 16);
                  if (marker) {
                    marker.setLatLng([lat, lng]);
                  } else {
                    marker = L.marker([lat, lng]).addTo(map);
                  }
                };
                
                console.log('Map initialization complete');
                
              } catch (error) {
                console.error('Map initialization error:', error);
                document.getElementById('error').style.display = 'block';
                document.getElementById('error').innerHTML = '<p>Failed to load map</p><p>Error: ' + error.message + '</p>';
              }
            }
          </script>
        </body>
      </html>
    `;
  };

  const handleWebViewMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'locationSelected') {
        handleMapClick(data.lat, data.lng);
      }
    } catch (error) {
      console.error('Error parsing WebView message:', error);
    }
  };

  return (
    <View style={[styles.container, style]}>
      <TouchableOpacity
        style={[styles.selectorButton, disabled && styles.disabledButton]}
        onPress={() => !disabled && setModalVisible(true)}
        disabled={disabled}
        activeOpacity={0.7}
      >
        <View style={styles.selectorContent}>
          <Ionicons 
            name="location" 
            size={20} 
            color={selectedLocation ? THEME.primary : '#7fb3b3'} 
            style={styles.selectorIcon}
          />
          <View style={styles.selectorTextContainer}>
            <Text style={[
              styles.selectorText,
              selectedLocation && styles.selectorTextSelected
            ]}>
              {selectedLocation ? selectedAddress : placeholder}
            </Text>
            {selectedLocation && (
              <Text style={styles.selectorSubText}>
                {selectedLocation.lat.toFixed(4)}, {selectedLocation.lng.toFixed(4)}
              </Text>
            )}
          </View>
          <MaterialIcons 
            name="edit-location" 
            size={20} 
            color={selectedLocation ? THEME.primary : '#7fb3b3'} 
          />
        </View>
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <LinearGradient
            colors={[THEME.primary, THEME.primaryDark]}
            style={styles.modalHeader}
          >
            <View style={styles.modalHeaderContent}>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={styles.closeButton}
              >
                <MaterialIcons name="close" size={24} color="white" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Select Location</Text>
              <TouchableOpacity
                onPress={handleConfirmLocation}
                style={styles.confirmButton}
                disabled={!selectedLocation}
              >
                <Text style={[
                  styles.confirmButtonText,
                  !selectedLocation && styles.confirmButtonTextDisabled
                ]}>
                  Confirm
                </Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>

          <View style={styles.searchContainer}>
            <TouchableOpacity
              style={styles.currentLocationButton}
              onPress={handleGetCurrentLocation}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <MaterialIcons name="my-location" size={20} color="white" />
              )}
              <Text style={styles.currentLocationText}>Use Current Location</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.mapContainer}>
            {mapLoadError ? (
              <View style={styles.mapErrorContainer}>
                <MaterialIcons name="map" size={48} color="#ccc" />
                <Text style={styles.mapErrorTitle}>Map Not Available</Text>
                <Text style={styles.mapErrorText}>
                  The interactive map couldn't be loaded. You can still use the current location button or enter your location manually.
                </Text>
                <TouchableOpacity
                  style={styles.retryButton}
                  onPress={() => setMapLoadError(false)}
                >
                  <Text style={styles.retryButtonText}>Retry Map</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.retryButton, { marginTop: 12, backgroundColor: '#6c757d' }]}
                  onPress={() => setUseSimpleMap(true)}
                >
                  <Text style={styles.retryButtonText}>Use Simple Map</Text>
                </TouchableOpacity>
              </View>
            ) : useSimpleMap ? (
              <View style={styles.simpleMapContainer}>
                <View style={styles.simpleMapHeader}>
                  <Text style={styles.simpleMapTitle}>Simple Location Selector</Text>
                  <Text style={styles.simpleMapSubtitle}>
                    Tap anywhere on the grid to select a location
                  </Text>
                </View>
                <View style={styles.simpleMapGrid}>
                  {Array.from({ length: 25 }, (_, index) => (
                    <TouchableOpacity
                      key={index}
                      style={styles.gridCell}
                      onPress={() => {
                        // Generate approximate coordinates based on grid position
                        const row = Math.floor(index / 5);
                        const col = index % 5;
                        const lat = mapCenter.lat + (row - 2) * 0.01;
                        const lng = mapCenter.lng + (col - 2) * 0.01;
                        
                        setSelectedLocation({ lat, lng });
                        getAddressFromCoordinates(lat, lng).then(address => {
                          setSelectedAddress(address || 'Selected Location');
                          setSelectedLocation(prev => ({ ...prev, address: address || 'Selected Location' }));
                        });
                      }}
                    />
                  ))}
                </View>
                <View style={styles.simpleMapInfo}>
                  <Text style={styles.simpleMapInfoText}>
                    Center: {mapCenter.lat.toFixed(4)}, {mapCenter.lng.toFixed(4)}
                  </Text>
                  <Text style={styles.simpleMapInfoText}>
                    Grid covers approximately 0.05° × 0.05° area
                  </Text>
                  <TouchableOpacity
                    style={[styles.retryButton, { marginTop: 16 }]}
                    onPress={() => setUseSimpleMap(false)}
                  >
                    <Text style={styles.retryButtonText}>Try Interactive Map Again</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <WebView
                ref={webViewRef}
                originWhitelist={["*"]}
                source={{ html: generateMapHTML() }}
                style={styles.map}
                onMessage={handleWebViewMessage}
                javaScriptEnabled={true}
                domStorageEnabled={true}
                startInLoadingState={true}
                allowsInlineMediaPlayback={true}
                mediaPlaybackRequiresUserAction={false}
                onError={(syntheticEvent) => {
                  const { nativeEvent } = syntheticEvent;
                  console.log('WebView error: ', nativeEvent);
                  setMapLoadError(true);
                }}
                onHttpError={(syntheticEvent) => {
                  const { nativeEvent } = syntheticEvent;
                  console.log('WebView HTTP error: ', nativeEvent);
                  setMapLoadError(true);
                }}
                onLoadStart={() => console.log('WebView loading started')}
                onLoadEnd={() => {
                  console.log('WebView loading ended');
                  // Give the map a moment to initialize, then check if it's working
                  setTimeout(() => {
                    if (webViewRef.current) {
                      webViewRef.current.injectJavaScript(`
                        if (typeof map !== 'undefined' && map) {
                          console.log('Map is working correctly');
                          true;
                        } else {
                          console.log('Map failed to initialize');
                          false;
                        }
                      `);
                    }
                  }, 2000);
                }}
                renderLoading={() => (
                  <View style={styles.mapLoadingContainer}>
                    <ActivityIndicator size="large" color={THEME.primary} />
                    <Text style={styles.mapLoadingText}>Loading map...</Text>
                  </View>
                )}
              />
            )}
          </View>

          <View style={styles.instructionsContainer}>
            <MaterialIcons name="info" size={16} color={THEME.primary} />
            <Text style={styles.instructionsText}>
              Tap on the map to select a location, or use the current location button
            </Text>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  selectorButton: {
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  disabledButton: {
    backgroundColor: '#f5f5f5',
    borderColor: '#e0e0e0',
  },
  selectorContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectorIcon: {
    marginRight: 12,
  },
  selectorTextContainer: {
    flex: 1,
  },
  selectorText: {
    fontSize: 16,
    color: '#7fb3b3',
    fontWeight: '500',
  },
  selectorTextSelected: {
    color: THEME.primary,
    fontWeight: '600',
  },
  selectorSubText: {
    fontSize: 12,
    color: '#7fb3b3',
    marginTop: 2,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'white',
  },
  modalHeader: {
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 20,
  },
  modalHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeButton: {
    padding: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  confirmButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  confirmButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  confirmButtonTextDisabled: {
    color: 'rgba(255, 255, 255, 0.5)',
  },
  searchContainer: {
    padding: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    alignItems: 'center',
  },
  currentLocationButton: {
    backgroundColor: THEME.primary,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  currentLocationText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  mapLoadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  mapLoadingText: {
    marginTop: 12,
    fontSize: 16,
    color: THEME.primary,
    fontWeight: '500',
  },
  instructionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  instructionsText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  
  // Map error styles
  mapErrorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 20,
  },
  mapErrorTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
    marginBottom: 8,
  },
  mapErrorText: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: THEME.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  
  // Simple map styles
  simpleMapContainer: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    padding: 16,
  },
  simpleMapHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  simpleMapTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#036969',
    marginBottom: 8,
  },
  simpleMapSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  simpleMapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginBottom: 20,
  },
  gridCell: {
    width: 60,
    height: 60,
    backgroundColor: '#e9ecef',
    borderWidth: 1,
    borderColor: '#dee2e6',
    margin: 2,
    borderRadius: 8,
  },
  simpleMapInfo: {
    alignItems: 'center',
  },
  simpleMapInfoText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginBottom: 4,
  },
});

export default LocationSelector;
