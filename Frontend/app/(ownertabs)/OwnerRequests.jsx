import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Image, ActivityIndicator, Alert, ScrollView, RefreshControl, Dimensions, Linking, Modal } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter, useNavigation, useFocusEffect } from 'expo-router';
import { MaterialIcons, Ionicons, FontAwesome } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Logout from '../Logout';
import StartChatButton from '../../components/StartChatButton';
import { useMyContext } from '../context/MyContext';

const { width } = Dimensions.get('window');

const OwnerRequests = () => {
  const router = useRouter();
  const navigation = useNavigation();
  const { currentRole } = useMyContext();
  const [rentalRequests, setRentalRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [processingRequest, setProcessingRequest] = useState(null);
  const [renterStats, setRenterStats] = useState({}); 
  const [reportingUser, setReportingUser] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedReportData, setSelectedReportData] = useState(null);
  const [showPaymentCard, setShowPaymentCard] = useState(false);
  const [selectedPaymentData, setSelectedPaymentData] = useState(null);
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedImageUrl, setSelectedImageUrl] = useState('');

  // Report categories with priority and severity
  const reportCategories = [
    { key: 'fake_profile', label: 'Fake Profile', priority: 'high', severity: 'severe', icon: 'person-off' },
    { key: 'inappropriate_behavior', label: 'Inappropriate Behavior', priority: 'medium', severity: 'moderate', icon: 'warning' },
    { key: 'harassment', label: 'Harassment', priority: 'urgent', severity: 'critical', icon: 'block' },
    { key: 'poor_communication', label: 'Poor Communication', priority: 'low', severity: 'minor', icon: 'chat-bubble-outline' },
    { key: 'payment_problems', label: 'Payment Problems', priority: 'high', severity: 'severe', icon: 'payment' },
    { key: 'no_show', label: 'No Show', priority: 'medium', severity: 'moderate', icon: 'event-busy' },
    { key: 'spam_scam', label: 'Spam/Scam', priority: 'high', severity: 'severe', icon: 'report-problem' },
    { key: 'other', label: 'Other', priority: 'medium', severity: 'moderate', icon: 'more-horiz' }
  ];

  const toggleDropdown = () => {
    setShowDropdown(prev => !prev);
  };

  const API_URL = 'http://172.16.182.244:3000/rentalRequests/';

  // Helper function to construct proper image URL
  const getImageUrl = (imagePath) => {
    if (!imagePath) return null;
    if (imagePath.startsWith('http')) return imagePath;
    return `http://172.16.182.244:3000/uploads/${imagePath}`;
  };

  // Function to fetch renter stats
  const fetchRenterStats = async (renterId) => {
    try {
      const response = await fetch(`http://172.16.182.244:3000/api/users/public-profile/${renterId}`);
      const data = await response.json();
      
      if (response.ok) {
        setRenterStats(prev => ({
          ...prev,
          [renterId]: data
        }));
      } else {
        console.error('Failed to fetch renter stats:', data.message);
      }
    } catch (error) {
      console.error('Error fetching renter stats:', error);
    }
  };

  // Function to handle social media links
  const handleOpenSocialMedia = (url, platform) => {
    if (url) {
      Linking.openURL(url).catch(err => {
        Alert.alert('Error', `Unable to open ${platform} profile`);
      });
    }
  };



  // Function to handle user reporting
  const handleReportUser = async (userId, userType, username) => {
    setReportingUser(userId);
    setSelectedReportData({ userId, userType, username });
    setShowReportModal(true);
  };

  // Function to handle report category selection
  const handleReportCategorySelect = (category) => {
    if (selectedReportData) {
      submitReport(
        selectedReportData.userId,
        selectedReportData.userType,
        category.key,
        selectedReportData.username,
        category.priority,
        category.severity
      );
    }
    setShowReportModal(false);
    setSelectedReportData(null);
  };

  // Function to submit the report
  const submitReport = async (userId, userType, reason, username, priority = 'medium', severity = 'moderate') => {
    try {
      const token = await AsyncStorage.getItem('token');
      const reporterId = await AsyncStorage.getItem('userId');
      
      const reportData = {
        reportedUserId: userId,
        reporterId: reporterId,
        userType: userType, // 'renter' or 'owner'
        reason: reason,
        priority: priority,
        severity: severity,
        description: `Reported by ${username} for ${reason.replace('_', ' ')}`,
        timestamp: new Date().toISOString()
      };

      const response = await fetch('http://172.16.182.244:3000/api/reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(reportData),
      });

              if (response.ok) {
          const responseData = await response.json();
          Alert.alert(
            'Report Submitted Successfully! 🎯',
            `Thank you for reporting ${username} for ${reason.replace('_', ' ')}.\n\nWe will review this report and take appropriate action.`,
            [
              { 
                text: 'OK', 
                onPress: () => setReportingUser(null) 
              }
            ]
          );
      } else {
        const errorData = await response.json();
        Alert.alert('Error', errorData.message || 'Failed to submit report. Please try again.');
      }
    } catch (error) {
      console.error('Error submitting report:', error);
      Alert.alert('Error', 'Network error. Please check your connection and try again.');
    } finally {
      setReportingUser(null);
    }
  };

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
    }, [navigation])
  );

  useEffect(() => {
    fetchRentalRequests();
  }, []);

  const fetchRentalRequests = async () => {
    const token = await AsyncStorage.getItem('token');
    try {
      // Pass the current role to filter requests appropriately
      const roleParam = currentRole || 'owner'; // Default to owner if no role set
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
        // Show all requests except rejected, cancelled, completed, and active ones
        const filteredRequests = data.filter(request => request.status !== 'rejected' && request.status !== 'cancelled' && request.status !== 'completed' && request.status !== 'active');
        
        // Sort requests by creation date (newest first) to show new requests at the top
        const sortedRequests = filteredRequests.sort((a, b) => {
          const dateA = new Date(a.createdAt || a.created_at);
          const dateB = new Date(b.createdAt || b.created_at);
          return dateB - dateA; // Descending order (newest first)
        });
        
        setRentalRequests(sortedRequests);
        
        // Fetch renter stats for each request
        sortedRequests.forEach(request => {
          if (request.renterID?._id) {
            fetchRenterStats(request.renterID._id);
          }
        });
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

  const onRefresh = () => {
    setRefreshing(true);
    setRenterStats({}); // Clear renter stats to show loading state
    fetchRentalRequests();
  };

  const updateRequestStatus = async (requestId, status, rentalDuration = null) => {
    setProcessingRequest(requestId);
    const token = await AsyncStorage.getItem('token');
    
    try {
      const ownerID = await AsyncStorage.getItem('userId');
      const requestBody = { status, ownerID };
      if (rentalDuration) {
        requestBody.rentalDuration = rentalDuration;
      }
      
      console.log('=== UPDATE RENTAL REQUEST STATUS DEBUG ===');
      console.log('Request ID:', requestId);
      console.log('Status:', status);
      console.log('Rental Duration:', rentalDuration);
      console.log('Owner ID:', ownerID);
      console.log('Request body being sent:', requestBody);
      console.log('API URL:', `${API_URL}${requestId}/status`);
      
      const response = await fetch(`${API_URL}${requestId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(requestBody),
      });

      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      const data = await response.json();
      console.log('Response data:', data);

      if (response.ok) {
        if (status === 'rejected' || status === 'cancelled') {
          setRentalRequests((prevRequests) =>
            prevRequests.filter((request) => request._id !== requestId)
          );
        } else {
          setRentalRequests((prevRequests) =>
            prevRequests.map((request) =>
              request._id === requestId ? { ...request, status } : request
            )
          );
        }
        
        let statusMessage;
        if (status === 'accepted') {
          statusMessage = 'accepted and rental confirmed';
        } else if (status === 'rejected') {
          statusMessage = 'rejected';
        } else if (status === 'cancelled') {
          statusMessage = 'cancelled';
        } else {
          statusMessage = status;
        }
        Alert.alert('Request Updated', `The rental request has been ${statusMessage}.`);
      } else {
        console.error('Update failed:', data);
        Alert.alert('Update Failed', data.message || 'Unable to update request status.');
      }
    } catch (error) {
      console.error('Network error:', error);
      Alert.alert('Network Error', 'Unable to connect to server. Please try again.');
    } finally {
      setProcessingRequest(null);
    }
  };

  const handleAcceptRequest = (requestId) => {
    console.log('=== HANDLE ACCEPT REQUEST DEBUG ===');
    console.log('Request ID:', requestId);
    
    // Find the request to check if it's scheduled
    const request = rentalRequests.find(req => req._id === requestId);
    console.log('Found request:', request);
    console.log('Is scheduled:', request?.isScheduled);
    
    if (request?.isScheduled) {
      // For scheduled requests, accept directly without modal
      console.log('Processing scheduled request - accepting directly');
      updateRequestStatus(requestId, 'accepted');
    } else {
      // For immediate requests, use the product's timePeriod
      const productTimePeriod = request?.productID?.timePeriod;
      const duration = productTimePeriod ? parseInt(productTimePeriod) : 7; // Fallback to 7 if not available
      console.log('Processing immediate request - using product timePeriod:', duration, 'days');
      updateRequestStatus(requestId, 'accepted', duration);
    }
  };

  const handleRejectRequest = (requestId) => {
    Alert.alert(
      'Reject Rental Request',
      'Are you sure you want to reject this rental request? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Reject', 
          style: 'destructive',
          onPress: () => updateRequestStatus(requestId, 'rejected')
        }
      ]
    );
  };

  const handlePaymentConfirmation = async (requestId, confirmed) => {
    const action = confirmed ? 'confirm' : 'reject';
    const actionText = confirmed ? 'confirm' : 'reject';
    
    Alert.alert(
      `${actionText.charAt(0).toUpperCase() + actionText.slice(1)} Payment`,
      `Are you sure you want to ${actionText} this payment?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: actionText.charAt(0).toUpperCase() + actionText.slice(1), 
          style: confirmed ? 'default' : 'destructive',
          onPress: () => performPaymentConfirmation(requestId, confirmed)
        }
      ]
    );
  };

  const performPaymentConfirmation = async (requestId, confirmed) => {
    setProcessingRequest(requestId);
    const token = await AsyncStorage.getItem('token');
    
    try {
      const response = await fetch(`http://172.16.182.244:3000/rentalRequests/${requestId}/confirm-payment`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ confirmed }),
      });

      const data = await response.json();

      if (response.ok) {
        // Update the local state
        setRentalRequests((prevRequests) =>
          prevRequests.map((request) =>
            request._id === requestId ? { ...request, paymentStatus: confirmed ? 'confirmed' : 'rejected', status: confirmed ? 'active' : request.status } : request
          )
        );
        
        const action = confirmed ? 'confirmed' : 'rejected';
        Alert.alert('Payment Updated', `Payment has been ${action} successfully.`);
      } else {
        Alert.alert('Update Failed', data.message || 'Unable to update payment status.');
      }
    } catch (error) {
      console.error('Payment confirmation error:', error);
      Alert.alert('Network Error', 'Unable to connect to server. Please try again.');
    } finally {
      setProcessingRequest(null);
    }
  };

  const handleViewPaymentReceipt = async (requestId) => {
    const token = await AsyncStorage.getItem('token');
    
    try {
      const response = await fetch(`http://172.16.182.244:3000/rentalRequests/${requestId}/payment-receipt`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        // Show the payment receipt image in a modal
        const imageUrl = `http://172.16.182.244:3000/uploads/${data.paymentReceipt}`;
        setSelectedImageUrl(imageUrl);
        setShowImageModal(true);
      } else {
        Alert.alert('Error', data.message || 'Unable to load payment receipt.');
      }
    } catch (error) {
      console.error('Error loading payment receipt:', error);
      Alert.alert('Error', 'Unable to load payment receipt.');
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'accepted': return '#139494';
      case 'active': return '#139494';
      case 'completed': return '#27ae60';
      case 'rejected': return '#e74c3c';
      case 'pending': return '#f39c12';
      default: return '#6c757d';
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'accepted': return 'check-circle';
      case 'active': return 'check-circle';
      case 'completed': return 'done-all';
      case 'rejected': return 'cancel';
      case 'pending': return 'schedule';
      default: return 'help';
    }
  };

  const getStatusText = (status) => {
    switch (status?.toLowerCase()) {
      case 'accepted': return 'Approved';
      case 'active': return 'Active';
      case 'completed': return 'Completed';
      case 'rejected': return 'Declined';
      case 'pending': return 'Pending';
      default: return 'Unknown';
    }
  };

  const getPaymentStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'confirmed': return '#27ae60';
      case 'rejected': return '#e74c3c';
      case 'pending': return '#f39c12';
      default: return '#6c757d';
    }
  };

  const calculateStats = () => {
    const totalRequests = rentalRequests.length;
    const pendingRequests = rentalRequests.filter(r => r.status === 'pending').length;
    const acceptedRequests = rentalRequests.filter(r => r.status === 'accepted').length;
    const scheduledRequests = rentalRequests.filter(r => r.isScheduled).length;
    
    return { totalRequests, pendingRequests, acceptedRequests, scheduledRequests };
  };

  const stats = calculateStats();

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <LinearGradient
        colors={['#036969', '#0b7f7f']}
        style={styles.headerGradient}
      >
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <View style={styles.logoContainer}>
              <Text style={styles.logoText}>RB</Text>
            </View>
            <View style={styles.titleContainer}>
              <Text style={styles.headerTitle}>Rental Requests</Text>
              <Text style={styles.headerSubtitle}>Manage your rental inquiries</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity 
              onPress={() => setShowPaymentCard(!showPaymentCard)} 
              style={styles.paymentButton}
            >
              <MaterialIcons name="payment" size={24} color="#ffffff" />
            </TouchableOpacity>
            
            <TouchableOpacity onPress={toggleDropdown} style={styles.profileButton}>
              <MaterialIcons name="account-circle" size={32} color="#ffffff" />
              <MaterialIcons 
                name={showDropdown ? "keyboard-arrow-up" : "keyboard-arrow-down"} 
                size={20} 
                color="#ffffff" 
              />
            </TouchableOpacity>
          </View>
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
              onPress={() => {
                setShowDropdown(false);
                router.push('/ProfileScreen');
              }}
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

      {/* Payment Details Modal */}
      <Modal
        visible={showPaymentCard}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPaymentCard(false)}
      >
        <View style={styles.paymentModalOverlay}>
          <View style={styles.paymentModalContainer}>
            <View style={styles.paymentModalHeader}>
              <MaterialIcons name="payment" size={24} color="#036969" />
              <Text style={styles.paymentModalTitle}>Payment Details</Text>
              <TouchableOpacity 
                onPress={() => setShowPaymentCard(false)}
                style={styles.closePaymentModal}
              >
                <MaterialIcons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.paymentModalScrollView} showsVerticalScrollIndicator={false}>
              {rentalRequests
                .filter(request => request.status === 'accepted' && request.paymentReceipt && request.paymentStatus !== 'rejected')
                .map((request) => (
                  <View key={request._id} style={styles.paymentItem}>
                    <View style={styles.paymentItemHeader}>
                      <Text style={styles.paymentItemTitle}>{request.productName}</Text>
                      <View style={[styles.paymentStatusBadge, { backgroundColor: getPaymentStatusColor(request.paymentStatus) }]}>
                        <Text style={styles.paymentStatusText}>{request.paymentStatus}</Text>
                      </View>
                    </View>
                    
                    <View style={styles.paymentItemDetails}>
                      <Text style={styles.paymentAmount}>Rs {request.paymentAmount || 'N/A'}</Text>
                      <Text style={styles.paymentMethod}>{request.paymentMethod || 'N/A'}</Text>
                    </View>
                    
                    {request.paymentReceipt && (
                      <View style={styles.paymentReceiptContainer}>
                        <TouchableOpacity 
                          onPress={() => handleViewPaymentReceipt(request._id)}
                          activeOpacity={0.8}
                        >
                          <Image 
                            source={{ uri: `http://172.16.182.244:3000/uploads/${request.paymentReceipt}` }}
                            style={styles.paymentReceiptImage}
                          />
                        </TouchableOpacity>
                      </View>
                    )}
                    
                    {request.paymentStatus === 'pending' && (
                      <View style={styles.paymentActions}>
                        <TouchableOpacity
                          style={[styles.paymentActionButton, styles.rejectPaymentButton]}
                          onPress={() => handlePaymentConfirmation(request._id, false)}
                          activeOpacity={0.8}
                        >
                          <MaterialIcons name="close" size={16} color="#ffffff" />
                          <Text style={styles.paymentActionButtonText}>Reject</Text>
                        </TouchableOpacity>
                        
                        <TouchableOpacity
                          style={[styles.paymentActionButton, styles.confirmPaymentButton]}
                          onPress={() => handlePaymentConfirmation(request._id, true)}
                          activeOpacity={0.8}
                        >
                          <MaterialIcons name="check" size={16} color="#ffffff" />
                          <Text style={styles.paymentActionButtonText}>Confirm</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                ))}
              
              {rentalRequests.filter(request => request.status === 'accepted' && request.paymentReceipt && request.paymentStatus !== 'rejected').length === 0 && (
                <View style={styles.noPaymentsContainer}>
                  <MaterialIcons name="payment" size={48} color="#ccc" />
                  <Text style={styles.noPaymentsText}>No payment receipts submitted yet</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );


  const renderRentalRequest = ({ item }) => {
    const renterProfile = renterStats[item.renterID?._id] || {};
    const { username, location, email, rating, totalProducts, socialMedia } = renterProfile;

    return (
      <View style={styles.requestCard}>
        <View style={styles.cardHeader}>
          <View style={styles.productInfo}>
            <Image
              source={{ uri: getImageUrl(item.productID?.image) }}
              style={styles.productImage}
            />
            <View style={styles.productDetails}>
              <View style={styles.productNameRow}>
                <Text style={styles.productName} numberOfLines={2}>
                  {item.productID?.name || 'Product Name'}
                </Text>
                {item.isScheduled && (
                  <View style={styles.scheduledIndicator}>
                    <MaterialIcons name="event" size={12} color="#9c27b0" />
                  </View>
                )}
              </View>
              <View style={styles.priceContainer}>
                <Text style={styles.currencySymbol}>Rs</Text>
                <Text style={styles.productPrice}>{item.productID?.price || '0'}</Text>
                <Text style={styles.priceUnit}>
                  {item.productID?.timePeriod ? ` / ${item.productID.timePeriod} days` : ' / day'}
                </Text>
              </View>
            </View>
          </View>
          
          <View style={styles.statusContainer}>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
              <MaterialIcons name={getStatusIcon(item.status)} size={16} color="#ffffff" />
              <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
            </View>
            {item.isScheduled && (
              <View style={styles.scheduledBadge}>
                <MaterialIcons name="event" size={14} color="#ffffff" />
                <Text style={styles.scheduledBadgeText}>Scheduled</Text>
              </View>
            )}
          </View>
        </View>

                 <View style={styles.renterSection}>
           <View style={styles.renterHeader}>
             <MaterialIcons name="person" size={20} color="#036969" />
             <Text style={styles.sectionTitle}>Renter Information</Text>
           </View>
           
           <View style={styles.renterProfileContainer}>
             {/* Renter Profile Picture */}
             <View style={styles.renterAvatarContainer}>
               {Object.keys(renterStats).length > 0 && renterProfile.personalPicture ? (
                 <Image
                   source={{ uri: getImageUrl(renterProfile.personalPicture) }}
                   style={styles.renterAvatarImage}
                   onError={() => {
                     console.log('Failed to load renter image');
                     // You could set a fallback state here if needed
                   }}
                   defaultSource={require('../../assets/images/logo.png')}
                 />
               ) : (
                 <MaterialIcons name="person" size={32} color="#036969" />
               )}
             </View>
             
             {/* Renter Details */}
             <View style={styles.renterDetails}>
               <View style={styles.renterInfoRow}>
                 <MaterialIcons name="account-circle" size={18} color="#094d4d" />
                 <Text style={styles.renterName}>{Object.keys(renterStats).length > 0 ? (username || 'Unknown') : (item.renterID?.username || 'Unknown')}</Text>
               </View>
               
               <View style={styles.renterInfoRow}>
                 <MaterialIcons name="location-on" size={18} color="#094d4d" />
                 <Text 
                   style={styles.renterLocation}
                 >
                   {Object.keys(renterStats).length > 0 ? (location || 'Location not specified') : (item.renterID?.location || 'Location not specified')}
                 </Text>
               </View>
               
               {(Object.keys(renterStats).length > 0 ? email : item.renterID?.email) && (
                 <View style={styles.renterInfoRow}>
                   <MaterialIcons name="email" size={18} color="#094d4d" />
                   <Text style={styles.renterEmail}>{Object.keys(renterStats).length > 0 ? email : item.renterID?.email}</Text>
                 </View>
               )}
               
               {(Object.keys(renterStats).length > 0 ? renterStats[item.renterID?._id]?.phone : item.renterID?.phone) && (
                 <View style={styles.renterInfoRow}>
                   <MaterialIcons name="phone" size={18} color="#094d4d" />
                   <Text style={styles.renterPhone}>{Object.keys(renterStats).length > 0 ? renterStats[item.renterID?._id]?.phone : item.renterID?.phone}</Text>
                 </View>
               )}
             </View>
           </View>

           {/* Renter Stats */}
           {Object.keys(renterStats).length > 0 ? (
             (rating !== undefined || totalProducts !== undefined) && (
               <View style={styles.renterStatsContainer}>
                 {rating !== undefined && (
                   <View style={styles.renterStatItem}>
                     <MaterialIcons name="star" size={16} color="#f39c12" />
                     <Text style={styles.renterStatText}>
                       {rating > 0 ? `${rating.toFixed(1)} rating` : 'No rating yet'}
                     </Text>
                     {renterStats[item.renterID?._id]?.totalRatings > 0 && (
                       <Text style={styles.renterTotalRatings}>• {renterStats[item.renterID?._id].totalRatings} reviews</Text>
                     )}
                   </View>
                 )}
                 
                 {totalProducts !== undefined && (
                   <View style={styles.renterStatItem}>
                     <MaterialIcons name="shopping-cart" size={16} color="#036969" />
                     <Text style={styles.renterStatText}>{totalProducts} products</Text>
                   </View>
                 )}
               </View>
             )
           ) : (
             <View style={styles.renterStatsLoading}>
               <ActivityIndicator size="small" color="#036969" />
               <Text style={styles.renterStatsLoadingText}>Loading renter details...</Text>
             </View>
           )}
             
             {/* Social Media Section */}
             {Object.keys(renterStats).length > 0 && socialMedia && (socialMedia.facebook || socialMedia.instagram) && (
               <View style={styles.socialMediaSection}>
                 <View style={styles.socialMediaLinks}>
                   {socialMedia.facebook && (
                     <TouchableOpacity 
                       style={styles.socialMediaButton}
                       onPress={() => handleOpenSocialMedia(socialMedia.facebook, 'facebook')}
                     >
                       <LinearGradient
                         colors={['#1877F2', '#0d6efd']}
                         style={styles.socialMediaButtonGradient}
                       >
                         <FontAwesome name="facebook" size={16} color="#ffffff" />
                         <Text style={styles.socialMediaButtonText}>View Facebook Profile</Text>
                       </LinearGradient>
                     </TouchableOpacity>
                   )}
                   
                   {socialMedia.instagram && (
                     <TouchableOpacity 
                       style={styles.socialMediaButton}
                       onPress={() => handleOpenSocialMedia(socialMedia.instagram, 'instagram')}
                     >
                       <LinearGradient
                         colors={['#E4405F', '#C13584']}
                         style={styles.socialMediaButtonGradient}
                       >
                         <FontAwesome name="instagram" size={16} color="#ffffff" />
                         <Text style={styles.socialMediaButtonText}>View Instagram Profile</Text>
                       </LinearGradient>
                     </TouchableOpacity>
                   )}
                 </View>
               </View>
             )}

              {/* Chat Button */}
              <View style={styles.chatButtonSection}>
                <StartChatButton
                  productId={item.productID?._id}
                  otherUserId={item.renterID?._id}
                  productName={item.productID?.name}
                  style={styles.chatButton}
                />
              </View>

              {/* Report User Button */}
              {Object.keys(renterStats).length > 0 && (
                <View style={styles.reportUserSection}>
                  <TouchableOpacity 
                    style={styles.reportUserButton}
                    onPress={() => handleReportUser(item.renterID?._id, 'renter', username || 'Unknown')}
                    disabled={reportingUser === item.renterID?._id}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={['#e74c3c', '#c0392b']}
                      style={styles.reportUserButtonGradient}
                    >
                      {reportingUser === item.renterID?._id ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <MaterialIcons name="warning" size={18} color="#ffffff" />
                      )}
                      <Text style={styles.reportUserButtonText}>
                        {reportingUser === item.renterID?._id ? 'Reporting...' : 'Report User'}
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              )}
         </View>

        {/* Scheduling Information */}
        {item.isScheduled && (
          <View style={styles.schedulingSection}>
            <View style={styles.schedulingHeader}>
              <MaterialIcons name="event" size={20} color="#036969" />
              <Text style={styles.sectionTitle}>Scheduled Rental</Text>
            </View>
            
            <View style={styles.schedulingDetails}>
              <View style={styles.schedulingInfoRow}>
                <MaterialIcons name="calendar-today" size={18} color="#094d4d" />
                <Text style={styles.schedulingLabel}>Start Date:</Text>
                <Text style={styles.schedulingValue}>
                  {new Date(item.scheduledStartDate).toLocaleDateString()}
                </Text>
              </View>
              
              <View style={styles.schedulingInfoRow}>
                <MaterialIcons name="event-available" size={18} color="#094d4d" />
                <Text style={styles.schedulingLabel}>End Date:</Text>
                <Text style={styles.schedulingValue}>
                  {new Date(item.scheduledEndDate).toLocaleDateString()}
                </Text>
              </View>
              
              <View style={styles.schedulingInfoRow}>
                <MaterialIcons name="schedule" size={18} color="#094d4d" />
                <Text style={styles.schedulingLabel}>Duration:</Text>
                <Text style={styles.schedulingValue}>
                  {item.scheduledDuration} days
                </Text>
              </View>
            </View>
            
            <View style={styles.schedulingNote}>
              <MaterialIcons name="info" size={14} color="#9c27b0" />
              <Text style={styles.schedulingNoteText}>
                When accepted, this rental will be scheduled for the specified dates
              </Text>
            </View>
          </View>
        )}

        {item.status === 'pending' && (
          <View style={styles.actionSection}>
            <TouchableOpacity
              style={[styles.actionButton, styles.rejectButton]}
              onPress={() => handleRejectRequest(item._id)}
              disabled={processingRequest === item._id}
              activeOpacity={0.8}
            >
              {processingRequest === item._id ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <MaterialIcons name="close" size={18} color="#ffffff" />
                  <Text style={styles.actionButtonText}>Reject</Text>
                </>
              )}
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.actionButton, styles.acceptButton]}
              onPress={() => handleAcceptRequest(item._id)}
              disabled={processingRequest === item._id}
              activeOpacity={0.8}
            >
              {processingRequest === item._id ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <MaterialIcons name="check" size={18} color="#ffffff" />
                  <Text style={styles.actionButtonText}>
                    {item.isScheduled ? 'Accept Scheduled' : 'Accept'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {item.status === 'accepted' && (
          <View style={styles.acceptedSection}>
            <LinearGradient
              colors={['#e8f8f5', '#d5f4e6']}
              style={styles.acceptedBanner}
            >
              <MaterialIcons name="check-circle" size={20} color="#139494" />
              <Text style={styles.acceptedText}>
                {item.isScheduled ? 'Scheduled Rental Confirmed' : 'Rental Confirmed'}
              </Text>
            </LinearGradient>
            
            {item.isScheduled && (
              <View style={styles.scheduledNote}>
                <MaterialIcons name="info" size={16} color="#139494" />
                <Text style={styles.scheduledNoteText}>
                  This rental will start on {new Date(item.scheduledStartDate).toLocaleDateString()}
                </Text>
              </View>
            )}

          </View>
        )}
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyStateContainer}>
      <LinearGradient
        colors={['#f0f9f9', '#ffffff']}
        style={styles.emptyStateCard}
      >
        <MaterialIcons name="inbox" size={80} color="#0b7f7f" />
        <Text style={styles.emptyStateTitle}>No Rental Requests Yet</Text>
        <Text style={styles.emptyStateMessage}>
          When people are interested in renting your products, their requests will appear here. 
          Make sure your products are well-described and competitively priced!
        </Text>
        <TouchableOpacity 
          style={styles.emptyStateButton} 
          onPress={() => router.push('/OwnerDashboard')}
        >
          <LinearGradient
            colors={['#036969', '#0b7f7f']}
            style={styles.emptyStateButtonGradient}
          >
            <MaterialIcons name="add-business" size={20} color="#ffffff" />
            <Text style={styles.emptyStateButtonText}>Add More Products</Text>
          </LinearGradient>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );

  if (loading) {
    return (
      <LinearGradient
        colors={['#e6f5f5', '#f0f9f9']}
        style={[styles.container, styles.center]}
      >
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#036969" />
          <Text style={styles.loadingText}>Loading rental requests...</Text>
        </View>
      </LinearGradient>
    );
  }

  // Render report modal
  const renderReportModal = () => (
    <Modal
      visible={showReportModal}
      transparent={true}
      animationType="slide"
      onRequestClose={() => {
        setShowReportModal(false);
        setSelectedReportData(null);
        setReportingUser(null);
      }}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Report User</Text>
            <TouchableOpacity
              onPress={() => {
                setShowReportModal(false);
                setSelectedReportData(null);
                setReportingUser(null);
              }}
              style={styles.closeButton}
            >
              <MaterialIcons name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>
          
          <Text style={styles.modalSubtitle}>
            Report {selectedReportData?.username} for:
          </Text>
          
          <ScrollView style={styles.categoriesContainer} showsVerticalScrollIndicator={false}>
            {reportCategories.map((category) => (
              <TouchableOpacity
                key={category.key}
                style={styles.categoryItem}
                onPress={() => handleReportCategorySelect(category)}
              >
                <View style={styles.categoryLeft}>
                  <MaterialIcons name={category.icon} size={24} color="#036969" />
                  <View style={styles.categoryInfo}>
                    <Text style={styles.categoryLabel}>{category.label}</Text>
                  </View>
                </View>
                <MaterialIcons name="chevron-right" size={20} color="#ccc" />
              </TouchableOpacity>
            ))}
          </ScrollView>
          
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => {
              setShowReportModal(false);
              setSelectedReportData(null);
              setReportingUser(null);
            }}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  // Render image modal
  const renderImageModal = () => (
    <Modal
      visible={showImageModal}
      transparent={true}
      animationType="fade"
      onRequestClose={() => setShowImageModal(false)}
    >
      <View style={styles.imageModalOverlay}>
        <View style={styles.imageModalContainer}>
          <View style={styles.imageModalHeader}>
            <Text style={styles.imageModalTitle}>Payment Receipt</Text>
            <TouchableOpacity
              onPress={() => setShowImageModal(false)}
              style={styles.imageModalCloseButton}
            >
              <MaterialIcons name="close" size={24} color="#666" />
            </TouchableOpacity>
          </View>
          
          <View style={styles.imageContainer}>
            <Image 
              source={{ uri: selectedImageUrl }}
              style={styles.fullScreenImage}
              resizeMode="contain"
            />
          </View>
        </View>
      </View>
    </Modal>
  );

  return (
    <LinearGradient
      colors={['#e6f5f5', '#f0f9f9', '#e6f5f5']}
      style={styles.container}
    >
      {renderHeader()}
      
      <ScrollView
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#036969']} />
        }
      >
        <View style={styles.requestsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionMainTitle}>Rental Requests</Text>
          </View>
          
          {rentalRequests.length === 0 ? (
            renderEmptyState()
          ) : (
            <FlatList
              data={rentalRequests}
              keyExtractor={(item, index) => {
              const id = item?._id || item?.id;
              return id ? `${id}-${index}` : `request-${index}-${Date.now()}`;
            }}
              renderItem={renderRentalRequest}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>
      </ScrollView>
      
      {renderReportModal()}
      {renderImageModal()}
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
    paddingTop: 50,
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
  logoContainer: {
    width: 40,
    height: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  logoText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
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
  productNameRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  productName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0e3030',
    flex: 1,
  },
  scheduledIndicator: {
    marginLeft: 8,
    marginTop: 2,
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
    textTransform: 'capitalize',
  },
  
  renterSection: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f9f9',
  },
  renterHeader: {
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
  renterDetails: {
    paddingLeft: 28,
  },
  renterInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  renterName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0e3030',
    marginLeft: 8,
  },
  renterLocation: {
    fontSize: 14,
    color: '#094d4d',
    marginLeft: 8,
    flex: 1,
    flexWrap: 'wrap',
  },
  renterEmail: {
    fontSize: 14,
    color: '#094d4d',
    marginLeft: 8,
  },
  renterPhone: {
    fontSize: 14,
    color: '#094d4d',
    marginLeft: 8,
  },
  renterRating: {
    fontSize: 14,
    color: '#036969',
    marginLeft: 8,
  },
  renterProducts: {
    fontSize: 14,
    color: '#036969',
    marginLeft: 8,
  },
  renterSocial: {
    fontSize: 14,
    color: '#036969',
    marginLeft: 8,
  },

  // Enhanced Renter Profile Styles
  renterProfileContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  renterAvatarContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f0f9f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 2,
    borderColor: '#036969',
  },
  renterAvatarImage: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },

  renterStatsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  renterStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  renterStatText: {
    fontSize: 14,
    color: '#036969',
    marginLeft: 6,
    fontWeight: '500',
  },
  renterTotalRatings: {
    fontSize: 12,
    color: '#7fb3b3',
    marginLeft: 4,
    fontWeight: '400',
  },
  socialMediaSection: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  socialMediaLinks: {
    gap: 12,
  },
  socialMediaButton: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  socialMediaButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  socialMediaButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
  },
  renterStatsLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    gap: 8,
  },
  renterStatsLoadingText: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
  reportUserSection: {
    marginTop: 16,
  },
  reportUserButton: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  reportUserButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  reportUserButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
  },
  
  // Chat Button Section Styles
  chatButtonSection: {
    marginTop: 16,
  },
  chatButton: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  
  // Scheduling Section Styles
  schedulingSection: {
    marginTop: 16,
    paddingHorizontal: 16,
  },
  schedulingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  schedulingDetails: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
  },
  schedulingInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  schedulingLabel: {
    fontSize: 14,
    color: '#094d4d',
    fontWeight: '500',
    marginLeft: 8,
    marginRight: 8,
    minWidth: 80,
  },
  schedulingValue: {
    fontSize: 14,
    color: '#036969',
    fontWeight: '600',
  },
  
  schedulingNote: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: '#f3e5f5',
    borderRadius: 6,
  },
  schedulingNoteText: {
    color: '#9c27b0',
    fontSize: 11,
    marginLeft: 6,
    fontStyle: 'italic',
  },
  
  // Status Container and Scheduled Badge
  statusContainer: {
    alignItems: 'flex-end',
    gap: 8,
  },
  scheduledBadge: {
    backgroundColor: '#9c27b0',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  scheduledBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '600',
  },
  
  actionSection: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  acceptButton: {
    backgroundColor: '#139494',
  },
  rejectButton: {
    backgroundColor: '#e74c3c',
  },
  
  acceptedSection: {
    padding: 16,
  },
  acceptedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  acceptedText: {
    color: '#139494',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  
  scheduledNote: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#f0f9f9',
    borderRadius: 6,
  },
  scheduledNoteText: {
    color: '#139494',
    fontSize: 12,
    marginLeft: 6,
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

  // Report Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    width: '90%',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0e3030',
  },
  closeButton: {
    padding: 4,
  },
  modalSubtitle: {
    fontSize: 16,
    color: '#094d4d',
    marginBottom: 20,
    textAlign: 'center',
  },
  categoriesContainer: {
    maxHeight: 400,
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginBottom: 8,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#036969',
  },
  categoryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  categoryInfo: {
    marginLeft: 12,
    flex: 1,
  },
  categoryLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0e3030',
  },
  cancelButton: {
    backgroundColor: '#e74c3c',
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 16,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },

  // Payment Confirmation Styles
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
  },
  paymentRejectedText: {
    color: '#721c24',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  paymentReceiptSection: {
    marginBottom: 12,
  },
  paymentActionSection: {
    flexDirection: 'row',
    gap: 12,
  },
  paymentActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 6,
  },
  rejectPaymentButton: {
    backgroundColor: '#e74c3c',
  },
  confirmPaymentButton: {
    backgroundColor: '#27ae60',
  },
  paymentActionButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },

  // Payment Modal Styles
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  paymentButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  paymentModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  paymentModalContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    width: '90%',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  paymentModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  paymentModalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0e3030',
    marginLeft: 8,
    flex: 1,
  },
  closePaymentModal: {
    padding: 4,
  },
  paymentModalScrollView: {
    maxHeight: 400,
  },
  paymentItem: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  paymentItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  paymentItemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0e3030',
    flex: 1,
  },
  paymentStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  paymentStatusText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  paymentItemDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  paymentAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#036969',
  },
  paymentMethod: {
    fontSize: 14,
    color: '#6c757d',
  },
  paymentReceiptContainer: {
    alignItems: 'center',
    marginBottom: 12,
  },
  paymentReceiptImage: {
    width: 120,
    height: 80,
    borderRadius: 8,
    marginBottom: 8,
  },
  viewReceiptButton: {
    borderRadius: 6,
    overflow: 'hidden',
  },
  viewReceiptButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 4,
  },
  viewReceiptButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  paymentActions: {
    flexDirection: 'row',
    gap: 8,
  },
  noPaymentsContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  noPaymentsText: {
    fontSize: 16,
    color: '#6c757d',
    marginTop: 12,
    textAlign: 'center',
  },
  // Image Modal Styles
  imageModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageModalContainer: {
    width: '95%',
    height: '90%',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    overflow: 'hidden',
  },
  imageModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  imageModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#036969',
  },
  imageModalCloseButton: {
    padding: 4,
  },
  imageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  fullScreenImage: {
    width: '100%',
    height: '100%',
  },
});

export default OwnerRequests;