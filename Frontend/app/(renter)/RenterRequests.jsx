import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Image, ActivityIndicator, Alert, ScrollView, RefreshControl, Dimensions, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter, useFocusEffect } from 'expo-router';
import { MaterialIcons, Ionicons, FontAwesome } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Logout from '../Logout';
import { useNavigation } from '@react-navigation/native';
import { useMyContext } from '../context/MyContext';

const { width } = Dimensions.get('window');

const RenterRequests = () => {
  const router = useRouter();
  const navigation = useNavigation();
  const { currentRole } = useMyContext();
  const [rentalRequests, setRentalRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [cancelingRequest, setCancelingRequest] = useState(null);
  const [renterName, setRenterName] = useState('Renter');

  const toggleDropdown = () => {
    setShowDropdown(prev => !prev);
  };

  const handleProfilePress = () => {
    setShowDropdown(false);
    navigation.navigate('ProfileScreen');
  };

  const API_URL = 'http://172.16.182.244:3000/rentalRequests/';

  useFocusEffect(
    React.useCallback(() => {
      navigation.setOptions({ 
        headerShown: false,
        header: () => null,
        headerTitle: '',
        headerLeft: () => null,
        headerRight: () => null,
        headerStyle: { height: 0, display: 'none' },
        headerTitleStyle: { display: 'none' },
        headerBackground: () => null,
        headerBackgroundContainerStyle: { display: 'none' },
        headerShadowVisible: false,
        headerTransparent: true,
        headerMode: 'none'
      });
      
      // Refresh data when screen comes into focus
      fetchRentalRequests();
    }, [navigation])
  );

  useEffect(() => {
    fetchRenterData();
    fetchRentalRequests();
  }, []);

  const fetchRenterData = async () => {
    try {
      const storedName = await AsyncStorage.getItem('userName');
      if (storedName) {
        setRenterName(storedName);
      }
    } catch (error) {
      console.log('Error fetching renter data:', error);
    }
  };

  const fetchRentalRequests = async () => {
    const token = await AsyncStorage.getItem('token');
    const userId = await AsyncStorage.getItem('userId');
    
    try {
      // Pass the current role to filter requests appropriately
      const roleParam = currentRole || 'renter'; // Default to renter if no role set
      const url = `${API_URL}?role=${roleParam}`;
      
      console.log('=== FETCH RENTAL REQUESTS DEBUG ===');
      console.log('Current role:', currentRole);
      console.log('URL being fetched:', url);
      
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        const filteredRequests = data.filter(request => {
          const reqRenterId = request.renterID?._id || request.renterID;
          const isUserRequest = reqRenterId?.toString() === userId?.toString();
          return isUserRequest;
        });
        
        const processedRequests = filterDuplicateRejectedAndCancelledRequests(filteredRequests);
        
        // Store all requests for stats calculation
        setRentalRequests(processedRequests);
      } else {
        Alert.alert('Error', data.message || 'Failed to fetch rental requests.');
      }
    } catch (error) {
      Alert.alert('Network Error', 'Unable to connect to server. Please check your connection.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const filterDuplicateRejectedAndCancelledRequests = (requests) => {
    const requestsByProduct = {};
    
    requests.forEach(request => {
      const productId = request.productID?._id || request.productID;
      if (!requestsByProduct[productId]) {
        requestsByProduct[productId] = [];
      }
      requestsByProduct[productId].push(request);
    });
    
    const filteredRequests = [];
    
    Object.values(requestsByProduct).forEach(productRequests => {
      productRequests.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
      // Treat both 'rejected' and 'cancelled' as declined
      const hasNonDeclinedRequests = productRequests.some(req => req.status !== 'rejected' && req.status !== 'cancelled');
      
      if (hasNonDeclinedRequests) {
        filteredRequests.push(...productRequests.filter(req => req.status !== 'rejected' && req.status !== 'cancelled'));
      } else {
        filteredRequests.push(productRequests[0]);
      }
    });
    
    return filteredRequests.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchRentalRequests();
  };

  const requestAgain = (productId, productName) => {
    Alert.alert(
      'Request Again',
      `Would you like to send a new rental request for "${productName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Request Again', 
          style: 'default',
          onPress: () => {
            router.push({
              pathname: '/RenterProductDetailsScreen',
              params: { productId, userType: 'renter' }
            });
          }
        }
      ]
    );
  };

  const cancelRequest = async (requestId, productName) => {
    Alert.alert(
      'Cancel Request',
      `Are you sure you want to cancel your rental request for "${productName}"?`,
      [
        { text: 'Keep Request', style: 'cancel' },
        { 
          text: 'Cancel Request', 
          style: 'destructive',
          onPress: () => performCancelRequest(requestId)
        }
      ]
    );
  };

  const performCancelRequest = async (requestId) => {
    setCancelingRequest(requestId);
    const token = await AsyncStorage.getItem('token');
    const renterID = await AsyncStorage.getItem('userId');
    
    try {
      console.log('Deleting request:', requestId);
      console.log('Renter ID:', renterID);
      
      // Send renterID as query parameter for DELETE request
      const url = `${API_URL}${requestId}?renterID=${renterID}`;
      console.log('DELETE API URL:', url);
      
      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setRentalRequests((prevRequests) =>
          prevRequests.filter((request) => request._id !== requestId)
        );
        
        Alert.alert(
          'Request Canceled!', 
          'Your rental request has been successfully canceled.',
          [
            {
              text: 'OK',
              onPress: () => {
                fetchRentalRequests();
              }
            }
          ]
        );
      } else {
        console.error('Delete failed:', data);
        
        // Handle specific error cases
        if (response.status === 403) {
          Alert.alert('Not Authorized', 'You can only cancel your own pending requests.');
        } else if (response.status === 404) {
          Alert.alert('Request Not Found', 'This rental request no longer exists.');
        } else if (response.status === 400) {
          Alert.alert('Cannot Cancel', data.message || 'This request cannot be canceled anymore.');
        } else {
          Alert.alert('Cancellation Failed', data.message || 'Unable to cancel request. Please try again.');
        }
      }
    } catch (error) {
      console.error('Delete request error:', error);
      Alert.alert('Network Error', 'Unable to connect to server. Please check your connection and try again.');
    } finally {
      setCancelingRequest(null);
    }
  };

  const handleSubmitPayment = (requestId) => {
    // Navigate to payment submission screen
    router.push({
      pathname: '/PaymentSubmissionScreen',
      params: { rentalRequestId: requestId }
    });
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'accepted': return '#139494';
      case 'active': return '#139494';
      case 'completed': return '#27ae60';
      case 'rejected': return '#e74c3c';
      case 'cancelled': return '#e74c3c'; // Treat cancelled as declined
      case 'pending': return '#f39c12';
      default: return '#f39c12';
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'accepted': return 'check-circle';
      case 'active': return 'check-circle';
      case 'completed': return 'done-all';
      case 'rejected': return 'cancel';
      case 'cancelled': return 'cancel'; // Treat cancelled as declined
      case 'pending': return 'schedule';
      default: return 'schedule';
    }
  };

  const getStatusText = (status) => {
    switch (status?.toLowerCase()) {
      case 'accepted': return 'Approved';
      case 'active': return 'Active';
      case 'completed': return 'Completed';
      case 'rejected': return 'Declined';  
      case 'cancelled': return 'Declined'; // Treat cancelled as declined
      case 'pending': return 'Pending';
      default: return 'Pending';
    }
  };

  const calculateStats = () => {
    const totalRequests = rentalRequests.length;
    const pendingRequests = rentalRequests.filter(r => r.status === 'pending').length;
    const acceptedRequests = rentalRequests.filter(r => r.status === 'accepted').length;
    const declinedRequests = rentalRequests.filter(r => r.status === 'rejected' || r.status === 'cancelled').length;
    const scheduledRequests = rentalRequests.filter(r => r.isScheduled).length;
    
    return { totalRequests, pendingRequests, acceptedRequests, declinedRequests, scheduledRequests };
  };

  const stats = calculateStats();

  if (loading) {
    return (
      <LinearGradient
        colors={['#e6f5f5', '#f0f9f9']}
        style={[styles.container, styles.center]}
      >
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#036969" />
          <Text style={styles.loadingText}>Loading your requests...</Text>
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={['#e6f5f5', '#f0f9f9', '#e6f5f5']}
      style={styles.container}
    >
      <View style={styles.headerContainer}>
        <LinearGradient
          colors={['#036969', '#0b7f7f']}
          style={styles.headerGradient}
        >
          <View style={styles.headerContent}>
            <View style={styles.headerLeft}>
              <TouchableOpacity 
                style={styles.backButton} 
                onPress={() => router.back()}
              >
                <Ionicons name="arrow-back" size={24} color="#ffffff" />
              </TouchableOpacity>
              <View style={styles.titleContainer}>
                <Text style={styles.headerTitle}>My Requests</Text>
                <Text style={styles.headerSubtitle}>Track your rental requests</Text>
              </View>
            </View>
            <TouchableOpacity onPress={toggleDropdown} style={styles.profileButton}>
              <MaterialIcons name="account-circle" size={32} color="#ffffff" />
              <MaterialIcons 
                name={showDropdown ? "keyboard-arrow-up" : "keyboard-arrow-down"} 
                size={20} 
                color="#ffffff" 
              />
            </TouchableOpacity>
          </View>
        </LinearGradient>
        
        {showDropdown && (
        <View style={styles.dropdown}>
          <LinearGradient
            colors={['#0e3030', '#094d4d']}
            style={styles.dropdownGradient}
          >
            <TouchableOpacity 
              style={styles.dropdownItem} 
              onPress={handleProfilePress}
            >
              <MaterialIcons name="person" size={20} color="#ffffff" />
              <Text style={styles.dropdownItemText}>Profile</Text>
            </TouchableOpacity>

            <Logout 
              style={styles.logoutCustomStyle}
              textColor="#ffffff"
              iconColor="#ffffff"
            />
          </LinearGradient>
        </View>
      )}
      </View>
      
      <ScrollView
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#036969']} />
        }
      >
        <View style={styles.requestsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionMainTitle}>Your Requests</Text>
          </View>
          
          {rentalRequests.filter(request => request.status !== 'completed' && request.status !== 'active').length === 0 ? (
            <View style={styles.emptyStateContainer}>
              <LinearGradient
                colors={['#f0f9f9', '#ffffff']}
                style={styles.emptyStateCard}
              >
                <MaterialIcons name="shopping-bag" size={80} color="#0b7f7f" />
                <Text style={styles.emptyStateTitle}>No Rental Requests Yet</Text>
                <Text style={styles.emptyStateMessage}>
                  When you request to rent products, they'll appear here. Start browsing the marketplace to find items you need!
                </Text>
                <TouchableOpacity 
                  style={styles.emptyStateButton} 
                  onPress={() => router.push('/RenterDashboard')}
                >
                  <LinearGradient
                    colors={['#036969', '#0b7f7f']}
                    style={styles.emptyStateButtonGradient}
                  >
                    <MaterialIcons name="search" size={20} color="#ffffff" />
                    <Text style={styles.emptyStateButtonText}>Browse Products</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </LinearGradient>
            </View>
          ) : (
            <FlatList
              data={rentalRequests.filter(request => request.status !== 'completed' && request.status !== 'active')}
              keyExtractor={(item, index) => {
              const id = item?._id || item?.id;
              return id ? `${id}-${index}` : `request-${index}-${Date.now()}`;
            }}
              renderItem={({ item }) => (
                <View style={styles.requestCard}>
                  <View style={styles.cardHeader}>
                    <View style={styles.productInfo}>
                      <Image
                        source={{ uri: `http://172.16.182.244:3000/uploads/${item.productID?.image}` }}
                        style={styles.productImage}
                      />
                      <View style={styles.productDetails}>
                        <Text style={styles.productName} numberOfLines={2}>
                          {item.productID?.name || 'Product Name'}
                        </Text>
                        <View style={styles.priceContainer}>
                          <Text style={styles.currencySymbol}>Rs</Text>
                          <Text style={styles.productPrice}>{item.productID?.price || '0'}</Text>
                          <Text style={styles.priceUnit}>
                            {item.productID?.timePeriod ? ` / ${item.productID.timePeriod} days` : ' / day'}
                          </Text>
                        </View>
                      </View>
                    </View>
                    
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
                      <MaterialIcons name={getStatusIcon(item.status)} size={16} color="#ffffff" />
                      <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
                    </View>
                  </View>

                  <View style={styles.ownerSection}>
                    <View style={styles.ownerHeader}>
                      <MaterialIcons name="store" size={20} color="#036969" />
                      <Text style={styles.sectionTitle}>Owner Information</Text>
                    </View>
                    
                    <View style={styles.ownerDetails}>
                      <View style={styles.ownerInfoRow}>
                        <MaterialIcons name="person" size={18} color="#094d4d" />
                        <Text style={styles.ownerName}>{item.ownerID?.username || 'Unknown Owner'}</Text>
                      </View>
                      
                      <View style={styles.ownerInfoRow}>
                        <MaterialIcons name="location-on" size={18} color="#094d4d" />
                        <Text 
                          style={styles.ownerLocation}
                        >
                          {item.productID?.location || 'Location not specified'}
                        </Text>
                      </View>
                      
                      {item.status === 'accepted' && item.ownerID?.phone && (
                        <View style={styles.contactSection}>
                          <LinearGradient
                            colors={['#e8f8f5', '#d5f4e6']}
                            style={styles.contactBanner}
                          >
                            <MaterialIcons name="phone" size={20} color="#139494" />
                            <Text style={styles.contactText}>Contact: {item.ownerID.phone}</Text>
                          </LinearGradient>
                        </View>
                      )}
                    </View>
                  </View>

                  {item.status === 'pending' && (
                    <View style={styles.actionSection}>
                      <TouchableOpacity
                        style={[styles.cancelButton, cancelingRequest === item._id && styles.cancelButtonDisabled]}
                        onPress={() => cancelRequest(item._id, item.productID?.name)}
                        disabled={cancelingRequest === item._id}
                        activeOpacity={0.8}
                      >
                        <LinearGradient
                          colors={['#e74c3c', '#c0392b']}
                          style={styles.cancelButtonGradient}
                        >
                          {cancelingRequest === item._id ? (
                            <View style={styles.buttonLoadingContainer}>
                              <ActivityIndicator size="small" color="#ffffff" />
                              <Text style={styles.cancelButtonText}>Canceling...</Text>
                            </View>
                          ) : (
                            <>
                              <MaterialIcons name="close" size={18} color="#ffffff" />
                              <Text style={styles.cancelButtonText}>Cancel Request</Text>
                            </>
                          )}
                        </LinearGradient>
                      </TouchableOpacity>
                    </View>
                  )}

                  {item.status === 'accepted' && (
                    <View style={styles.approvedSection}>
                      <LinearGradient
                        colors={['#e8f8f5', '#d5f4e6']}
                        style={styles.approvedBanner}
                      >
                        <MaterialIcons name="check-circle" size={20} color="#139494" />
                        <Text style={styles.approvedText}>Request Approved! Contact the owner to arrange pickup.</Text>
                      </LinearGradient>

                      {/* Payment Submission Section */}
                      <View style={styles.paymentSection}>
                        <View style={styles.paymentHeader}>
                          <MaterialIcons name="payment" size={20} color="#036969" />
                          <Text style={styles.sectionTitle}>Payment Confirmation</Text>
                        </View>
                        
                        {item.paymentStatus === 'pending' && !item.paymentReceipt && (
                          <View style={styles.paymentSubmissionSection}>
                            <LinearGradient
                              colors={['#fff3cd', '#ffeaa7']}
                              style={styles.paymentSubmissionBanner}
                            >
                              <MaterialIcons name="info" size={20} color="#856404" />
                              <Text style={styles.paymentSubmissionText}>
                                Please submit your payment receipt to activate the rental
                              </Text>
                            </LinearGradient>
                            
                            <TouchableOpacity
                              style={styles.submitPaymentButton}
                              onPress={() => handleSubmitPayment(item._id)}
                              activeOpacity={0.8}
                            >
                              <LinearGradient
                                colors={['#036969', '#0b7f7f']}
                                style={styles.submitPaymentButtonGradient}
                              >
                                <MaterialIcons name="receipt" size={18} color="#ffffff" />
                                <Text style={styles.submitPaymentButtonText}>Submit Payment Receipt</Text>
                              </LinearGradient>
                            </TouchableOpacity>
                          </View>
                        )}

                        {item.paymentStatus === 'pending' && item.paymentReceipt && (
                          <View style={styles.paymentPendingSection}>
                            <LinearGradient
                              colors={['#fff3cd', '#ffeaa7']}
                              style={styles.paymentPendingBanner}
                            >
                              <MaterialIcons name="schedule" size={20} color="#856404" />
                              <Text style={styles.paymentPendingText}>
                                Payment receipt submitted. Waiting for owner confirmation.
                              </Text>
                            </LinearGradient>
                          </View>
                        )}

                        {item.paymentStatus === 'confirmed' && (
                          <View style={styles.paymentConfirmedSection}>
                            <LinearGradient
                              colors={['#d4edda', '#c3e6cb']}
                              style={styles.paymentConfirmedBanner}
                            >
                              <MaterialIcons name="check-circle" size={20} color="#155724" />
                              <Text style={styles.paymentConfirmedText}>
                                Payment confirmed! Your rental is now active.
                              </Text>
                            </LinearGradient>
                          </View>
                        )}

                        {item.paymentStatus === 'rejected' && (
                          <View style={styles.paymentRejectedSection}>
                            <LinearGradient
                              colors={['#f8d7da', '#f5c6cb']}
                              style={styles.paymentRejectedBanner}
                            >
                              <MaterialIcons name="cancel" size={20} color="#721c24" />
                              <Text style={styles.paymentRejectedText}>
                                Payment receipt was rejected. Please submit a new one.
                              </Text>
                            </LinearGradient>
                            
                            <TouchableOpacity
                              style={styles.resubmitPaymentButton}
                              onPress={() => handleSubmitPayment(item._id)}
                              activeOpacity={0.8}
                            >
                              <LinearGradient
                                colors={['#e74c3c', '#c0392b']}
                                style={styles.resubmitPaymentButtonGradient}
                              >
                                <MaterialIcons name="refresh" size={18} color="#ffffff" />
                                <Text style={styles.resubmitPaymentButtonText}>Resubmit Payment Receipt</Text>
                              </LinearGradient>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    </View>
                  )}

                  {item.status === 'rejected' && (
                    <View style={styles.rejectedSection}>
                      <LinearGradient
                        colors={['#fef2f2', '#fee2e2']}
                        style={styles.rejectedBanner}
                      >
                        <MaterialIcons name="info" size={20} color="#e74c3c" />
                        <Text style={styles.rejectedText}>
                          Request was declined. You can try requesting this item again or browse other similar products.
                        </Text>
                      </LinearGradient>
                      
                      <TouchableOpacity
                        style={styles.requestAgainButton}
                        onPress={() => requestAgain(item.productID?._id, item.productID?.name)}
                        activeOpacity={0.8}
                      >
                        <LinearGradient
                          colors={['#036969', '#0b7f7f']}
                          style={styles.requestAgainButtonGradient}
                        >
                          <MaterialIcons name="refresh" size={18} color="#ffffff" />
                          <Text style={styles.requestAgainButtonText}>Request Again</Text>
                        </LinearGradient>
                      </TouchableOpacity>
                    </View>
                  )}

                  {item.status === 'cancelled' && (
                    <View style={styles.rejectedSection}>
                      <LinearGradient
                        colors={['#fef2f2', '#fee2e2']}
                        style={styles.rejectedBanner}
                      >
                        <MaterialIcons name="info" size={20} color="#e74c3c" />
                        <Text style={styles.rejectedText}>
                          Request was declined. You can try requesting this item again or browse other similar products.
                        </Text>
                      </LinearGradient>
                      
                      <TouchableOpacity
                        style={styles.requestAgainButton}
                        onPress={() => requestAgain(item.productID?._id, item.productID?.name)}
                        activeOpacity={0.8}
                      >
                        <LinearGradient
                          colors={['#036969', '#0b7f7f']}
                          style={styles.requestAgainButtonGradient}
                        >
                          <MaterialIcons name="refresh" size={18} color="#ffffff" />
                          <Text style={styles.requestAgainButtonText}>Request Again</Text>
                        </LinearGradient>
                      </TouchableOpacity>
                    </View>
                  )}

                  <View style={styles.requestMeta}>
                    <Text style={styles.requestDate}>
                      Requested on {new Date(item.createdAt || Date.now()).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
              )}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>
      </ScrollView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContainer: {
    flex: 1,
  },
  
  loadingContainer: {
    alignItems: 'center',
  },
  buttonLoadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#0e3030',
    fontWeight: '500',
  },
  
  headerContainer: {
    marginBottom: 20,
    position: 'relative',
  },
  headerGradient: {
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  titleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#b3d9d9',
  },
  profileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  dropdown: {
    position: 'absolute',
    top: 90,
    right: 20,
    borderRadius: 12,
    overflow: 'hidden',
    zIndex: 10,
    elevation: 8,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  dropdownGradient: {
    padding: 12,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 4,
  },
  dropdownItemText: {
    color: '#ffffff',
    marginLeft: 10,
    fontSize: 16,
    fontWeight: '500',
  },
  logoutCustomStyle: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  
  
  requestsSection: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionMainTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0e3030',
  },
  filterButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f0f9f9',
  },
  
  requestCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#cce6e6',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f9f9',
  },
  productInfo: {
    flexDirection: 'row',
    flex: 1,
    marginRight: 12,
  },
  productImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  productDetails: {
    flex: 1,
  },
  productName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0e3030',
    marginBottom: 4,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  currencySymbol: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#036969',
  },
  productPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#036969',
    marginLeft: 2,
  },
  priceUnit: {
    fontSize: 12,
    color: '#094d4d',
    marginLeft: 4,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  
  ownerSection: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f9f9',
  },
  ownerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0e3030',
    marginLeft: 8,
  },
  ownerDetails: {
    paddingLeft: 28,
  },
  ownerInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  ownerName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0e3030',
    marginLeft: 8,
  },
  ownerLocation: {
    fontSize: 14,
    color: '#094d4d',
    marginLeft: 8,
    flex: 1,
    flexWrap: 'wrap',
  },
  contactSection: {
    marginTop: 8,
  },
  contactBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  contactText: {
    color: '#139494',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  
  actionSection: {
    padding: 16,
  },
  cancelButton: {
    borderRadius: 12,
    shadowColor: '#e74c3c',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
  },
  cancelButtonDisabled: {
    opacity: 0.7,
  },
  cancelButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
  },
  cancelButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  
  approvedSection: {
    padding: 16,
  },
  approvedBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  approvedText: {
    color: '#139494',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
    flex: 1,
    lineHeight: 20,
  },

  rejectedSection: {
    padding: 16,
  },
  rejectedBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  rejectedText: {
    color: '#e74c3c',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
    flex: 1,
    lineHeight: 20,
  },
  cancelledSection: {
    padding: 16,
  },
  cancelledBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  cancelledText: {
    color: '#856404',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
    flex: 1,
    lineHeight: 20,
  },
  requestAgainButton: {
    borderRadius: 12,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
  },
  requestAgainButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
  },
  requestAgainButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  
  requestMeta: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  requestDate: {
    fontSize: 12,
    color: '#7fb3b3',
    fontStyle: 'italic',
  },
  
  emptyStateContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateCard: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 30,
    borderRadius: 20,
    width: '100%',
  },
  emptyStateTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0e3030',
    marginTop: 20,
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyStateMessage: {
    fontSize: 16,
    color: '#094d4d',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 30,
  },
  emptyStateButton: {
    borderRadius: 12,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
  },
  emptyStateButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  emptyStateButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },

  // Payment Section Styles
  paymentSection: {
    marginTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  paymentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0e3030',
    marginLeft: 8,
  },
  paymentSubmissionSection: {
    marginBottom: 12,
  },
  paymentSubmissionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  paymentSubmissionText: {
    color: '#856404',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
    flex: 1,
  },
  submitPaymentButton: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  submitPaymentButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  submitPaymentButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  paymentPendingSection: {
    marginBottom: 12,
  },
  paymentPendingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  paymentPendingText: {
    color: '#856404',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
    flex: 1,
  },
  paymentConfirmedSection: {
    marginBottom: 12,
  },
  paymentConfirmedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  paymentConfirmedText: {
    color: '#155724',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
    flex: 1,
  },
  paymentRejectedSection: {
    marginBottom: 12,
  },
  paymentRejectedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  paymentRejectedText: {
    color: '#721c24',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
    flex: 1,
  },
  resubmitPaymentButton: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  resubmitPaymentButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  resubmitPaymentButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default RenterRequests;