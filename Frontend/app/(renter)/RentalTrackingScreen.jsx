import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Platform,
  Image,
} from 'react-native';
import { useRouter, useNavigation } from 'expo-router';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import rentalTrackingService from '../../services/rentalTrackingService';
import { useMyContext } from '../context/MyContext';

// Helper function to construct proper image URL
const getImageUrl = (imagePath) => {
  if (!imagePath) return null;
  if (imagePath.startsWith('http')) return imagePath;
  return `http://172.16.182.244:3000/uploads/${imagePath}`;
};

const RentalTrackingScreen = () => {
  const router = useRouter();
  const navigation = useNavigation();
  const { currentRole } = useMyContext();
  const [activeRentals, setActiveRentals] = useState([]);
  const [completedRentals, setCompletedRentals] = useState([]);
  const [scheduledRentals, setScheduledRentals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState('active');
  const [userRole, setUserRole] = useState(null);

  useEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  useEffect(() => {
    // Only load data if user is authenticated
    const checkAuthAndLoad = async () => {
      const token = await AsyncStorage.getItem('token');
      if (token) {
        loadRentalData();
      } else {
        console.log('No authentication token found on component mount, skipping data load');
      }
    };
    
    checkAuthAndLoad();
  }, []);

  useEffect(() => {
    detectUserRole();
  }, []);

  // Reload rental data when role changes
  useEffect(() => {
    if (currentRole) {
      // Only reload if user is still authenticated
      const checkAuthAndReload = async () => {
        const token = await AsyncStorage.getItem('token');
        if (token) {
          console.log('Role changed, reloading rental data for role:', currentRole);
          loadRentalData();
        } else {
          console.log('Role changed but no token found, skipping reload');
        }
      };
      
      checkAuthAndReload();
    }
  }, [currentRole]);

  const detectUserRole = async () => {
    try {
      // In renter's RentalTrackingScreen, always set role to 'renter'
      setUserRole('renter');
      console.log('Current user role: renter');
    } catch (error) {
      console.error('Error detecting user role:', error);
    }
  };

  const loadRentalData = async () => {
    try {
      setLoading(true);
      
      // Check if user is still authenticated
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        console.log('No authentication token found, skipping data load');
        setActiveRentals([]);
        setCompletedRentals([]);
        setScheduledRentals([]);
        return;
      }
      
      // Pass the current role to filter rental requests appropriately
      const roleParam = currentRole || 'renter'; // Default to renter if no role set
      console.log('=== RENTAL TRACKING SCREEN DEBUG ===');
      console.log('Current role from context:', currentRole);
      console.log('Role parameter being sent:', roleParam);
      
      const rentalRequests = await rentalTrackingService.getRentalRequests(roleParam);
      
      console.log('=== FULL API RESPONSE ===');
      console.log('All rental requests:', JSON.stringify(rentalRequests, null, 2));
      console.log('Number of rental requests:', rentalRequests.length);
      
      // Debug: Check for scheduled rentals specifically
      const scheduledRentals = rentalRequests.filter(rental => rental.isScheduled);
      console.log('=== SCHEDULED RENTALS DEBUG ===');
      console.log('Scheduled rentals found:', scheduledRentals.length);
      scheduledRentals.forEach((rental, index) => {
        console.log(`Scheduled rental ${index + 1}:`, {
          id: rental._id,
          status: rental.status,
          isScheduled: rental.isScheduled,
          scheduledStartDate: rental.scheduledStartDate,
          scheduledEndDate: rental.scheduledEndDate,
          productName: rental.productName
        });
      });
      
      if (rentalRequests.length > 0) {
        console.log('=== FIRST RENTAL REQUEST STRUCTURE ===');
        console.log('Keys:', Object.keys(rentalRequests[0]));
        console.log('First item:', rentalRequests[0]);
      }
      
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Reset time to start of day for accurate comparison
      
      const active = rentalRequests.filter(rental => {
        console.log('=== ACTIVE FILTER DEBUG ===');
        console.log('Checking rental:', {
          id: rental._id,
          productName: rental.productName,
          isScheduled: rental.isScheduled,
          status: rental.status,
          scheduledStartDate: rental.scheduledStartDate,
          scheduledEndDate: rental.scheduledEndDate
        });
        
        // Include immediate rentals (not scheduled) that are active only
        if (!rental.isScheduled && rental.status === 'active') {
          console.log('✓ Included as immediate rental');
          return true;
        }
        
        // Include scheduled rentals that are active (have been activated by the system)
        if (rental.isScheduled && rental.status === 'active') {
          console.log('✓ Included as active scheduled rental');
          return true;
        }
        
        // Scheduled rentals with accepted status should not be in Active section
        // Only rentals with 'active' status should be in Active section
        
        console.log('✗ Excluded - does not meet any criteria');
        return false;
      });
      
      const completed = rentalRequests.filter(rental => rental.status === 'completed');
      
      const scheduled = rentalRequests.filter(rental => {
        // Show scheduled rentals that haven't started yet
        if (rental.isScheduled && rental.status === 'accepted' && rental.scheduledStartDate) {
          const startDate = new Date(rental.scheduledStartDate);
          startDate.setHours(0, 0, 0, 0);
          return startDate > today;
        }
        return false;
      });
      
      console.log('Active rentals:', active);
      console.log('Completed rentals:', completed);
      console.log('Scheduled rentals (accepted only):', scheduled);
      console.log('Active count:', active.length);
      console.log('Completed count:', completed.length);
      console.log('Scheduled count (accepted only):', scheduled.length);
      
      setActiveRentals(active);
      setCompletedRentals(completed);
      setScheduledRentals(scheduled);
    } catch (error) {
      console.error('Error loading rental data:', error);
      // Don't show alert for authentication errors after logout
      if (error.message && error.message.includes('401')) {
        console.log('Authentication error, user likely logged out');
        setActiveRentals([]);
        setCompletedRentals([]);
        setScheduledRentals([]);
      } else {
        Alert.alert('Error', 'Failed to load rental data');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };


  const onRefresh = async () => {
    // Check if user is still authenticated before refreshing
    const token = await AsyncStorage.getItem('token');
    if (!token) {
      console.log('No authentication token found, skipping refresh');
      setRefreshing(false);
      return;
    }
    
    setRefreshing(true);
    loadRentalData();
  };

  const handleCancelScheduledRental = async (rentalId) => {
    // Check if user is still authenticated
    const token = await AsyncStorage.getItem('token');
    if (!token) {
      console.log('No authentication token found, cannot cancel rental');
      Alert.alert('Authentication Error', 'Please log in to perform this action');
      return;
    }
    
    Alert.alert(
      'Confirm Cancellation',
      'Are you sure you want to cancel this scheduled rental request?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            try {
              setLoading(true);
              
              // Get the renterID from AsyncStorage for authorization
              const renterID = await AsyncStorage.getItem('userId');
              console.log('Renter ID for cancellation:', renterID);
              
              const result = await rentalTrackingService.deleteRentalRequest(rentalId, renterID);
              console.log('Cancellation result:', result);
              if (result.message) {
                Alert.alert('Success', 'Scheduled rental request cancelled successfully!');
                loadRentalData(); // Refresh data to show updated status
              } else {
                Alert.alert('Error', `Failed to cancel rental request: ${result.message || 'Unknown error'}`);
              }
            } catch (error) {
              console.error('Error cancelling rental request:', error);
              Alert.alert('Error', `Failed to cancel rental request: ${error.message}`);
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };


  const renderRentalItem = ({ item }) => {
    console.log('=== RENTAL ITEM DEBUG ===');
    console.log('Item:', item);
    console.log('Item keys:', Object.keys(item));
    console.log('Status:', item.status);
    console.log('StartDate:', item.startDate);
    console.log('EndDate:', item.endDate);
    console.log('RentalDuration:', item.rentalDuration);
    console.log('StartDate type:', typeof item.startDate);
    console.log('EndDate type:', typeof item.endDate);
    console.log('RentalDuration type:', typeof item.rentalDuration);
    console.log('Price fields:', {
      totalPrice: item.dailyPrice || item.price || item.productPrice,
      scheduledDuration: item.scheduledDuration,
      rentalDuration: item.rentalDuration,
      pricePerDay: item.dailyPrice || item.price || item.productPrice ? 
        ((item.dailyPrice || item.price || item.productPrice) / (item.scheduledDuration || item.rentalDuration || 1)).toFixed(2) : 'N/A'
    });
    
    // Test if the service is working
    console.log('Service test:', rentalTrackingService);
    console.log('Service methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(rentalTrackingService)));
    
    const remainingTime = rentalTrackingService.calculateRemainingTime(item.endDate);
    const rentalDuration = rentalTrackingService.formatRentalDuration(
      item.startDate, 
      item.endDate, 
      item.rentalDuration, 
      item.status
    );
    
    console.log('=== FUNCTION CALL DEBUG ===');
    console.log('Function called with:', {
      startDate: item.startDate,
      endDate: item.endDate,
      rentalDuration: item.rentalDuration,
      status: item.status
    });
    console.log('Function returned:', rentalDuration);
    
    const isActive = item.status === 'active';
    const isScheduled = item.isScheduled;
    
    // Check if this is a scheduled rental that has started (should show active UI)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const hasStarted = isScheduled && item.scheduledStartDate && 
      new Date(item.scheduledStartDate).setHours(0, 0, 0, 0) <= today;
    
    // Determine which UI to show
    const showScheduledUI = isScheduled && !hasStarted; // Only show scheduled UI if not started yet
    const showActiveUI = !isScheduled || hasStarted; // Show active UI for immediate rentals or started scheduled rentals

    // Get status color and icon
    const getStatusInfo = (status) => {
      switch (status) {
        case 'active':
          return { color: '#4CAF50', icon: 'play-circle-filled', bgColor: '#e8f5e8' };
        case 'completed':
          return { color: '#2196F3', icon: 'check-circle', bgColor: '#e3f2fd' };
        case 'pending':
          return { color: '#FF9800', icon: 'schedule', bgColor: '#fff3e0' };
        case 'accepted':
          return { color: '#9C27B0', icon: 'event-available', bgColor: '#f3e5f5' };
        default:
          return { color: '#757575', icon: 'info', bgColor: '#f5f5f5' };
      }
    };

    const statusInfo = getStatusInfo(item.status);

    return (
      <View style={styles.rentalCard}>
        <LinearGradient
          colors={['#ffffff', '#f8f9fa']}
          style={styles.cardGradient}
        >
          {/* Header with product name and status */}
          <View style={styles.cardHeader}>
            <View style={styles.productInfo}>
              <Text style={styles.productName}>{item.productName}</Text>
              <View style={[styles.statusBadge, { backgroundColor: statusInfo.bgColor }]}>
                <MaterialIcons name={statusInfo.icon} size={16} color={statusInfo.color} />
                <Text style={[styles.statusText, { color: statusInfo.color }]}>
                  {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                </Text>
              </View>
            </View>
            <View style={styles.rightSection}>
              {isScheduled && (
                <View style={styles.scheduledBadge}>
                  <MaterialIcons name="event" size={20} color="#9c27b0" />
                </View>
              )}
              {item.productID?.image && (
                <View style={styles.productImageContainer}>
                  <Image 
                    source={{ uri: getImageUrl(item.productID.image) }} 
                    style={styles.productImage}
                    resizeMode="cover"
                  />
                </View>
              )}
            </View>
          </View>
          
          {/* Content based on rental type */}
          {showScheduledUI ? (
            <View style={styles.scheduledContent}>
              <View style={styles.infoRow}>
                <MaterialIcons name="schedule" size={18} color="#9c27b0" />
                <Text style={styles.infoText}>
                  Duration: {item.scheduledDuration || rentalDuration}
                </Text>
              </View>
              {item.scheduledStartDate && (
                <View style={styles.infoRow}>
                  <MaterialIcons name="play-arrow" size={18} color="#4CAF50" />
                  <Text style={styles.infoText}>
                    Start: {new Date(item.scheduledStartDate).toLocaleDateString()}
                  </Text>
                </View>
              )}
              {item.scheduledEndDate && (
                <View style={styles.infoRow}>
                  <MaterialIcons name="stop" size={18} color="#f44336" />
                  <Text style={styles.infoText}>
                    End: {new Date(item.scheduledEndDate).toLocaleDateString()}
                  </Text>
                </View>
              )}
              {item.status === 'pending' && (
                <View style={styles.pendingStatus}>
                  <MaterialIcons name="hourglass-empty" size={18} color="#FF9800" />
                  <Text style={styles.pendingText}>Awaiting Owner Approval</Text>
                </View>
              )}
              {item.status === 'accepted' && (
                <View style={styles.confirmedStatus}>
                  <MaterialIcons name="check-circle" size={18} color="#4CAF50" />
                  <Text style={styles.confirmedText}>Scheduled Rental Confirmed</Text>
                </View>
              )}
            </View>
          ) : showActiveUI ? (
            <View style={styles.activeContent}>
              <View style={styles.infoRow}>
                <MaterialIcons name="timer" size={18} color="#4CAF50" />
                <Text style={styles.infoText}>
                  {isScheduled ? 'Scheduled Duration' : 'Duration'}: {rentalDuration}
                </Text>
              </View>
              {isActive && item.endDate && (
                <View style={styles.remainingTimeContainer}>
                  <MaterialIcons name="access-time" size={18} color="#FF5722" />
                  <Text style={styles.remainingTime}>{remainingTime}</Text>
                </View>
              )}
            </View>
          ) : null}
          
          {/* Price Display */}
          {(item.dailyPrice || item.price || item.productPrice) && (
            <LinearGradient
              colors={['#e8f5e8', '#f1f8e9']}
              style={styles.priceContainer}
            >
              <View style={styles.priceHeader}>
                <MaterialIcons name="attach-money" size={20} color="#2e7d32" />
                <Text style={styles.priceTitle}>Rental Cost</Text>
              </View>
              {isScheduled ? (
                <>
                  <Text style={styles.totalPriceText}>
                    Rs {item.dailyPrice || item.price || item.productPrice}
                  </Text>
                  <Text style={styles.durationText}>
                    {item.scheduledDuration || item.rentalDuration || 1} days
                  </Text>
                  <Text style={styles.perDayText}>
                    Rs {((item.dailyPrice || item.price || item.productPrice) / (item.scheduledDuration || item.rentalDuration || 1)).toFixed(2)} per day
                  </Text>
                </>
              ) : (
                <>
                  <Text style={styles.totalPriceText}>
                    Rs {item.dailyPrice || item.price || item.productPrice}
                  </Text>
                  <Text style={styles.durationText}>
                    {item.rentalDuration || 1} days
                  </Text>
                  <Text style={styles.perDayText}>
                    Rs {((item.dailyPrice || item.price || item.productPrice) / (item.rentalDuration || 1)).toFixed(2)} per day
                  </Text>
                </>
              )}
            </LinearGradient>
          )}
          
          {/* Action Button */}
          {userRole === 'renter' && item.status !== 'cancelled' && showScheduledUI && (
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleCancelScheduledRental(item._id)}
            >
              <LinearGradient
                colors={['#ff6b6b', '#ee5a52']}
                style={styles.actionButtonGradient}
              >
                <MaterialIcons name="cancel" size={18} color="#ffffff" />
                <Text style={styles.actionButtonText}>Cancel Request</Text>
              </LinearGradient>
            </TouchableOpacity>
          )}
        </LinearGradient>
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <LinearGradient
        colors={['#e6f5f5', '#f0f9f9']}
        style={styles.emptyStateGradient}
      >
        <View style={styles.emptyStateIcon}>
          <MaterialIcons name="schedule" size={80} color="#036969" />
        </View>
        <Text style={styles.emptyStateTitle}>No Rentals Found</Text>
        <Text style={styles.emptyStateSubtitle}>
          {selectedTab === 'active' ? 'You have no active rentals at the moment.' : 
           selectedTab === 'completed' ? 'No completed rentals to show yet.' :
           'No scheduled rentals to display.'}
        </Text>
        <View style={styles.emptyStateHint}>
          <MaterialIcons name="info" size={16} color="#7fb3b3" />
          <Text style={styles.emptyStateHintText}>
            {selectedTab === 'active' ? 'Active rentals will appear here once they start.' :
             selectedTab === 'completed' ? 'Completed rentals will be shown here.' :
             'Scheduled rentals will be displayed here.'}
          </Text>
        </View>
      </LinearGradient>
    </View>
  );

  if (loading) {
    return (
      <LinearGradient colors={['#e6f5f5', '#f0f9f9']} style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#036969" />
        <Text style={styles.loadingText}>Loading rental data...</Text>
      </LinearGradient>
    );
  }

  const currentData = selectedTab === 'active' ? activeRentals : selectedTab === 'completed' ? completedRentals : scheduledRentals;

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={['#e6f5f5', '#f0f9f9']} style={styles.container}>
        <View style={styles.header}>
          <LinearGradient colors={['#036969', '#0b7f7f']} style={styles.headerGradient}>
            <View style={styles.headerContent}>
              <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                <Ionicons name="arrow-back" size={24} color="#ffffff" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Rental Tracking</Text>
              <TouchableOpacity style={styles.refreshButton} onPress={onRefresh}>
                <MaterialIcons name="refresh" size={24} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>

        {/* Tab Navigation */}
        <View style={styles.tabSection}>
          <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tabButton, selectedTab === 'active' && styles.activeTabButton]}
            onPress={() => setSelectedTab('active')}
          >
            <Text style={[styles.tabButtonText, selectedTab === 'active' && styles.activeTabButtonText]}>
              Active ({activeRentals.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabButton, selectedTab === 'completed' && styles.activeTabButton]}
            onPress={() => setSelectedTab('completed')}
          >
            <Text style={[styles.tabButtonText, selectedTab === 'completed' && styles.activeTabButtonText]}>
              Completed ({completedRentals.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabButton, styles.lastTabButton, selectedTab === 'scheduled' && styles.activeTabButton]}
            onPress={() => setSelectedTab('scheduled')}
          >
            <Text style={[styles.tabButtonText, selectedTab === 'scheduled' && styles.activeTabButtonText]}>
              Scheduled ({scheduledRentals.length})
            </Text>
          </TouchableOpacity>
          </View>
        </View>



        <FlatList
          data={currentData}
          keyExtractor={(item, index) => `${item._id}-${index}`}
          renderItem={renderRentalItem}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#036969']} />
          }
          ListEmptyComponent={renderEmptyState}
          contentContainerStyle={styles.listContainer}
        />
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#e6f5f5',
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: 'transparent',
    zIndex: 10,
  },
  headerGradient: {
    paddingTop: Platform.OS === 'ios' ? 0 : 25,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 8,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  refreshButton: {
    padding: 8,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#7fb3b3',
  },
  tabSection: {
    marginBottom: 10,
    paddingHorizontal: 20,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    overflow: 'hidden', // Ensure borders are visible
  },
  tabButton: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    minWidth: 80, // Ensure minimum width for three tabs
    borderRightWidth: 1,
    borderRightColor: '#e0e0e0',
    backgroundColor: '#f8f9fa',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
    position: 'relative',
  },
  activeTabButton: {
    backgroundColor: '#e8f5e8',
    borderBottomColor: '#4CAF50',
    elevation: 2,
    shadowOpacity: 0.15,
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  lastTabButton: {
    borderRightWidth: 0, // Remove right border for the last tab
  },
  tabButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#7fb3b3',
    textAlign: 'center',
  },
  activeTabButtonText: {
    color: '#2e7d32',
    fontWeight: '700',
  },
  rentalCard: {
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 16,
    elevation: 8,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  cardGradient: {
    borderRadius: 16,
    padding: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#036969',
    marginBottom: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 6,
  },
  rightSection: {
    alignItems: 'flex-end',
  },
  scheduledBadge: {
    backgroundColor: '#f3e5f5',
    padding: 8,
    borderRadius: 16,
    marginBottom: 8,
  },
  productImageContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#e0e0e0',
    elevation: 2,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  scheduledContent: {
    marginBottom: 16,
  },
  activeContent: {
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 15,
    color: '#555',
    marginLeft: 12,
    fontWeight: '500',
  },
  pendingStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff3e0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginTop: 8,
  },
  pendingText: {
    fontSize: 14,
    color: '#FF9800',
    fontWeight: '600',
    marginLeft: 8,
  },
  confirmedStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e8f5e8',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginTop: 8,
  },
  confirmedText: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '600',
    marginLeft: 8,
  },
  remainingTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffebee',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginTop: 8,
  },
  remainingTime: {
    fontSize: 14,
    color: '#FF5722',
    fontWeight: '600',
    marginLeft: 8,
  },
  actionButton: {
    marginTop: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  actionButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
    marginLeft: 8,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    marginTop: 100,
  },
  emptyStateGradient: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 32,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  emptyStateIcon: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 50,
    marginBottom: 20,
    elevation: 4,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  emptyStateTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#036969',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyStateSubtitle: {
    fontSize: 16,
    color: '#7fb3b3',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 20,
  },
  emptyStateHint: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  emptyStateHintText: {
    fontSize: 14,
    color: '#7fb3b3',
    marginLeft: 8,
    flex: 1,
    textAlign: 'center',
  },
  listContainer: {
    paddingBottom: 20,
  },
  priceContainer: {
    marginTop: 16,
    marginBottom: 8,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  priceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  priceTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2e7d32',
    marginLeft: 8,
  },
  totalPriceText: {
    fontSize: 24,
    color: '#2e7d32',
    fontWeight: 'bold',
    marginBottom: 6,
  },
  durationText: {
    fontSize: 15,
    color: '#036969',
    fontWeight: '600',
    marginBottom: 4,
  },
  perDayText: {
    fontSize: 14,
    color: '#7fb3b3',
    fontWeight: '500',
  },
});

export default RentalTrackingScreen; 