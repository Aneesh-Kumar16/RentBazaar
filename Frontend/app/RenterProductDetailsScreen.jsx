import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Alert, ActivityIndicator, ScrollView, Dimensions, Share, Platform, Linking, RefreshControl, Modal } from 'react-native';
import { useLocalSearchParams, useRouter, useNavigation, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons, Ionicons, FontAwesome } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import StartChatButton from '../components/StartChatButton';
import DateTimePicker from '@react-native-community/datetimepicker';

const { width, height } = Dimensions.get('window');

const RenterProductDetailsScreen = () => {
  const [product, setProduct] = useState(null);  
  const [loading, setLoading] = useState(false);  
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState(null);  
  const [imageLoading, setImageLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [userRequest, setUserRequest] = useState(null);
  const [ownerStats, setOwnerStats] = useState(null); 
  const [reportingUser, setReportingUser] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedReportData, setSelectedReportData] = useState(null);

  const reportCategories = [
    { key: 'fake_profile', label: 'Fake Profile', priority: 'high', severity: 'severe', icon: 'person-off' },
    { key: 'inappropriate_behavior', label: 'Inappropriate Behavior', priority: 'medium', severity: 'moderate', icon: 'warning' },
    { key: 'harassment', label: 'Harassment', priority: 'urgent', severity: 'critical', icon: 'block' },
    { key: 'poor_communication', label: 'Poor Communication', priority: 'low', severity: 'minor', icon: 'chat-bubble-outline' },
    { key: 'fraudulent_listing', label: 'Fraudulent Listing', priority: 'high', severity: 'severe', icon: 'report-problem' },
    { key: 'safety_concerns', label: 'Safety Concerns', priority: 'urgent', severity: 'critical', icon: 'security' },
    { key: 'spam_scam', label: 'Spam/Scam', priority: 'high', severity: 'severe', icon: 'report-problem' },
    { key: 'other', label: 'Other', priority: 'medium', severity: 'moderate', icon: 'more-horiz' }
  ]; 
  
  const [showSchedulingOptions, setShowSchedulingOptions] = useState(false);
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledStartDate, setScheduledStartDate] = useState(new Date());
  const [scheduledEndDate, setScheduledEndDate] = useState(new Date());
  const [scheduledDuration, setScheduledDuration] = useState(1); 
  const [initialStartDate, setInitialStartDate] = useState(new Date());
  const [initialEndDate, setInitialEndDate] = useState(new Date());
  
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);

  const router = useRouter();
  const navigation = useNavigation();
  
  useEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const { productId } = useLocalSearchParams();  
  const API_URL = `http://172.16.182.244:3000/api/products/product/${productId}`;
  const REQUESTS_API_URL = 'http://172.16.182.244:3000/rentalRequests/';

  const getImageUrl = (imagePath) => {
    if (!imagePath) return null;
    if (imagePath.startsWith('http')) return imagePath;
    return `http://172.16.182.244:3000/uploads/${imagePath}`;
  };

  useEffect(() => {
    loadProductData();
  }, [productId]);

  useFocusEffect(
    useCallback(() => {
      const checkAuthAndFetch = async () => {
        const token = await AsyncStorage.getItem('token');
        if (token && productId) {
          loadProductData(); 
        } else {
          console.log('No token or productId found on focus, skipping product fetch');
        }
      };
      
      checkAuthAndFetch();
    }, [productId])
  );

  useEffect(() => {
    if (product?.timePeriod) {
      console.log('Setting duration from product.timePeriod:', product.timePeriod);
      const validDuration = Math.max(1, Math.min(product.timePeriod, 365)); 
      setScheduledDuration(validDuration);
    }
  }, [product]);

  useEffect(() => {
    if (scheduledStartDate && scheduledDuration) {
      const newEndDate = new Date(scheduledStartDate);
      newEndDate.setDate(newEndDate.getDate() + scheduledDuration);
      setScheduledEndDate(newEndDate);
      setInitialStartDate(new Date(scheduledStartDate));
      setInitialEndDate(new Date(newEndDate));
    }
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadProductData();
    } catch (error) {
      console.error('Error refreshing product details:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const loadProductData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchProductDetails(),
        checkExistingRequest()
      ]);
    } catch (error) {
      console.error('Error loading product data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchOwnerStats = async (ownerId) => {
    try {
      const response = await fetch(`http://172.16.182.244:3000/api/users/public-profile/${ownerId}`);
      const data = await response.json();
      
      if (response.ok) {
        setOwnerStats(data);
      } else {
        console.error('Failed to fetch owner stats:', data.message);
      }
    } catch (error) {
      console.error('Error fetching owner stats:', error);
    }
  };

  const fetchProductDetails = async () => {
    try {
      const response = await fetch(API_URL);
      const data = await response.json();

      if (response.ok) {
        setProduct(data);
        if (data.ownerID?._id) {
          await fetchOwnerStats(data.ownerID._id);
        }
      } else {
        Alert.alert('Error', data.message || 'Failed to fetch product details.');
      }
    } catch (error) {
      Alert.alert('Network Error', 'Unable to connect to server. Please check your connection.');
    }
  };

  const checkExistingRequest = async () => {
    const token = await AsyncStorage.getItem('token');
    const userId = await AsyncStorage.getItem('userId');
    
    try {
      const response = await fetch(REQUESTS_API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        const existingRequest = data.find(request => {
          const reqProductId = request.productID?._id || request.productID;
          const reqRenterId = request.renterID?._id || request.renterID;
          return reqProductId?.toString() === productId?.toString() && 
                 reqRenterId?.toString() === userId?.toString();
        });

        if (existingRequest) {
          setUserRequest(existingRequest);
        }
      }
    } catch (error) {
      console.error('Error checking existing requests:', error);
    }
  };



  const handleRentProduct = async () => {
    const token = await AsyncStorage.getItem('token');  

    if (!token) {
      Alert.alert('Authentication Required', 'Please log in to rent products.');
      return;
    }

    setShowSchedulingOptions(true);
  };

  const handleStartDateChange = (event, selectedDate) => {
    setShowStartDatePicker(false);
    if (selectedDate) {
      setScheduledStartDate(selectedDate);
      const newEndDate = new Date(selectedDate);
      newEndDate.setDate(newEndDate.getDate() + scheduledDuration);
      setScheduledEndDate(newEndDate);
    }
  };

  const handleEndDateChange = (event, selectedDate) => {
    setShowEndDatePicker(false);
    if (selectedDate) {
      setScheduledEndDate(selectedDate);
      const diffTime = Math.abs(selectedDate - scheduledStartDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      setScheduledDuration(diffDays);
    }
  };

  const submitRentalRequest = async () => {
    setRequesting(true);
    const token = await AsyncStorage.getItem('token');

    const renterID = await AsyncStorage.getItem('userId');
    console.log('=== CREATE RENTAL REQUEST DEBUG ===');
    console.log('User ID from AsyncStorage:', renterID);
    console.log('Product ID:', productId);
    console.log('Is scheduled:', isScheduled);
    
    if (isScheduled) {
      const startDateChanged = scheduledStartDate.getTime() !== initialStartDate.getTime();
      const endDateChanged = scheduledEndDate.getTime() !== initialEndDate.getTime();
      
      if (!startDateChanged && !endDateChanged) {
        setRequesting(false);
        Alert.alert(
          'Please Select Dates',
          'Please select the preferred dates for your rental duration.',
          [{ text: 'OK' }]
        );
        return;
      }
    }
    
    const rentalRequestData = {
      productId: productId,
      renterID: renterID,
      status: 'requested',
      isScheduled: isScheduled,
      scheduledStartDate: isScheduled ? scheduledStartDate.toISOString() : null,
      scheduledEndDate: isScheduled ? scheduledEndDate.toISOString() : null,
      scheduledDuration: isScheduled ? scheduledDuration : null,
    };
    
    console.log('Rental request data being sent:', rentalRequestData);

    try {
      const response = await fetch('http://172.16.182.244:3000/rentalRequests/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(rentalRequestData),
      });

      const data = await response.json();

      if (response.ok) {
        setUserRequest({
          _id: data.rentalRequest._id,
          productID: productId,
          status: 'pending', 
          renterID: await AsyncStorage.getItem('userId')
        });
        
        const requestType = isScheduled ? 'scheduled rental' : 'rental';
        Alert.alert(
          'Request Sent!', 
          `Your ${requestType} request has been sent to the owner. You'll be notified when they respond.`,
          [
            {
              text: 'OK',
              onPress: () => {
                setShowSchedulingOptions(false);
                setIsScheduled(false);
                router.push({
                  pathname: '/RenterDashboard',
                  params: { refresh: 'true' }
                });
              }
            }
          ]
        );
      } else {
        Alert.alert('Request Failed', data.message || 'Unable to send rental request. Please try again.');
      }
    } catch (error) {
      Alert.alert('Network Error', 'Unable to connect to server. Please try again.');
    } finally {
      setRequesting(false);
    }
  };

  const handleShare = async () => {
    try {
      const result = await Share.share({
        message: `Check out this ${product.name} available for rent on RentBazaar! Only Rs ${product.price} for ${product.timePeriod} days. Located in ${product.location}.`,
        title: `${product.name} - RentBazaar`,
      });
    } catch (error) {
      Alert.alert('Share Failed', 'Unable to share product details.');
    }
  };

  const handleOpenSocialMedia = async (url, platform) => {
    try {
      await Linking.openURL(url);
      Alert.alert(`Opening ${platform}`, `Redirecting to ${platform} profile...`);
    } catch (error) {
      Alert.alert(`Failed to open ${platform}`, `Could not open ${platform} profile. Please try again.`);
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'available': return '#139494';
      case 'rented': return '#e74c3c';
      case 'pending': return '#f39c12';
      case 'requested': return '#f39c12';
      case 'accepted': return '#27ae60';
      case 'completed': return '#27ae60';
      case 'rejected': return '#e74c3c';
      case 'cancelled': return '#856404';
      default: return '#139494';
    }
  };

  const getStatusText = (status) => {
    switch (status?.toLowerCase()) {
      case 'available': return 'Available';
      case 'rented': return 'Currently Rented';
      case 'pending': return 'Request Sent';
      case 'requested': return 'Request Sent';
      case 'accepted': return 'Request Approved';
      case 'completed': return 'Rental Completed';
      case 'rejected': return 'Request Rejected';
      case 'cancelled': return 'Request Cancelled';
      default: return 'Available';
    }
  };

  const getCurrentStatus = () => {
    if (userRequest) {
      if (userRequest.status === 'completed') {
        return 'available';
      }
      return userRequest.status;
    }
    return 'available';
  };

  const canMakeRequest = () => {
    if (userRequest && userRequest.status !== 'rejected' && userRequest.status !== 'cancelled' && userRequest.status !== 'completed') {
      return false;
    }
    
    return true;
  };

  const handleReportUser = async (userId, userType, username) => {
    setReportingUser(userId);
    setSelectedReportData({ userId, userType, username });
    setShowReportModal(true);
  };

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

  const submitReport = async (userId, userType, reason, username, priority = 'medium', severity = 'moderate') => {
    try {
      const token = await AsyncStorage.getItem('token');
      const reporterId = await AsyncStorage.getItem('userId');
      
      const reportData = {
        reportedUserId: userId,
        reporterId: reporterId,
        userType: userType, 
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

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <LinearGradient
        colors={['#036969', '#0b7f7f']}
        style={styles.headerGradient}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity 
            style={styles.headerButton} 
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={24} color="#ffffff" />
          </TouchableOpacity>
          
          <Text style={styles.headerTitle}>Product Details</Text>
          
          <View style={styles.headerActions}>
            <TouchableOpacity 
              style={styles.headerButton} 
              onPress={handleShare}
            >
              <Ionicons name="share-outline" size={24} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>
    </View>
  );

  const renderProductImage = () => {
    const currentStatus = getCurrentStatus();
    
    return (
      <View style={styles.imageSection}>
        <View style={styles.imageContainer}>
          {imageLoading && (
            <View style={styles.imageLoadingContainer}>
              <ActivityIndicator size="large" color="#036969" />
            </View>
          )}
          <Image
            source={{ 
              uri: product.image 
                ? `http://172.16.182.244:3000/uploads/${product.image}` 
                : 'https://via.placeholder.com/400x300/036969/ffffff?text=No+Image'
            }}
            style={styles.productImage}
            onLoadStart={() => setImageLoading(true)}
            onLoadEnd={() => setImageLoading(false)}
            resizeMode="cover"
          />
          
          <View style={styles.statusBadge}>
            <LinearGradient
              colors={[getStatusColor(currentStatus), getStatusColor(currentStatus)]}
              style={styles.statusBadgeGradient}
            >
              <MaterialIcons 
                name={currentStatus === 'pending' || currentStatus === 'requested' ? 'schedule' : 
                      currentStatus === 'accepted' ? 'check-circle' :
                      currentStatus === 'rejected' ? 'cancel' :
                      currentStatus === 'cancelled' ? 'block' : 'check-circle'} 
                size={16} 
                color="#ffffff" 
              />
              <Text style={styles.statusText}>{getStatusText(currentStatus)}</Text>
            </LinearGradient>
          </View>

          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{product.category}</Text>
          </View>
        </View>
      </View>
    );
  };

  const renderProductInfo = () => (
    <View style={styles.infoCard}>
      <Text style={styles.productName}>{product.name}</Text>
      
      <View style={styles.priceContainer}>
        <View style={styles.priceSection}>
                      <Text style={styles.currencySymbol}>Rs</Text>
          <Text style={styles.price}>{product.price}</Text>
          <Text style={styles.priceUnit}>/ {product.timePeriod} Days</Text>
        </View>
      </View>

      <View style={styles.detailsContainer}>
        <View style={styles.detailRow}>
          <View style={styles.detailIconContainer}>
            <MaterialIcons name="location-on" size={20} color="#036969" />
          </View>
          <View style={styles.detailContent}>
            <Text style={styles.detailLabel}>Location</Text>
            <Text 
              style={styles.detailValue}
            >
              {product.location}
            </Text>
          </View>
        </View>

        <View style={styles.detailRow}>
          <View style={styles.detailIconContainer}>
            <MaterialIcons name="schedule" size={20} color="#036969" />
          </View>
          <View style={styles.detailContent}>
            <Text style={styles.detailLabel}> Rental</Text>
            <Text style={styles.detailValue}>{product.timePeriod} Days</Text>
          </View>
        </View>

        <View style={styles.detailRow}>
          <View style={styles.detailIconContainer}>
            <MaterialIcons name="verified-user" size={20} color="#036969" />
          </View>
          <View style={styles.detailContent}>
            <Text style={styles.detailLabel}>Owner Status</Text>
            <Text style={styles.detailValue}>Verified Owner</Text>
          </View>
        </View>
      </View>

      <View style={styles.descriptionSection}>
        <Text style={styles.descriptionTitle}>Description</Text>
        <Text style={styles.descriptionText}>{product.description}</Text>
      </View>
    </View>
  );

  const renderOwnerInfo = () => (
    <View style={styles.ownerCard}>
      <Text style={styles.ownerTitle}>About the Owner</Text>
      
     
      <View style={styles.ownerContent}>
        <View style={styles.ownerAvatar}>
          {product?.ownerID?.personalPicture ? (
            <Image 
              source={{ uri: getImageUrl(product.ownerID.personalPicture) }} 
              style={styles.ownerAvatarImage}
              onError={() => console.log('Failed to load owner image')}
            />
          ) : (
            <MaterialIcons name="person" size={32} color="#036969" />
          )}
        </View>
        <View style={styles.ownerDetails}>
          <Text style={styles.ownerName}>
            {product?.ownerID?.username || 'Product Owner'}
          </Text>
          <View style={styles.ownerStats}>
            <MaterialIcons name="star" size={16} color="#f39c12" />
            <Text style={styles.ownerRating}>
              {ownerStats?.rating ? `${ownerStats.rating.toFixed(1)} rating` : 'No rating yet'}
            </Text>
            <Text style={styles.ownerSeparator}>•</Text>
            <Text style={styles.ownerProducts}>
              {ownerStats ? `${ownerStats.totalProducts} products` : 'Loading...'}
            </Text>
          </View>
          {(ownerStats?.location || product?.ownerID?.location) && (
            <View style={styles.ownerLocation}>
              <MaterialIcons name="location-on" size={14} color="#7fb3b3" />
              <Text 
                style={styles.ownerLocationText}
              >
                {ownerStats?.location || product?.ownerID?.location}
              </Text>
            </View>
          )}
          
          {(ownerStats?.phone || product?.ownerID?.phone) && (
            <View style={styles.ownerPhone}>
              <MaterialIcons name="phone" size={14} color="#7fb3b3" />
              <Text style={styles.ownerPhoneText}>
                {ownerStats?.phone || product?.ownerID?.phone}
              </Text>
            </View>
          )}
        </View>
      </View>

      
      {(ownerStats?.socialMedia?.facebook || ownerStats?.socialMedia?.instagram) && (
        <View style={styles.socialMediaSection}>
          <Text style={styles.socialMediaTitle}>Social Media Profiles</Text>
          
          <View style={styles.socialMediaLinks}>
            {ownerStats?.socialMedia?.facebook && (
              <TouchableOpacity 
                style={styles.socialMediaButton}
                onPress={() => handleOpenSocialMedia(ownerStats.socialMedia.facebook, 'facebook')}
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
            
            {ownerStats?.socialMedia?.instagram && (
              <TouchableOpacity 
                style={styles.socialMediaButton}
                onPress={() => handleOpenSocialMedia(ownerStats.socialMedia.instagram, 'instagram')}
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

      
      <View style={styles.chatButtonContainer}>
        <StartChatButton
          productId={product?._id}
          otherUserId={product?.ownerID?._id}
          productName={product?.name}
          style={styles.chatButton}
        />
      </View>

      
      <View style={styles.reportUserContainer}>
        <TouchableOpacity 
          style={styles.reportUserButton}
          onPress={() => handleReportUser(product?.ownerID?._id, 'owner', product?.ownerID?.username || 'Product Owner')}
          disabled={reportingUser === product?.ownerID?._id}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#e74c3c', '#c0392b']}
            style={styles.reportUserButtonGradient}
          >
            {reportingUser === product?.ownerID?._id ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <MaterialIcons name="warning" size={18} color="#ffffff" />
            )}
            <Text style={styles.reportUserButtonText}>
              {reportingUser === product?.ownerID?._id ? 'Reporting...' : 'Report Owner'}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderActionButton = () => {
    const currentStatus = getCurrentStatus();
    const canRequest = canMakeRequest();

    if (!canRequest) {
      return (
        <View style={styles.actionContainer}>
          <View style={styles.requestedContainer}>
            <LinearGradient
              colors={[getStatusColor(currentStatus), getStatusColor(currentStatus)]}
              style={styles.requestedButton}
            >
              <MaterialIcons 
                name={currentStatus === 'pending' ? 'schedule' : 
                      currentStatus === 'accepted' ? 'check-circle' :
                      currentStatus === 'rejected' ? 'cancel' :
                      currentStatus === 'cancelled' ? 'block' : 'schedule'} 
                size={20} 
                color="#ffffff" 
              />
              <Text style={styles.requestedButtonText}>{getStatusText(currentStatus)}</Text>
            </LinearGradient>
            <Text style={styles.requestedSubtext}>
              {currentStatus === 'pending' ? 'Your rental request is pending owner approval' :
               currentStatus === 'accepted' ? 'Your rental request has been approved!' :
               currentStatus === 'completed' ? 'Your rental has been completed successfully' :
               currentStatus === 'rejected' ? 'Your rental request was rejected' :
               currentStatus === 'cancelled' ? 'Your scheduled rental request was cancelled by the owner' :
               'Request status unknown'}
            </Text>
          </View>
        </View>
      );
    }
    
    return (
      <View style={styles.actionContainer}>
        <TouchableOpacity
          style={[styles.rentButton, requesting && styles.rentButtonDisabled]}
          onPress={handleRentProduct}
          disabled={requesting}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#036969', '#0b7f7f', '#139494']}
            style={styles.rentButtonGradient}
          >
            {requesting ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color="#ffffff" />
                <Text style={styles.rentButtonText}>Sending Request...</Text>
              </View>
            ) : (
              <>
                <MaterialIcons name="shopping-cart" size={20} color="#ffffff" />
                <Text style={styles.rentButtonText}>
                  {currentStatus === 'rejected' || currentStatus === 'cancelled' ? 'Request Again' : 'Rent This Product'}
                </Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return (
      <LinearGradient
        colors={['#e6f5f5', '#f0f9f9']}
        style={[styles.container, styles.center]}
      >
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#036969" />
          <Text style={styles.loadingText}>Loading product details...</Text>
        </View>
      </LinearGradient>
    );
  }

  if (error) {
    return (
      <LinearGradient
        colors={['#e6f5f5', '#f0f9f9']}
        style={[styles.container, styles.center]}
      >
        <View style={styles.errorContainer}>
          <MaterialIcons name="error-outline" size={64} color="#094d4d" />
          <Text style={styles.errorTitle}>Something went wrong</Text>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadProductData}>
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    );
  }

  if (!product) {
    return (
      <LinearGradient
        colors={['#e6f5f5', '#f0f9f9']}
        style={[styles.container, styles.center]}
      >
        <View style={styles.errorContainer}>
          <MaterialIcons name="search-off" size={64} color="#094d4d" />
          <Text style={styles.errorTitle}>Product Not Found</Text>
          <Text style={styles.errorText}>This product may have been removed or is no longer available.</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    );
  }

  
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
      <View style={styles.reportModalOverlay}>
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

  return (
    <LinearGradient
      colors={['#e6f5f5', '#f0f9f9', '#e6f5f5']}
      style={styles.container}
    >
      {renderHeader()}
      
      <ScrollView 
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        bounces={true}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#036969']}
          />
        }
      >
        {renderProductImage()}
        {renderProductInfo()}
        {renderOwnerInfo()}
        
        <View style={styles.bottomPadding} />
      </ScrollView>
      
      {renderActionButton()}
      
      
      {showSchedulingOptions && (
        <View style={styles.modalOverlay}>
          <View style={styles.schedulingModal}>
            <LinearGradient
              colors={['#ffffff', '#f8f9fa']}
              style={styles.modalContent}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Choose Rental Type</Text>
                <TouchableOpacity 
                  onPress={() => setShowSchedulingOptions(false)}
                  style={styles.closeButton}
                >
                  <MaterialIcons name="close" size={24} color="#094d4d" />
                </TouchableOpacity>
              </View>
              
              <View style={styles.rentalOptions}>
                
                <TouchableOpacity 
                  style={[styles.rentalOption, !isScheduled && styles.selectedOption]}
                  onPress={() => setIsScheduled(false)}
                >
                  <View style={styles.optionHeader}>
                    <MaterialIcons 
                      name="flash-on" 
                      size={24} 
                      color={!isScheduled ? '#ffffff' : '#036969'} 
                    />
                    <Text style={[styles.optionTitle, !isScheduled && styles.selectedOptionText]}>
                      Rent Now
                    </Text>
                  </View>
                  <Text style={[styles.optionDescription, !isScheduled && styles.selectedOptionText]}>
                    Start renting immediately for {product?.timePeriod || 7} days
                  </Text>
                </TouchableOpacity>
                
                
                <TouchableOpacity 
                  style={[styles.rentalOption, isScheduled && styles.selectedOption]}
                  onPress={() => setIsScheduled(true)}
                >
                  <View style={styles.optionHeader}>
                    <MaterialIcons 
                      name="schedule" 
                      size={24} 
                      color={isScheduled ? '#ffffff' : '#036969'} 
                    />
                    <Text style={[styles.optionTitle, isScheduled && styles.selectedOptionText]}>
                      Schedule Rental
                    </Text>
                  </View>
                  <Text style={[styles.optionDescription, isScheduled && styles.selectedOptionText]}>
                    Choose your preferred dates and duration
                  </Text>
                </TouchableOpacity>
              </View>
              
              
              {isScheduled && (
                <ScrollView 
                  style={styles.schedulingScrollView}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.schedulingScrollContent}
                >
                  <View style={styles.schedulingForm}>
                    <Text style={styles.formTitle}>Select Rental Period</Text>
                    
                    <View style={styles.dateRow}>
                      <View style={styles.dateInput}>
                        <Text style={styles.dateLabel}>Start Date</Text>
                        <TouchableOpacity 
                          style={styles.dateButton}
                          onPress={() => setShowStartDatePicker(true)}
                        >
                          <Text style={styles.dateButtonText}>
                            {scheduledStartDate.toLocaleDateString()}
                          </Text>
                          <MaterialIcons name="calendar-today" size={20} color="#036969" />
                        </TouchableOpacity>
                      </View>
                      
                      <View style={styles.dateInput}>
                        <Text style={styles.dateLabel}>End Date</Text>
                        <TouchableOpacity 
                          style={styles.dateButton}
                          onPress={() => setShowEndDatePicker(true)}
                        >
                          <Text style={styles.dateButtonText}>
                            {scheduledEndDate.toLocaleDateString()}
                          </Text>
                          <MaterialIcons name="calendar-today" size={20} color="#036969" />
                        </TouchableOpacity>
                      </View>
                    </View>
                    
                    <View style={styles.durationInput}>
                      <Text style={styles.dateLabel}>Duration (Days)</Text>
                      <View style={styles.durationSelector}>
                        <TouchableOpacity 
                          style={styles.durationButton}
                          onPress={() => {
                            const newDuration = Math.max(1, scheduledDuration - 1);
                            console.log('Decrementing duration from', scheduledDuration, 'to', newDuration);
                            setScheduledDuration(newDuration);
                            // Update end date based on new duration
                            const newEndDate = new Date(scheduledStartDate);
                            newEndDate.setDate(newEndDate.getDate() + newDuration);
                            setScheduledEndDate(newEndDate);
                          }}
                        >
                          <MaterialIcons name="remove" size={20} color="#036969" />
                        </TouchableOpacity>
                        <Text style={styles.durationValue}>
                          {Math.max(1, Math.min(scheduledDuration || 1, 365))}
                        </Text>
                        <TouchableOpacity 
                          style={styles.durationButton}
                          onPress={() => {
                            const newDuration = Math.min(scheduledDuration + 1, 365); // Max 1 year
                            console.log('Incrementing duration from', scheduledDuration, 'to', newDuration);
                            setScheduledDuration(newDuration);
                            // Update end date based on new duration
                            const newEndDate = new Date(scheduledStartDate);
                            newEndDate.setDate(newEndDate.getDate() + newDuration);
                            setScheduledEndDate(newEndDate);
                          }}
                        >
                          <MaterialIcons name="add" size={20} color="#036969" />
                        </TouchableOpacity>
                      </View>
                    </View>
                    
                    
                    {product?.price && (
                      <View style={styles.totalPriceContainer}>
                        <Text style={styles.originalPriceText}>
                          Original Price: Rs {product.price} for {product.timePeriod} days
                        </Text>
                        <Text style={styles.durationInfoText}>
                          Selected Duration: {Math.max(1, Math.min(scheduledDuration || 1, 365))} days
                        </Text>
                        <Text style={styles.totalPriceText}>
                          Total Price: Rs {((product.price / product.timePeriod) * Math.max(1, Math.min(scheduledDuration || 1, 365))).toFixed(2)}
                        </Text>
                      </View>
                    )}
                  </View>
                </ScrollView>
              )}
              
              <View style={styles.modalActions}>
                <TouchableOpacity 
                  style={[styles.confirmButton, requesting && styles.confirmButtonDisabled]}
                  onPress={submitRentalRequest}
                  disabled={requesting}
                >
                  <LinearGradient
                    colors={['#036969', '#0b7f7f']}
                    style={styles.confirmButtonGradient}
                  >
                    <MaterialIcons name="send" size={20} color="#ffffff" />
                    <Text style={styles.confirmButtonText}>
                      {requesting ? 'Sending...' : 'Send Request'}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.cancelButton}
                  onPress={() => setShowSchedulingOptions(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
              </View>
              

            </LinearGradient>
          </View>
        </View>
      )}
      
      
      {showStartDatePicker && (
        <DateTimePicker
          value={scheduledStartDate}
          mode="date"
          display="default"
          onChange={handleStartDateChange}
          minimumDate={new Date()}
        />
      )}
      
      {showEndDatePicker && (
        <DateTimePicker
          value={scheduledEndDate}
          mode="date"
          display="default"
          onChange={handleEndDateChange}
          minimumDate={scheduledStartDate}
        />
      )}
      
      {renderReportModal()}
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

  loadingContainer: {
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#0e3030',
    fontWeight: '500',
  },

  errorContainer: {
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0e3030',
    marginTop: 16,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 16,
    color: '#094d4d',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: '#036969',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginRight: 12,
  },
  retryButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 16,
  },
  backButton: {
    backgroundColor: '#036969',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 16,
  },

  headerContainer: {
    position: 'relative',
    zIndex: 10,
  },
  headerGradient: {
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 16,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    flex: 1,
    textAlign: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },

  scrollContainer: {
    flex: 1,
  },

  imageSection: {
    paddingHorizontal: 20,
    marginTop: -10,
  },
  imageContainer: {
    position: 'relative',
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#ffffff',
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  imageLoadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0f9f9',
    zIndex: 1,
  },
  productImage: {
    width: '100%',
    height: 250,
  },
  statusBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    borderRadius: 20,
    overflow: 'hidden',
  },
  statusBadgeGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  statusText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  categoryBadge: {
    position: 'absolute',
    top: 16,
    left: 16,
    backgroundColor: 'rgba(3, 105, 105, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  categoryText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },

  infoCard: {
    backgroundColor: '#ffffff',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  productName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0e3030',
    marginBottom: 16,
  },

  priceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  priceSection: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  currencySymbol: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#036969',
  },
  price: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#036969',
    marginLeft: 4,
  },
  priceUnit: {
    fontSize: 16,
    color: '#094d4d',
    marginLeft: 8,
  },

  detailsContainer: {
    marginBottom: 24,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f9f9',
  },
  detailIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f9f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 14,
    color: '#094d4d',
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0e3030',
  },

  descriptionSection: {
    paddingTop: 8,
  },
  descriptionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0e3030',
    marginBottom: 12,
  },
  descriptionText: {
    fontSize: 16,
    color: '#094d4d',
    lineHeight: 24,
  },

  ownerCard: {
    backgroundColor: '#ffffff',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  ownerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0e3030',
    marginBottom: 16,
  },
  ownerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ownerAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f0f9f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  ownerDetails: {
    flex: 1,
  },
  ownerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0e3030',
    marginBottom: 4,
  },
  ownerStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ownerRating: {
    fontSize: 14,
    color: '#094d4d',
    marginLeft: 4,
  },
  ownerSeparator: {
    fontSize: 14,
    color: '#094d4d',
    marginHorizontal: 8,
  },
  ownerProducts: {
    fontSize: 14,
    color: '#094d4d',
  },
  ownerAvatarImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  ownerLocation: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 4,
    flex: 1,
  },
  ownerLocationText: {
    fontSize: 12,
    color: '#7fb3b3',
    marginLeft: 4,
    flex: 1,
    flexWrap: 'wrap',
  },
  ownerPhone: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  ownerPhoneText: {
    fontSize: 12,
    color: '#7fb3b3',
    marginLeft: 4,
  },
  chatButtonContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f9f9',
  },
  chatButton: {
    width: '100%',
    paddingVertical: 14,
  },

  actionContainer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingBottom: 30,
  },
  rentButton: {
    borderRadius: 12,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  rentButtonDisabled: {
    opacity: 0.7,
  },
  rentButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
  },
  rentButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    marginLeft: 8,
  },
  requestedContainer: {
    alignItems: 'center',
  },
  requestedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    width: '100%',
    marginBottom: 8,
  },
  requestedButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    marginLeft: 8,
  },
  requestedSubtext: {
    fontSize: 14,
    color: '#094d4d',
    textAlign: 'center',
  },

  bottomPadding: {
    height: 20,
  },

  socialMediaSection: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f9f9',
  },
  socialMediaTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0e3030',
    marginBottom: 8,
  },
  socialMediaLinks: {
    gap: 12,
  },
  socialMediaButton: {
    borderRadius: 12,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  socialMediaButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
  },
  socialMediaButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },

  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  schedulingModal: {
    width: '80%',
    maxHeight: '90%',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 15,
  },
  modalContent: {
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0e3030',
  },
  closeButton: {
    padding: 8,
  },
  rentalOptions: {
    gap: 16,
  },
  rentalOption: {
    backgroundColor: '#f0f9f9',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  selectedOption: {
    borderColor: '#036969',
    borderWidth: 1,
  },
  optionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0e3030',
    marginLeft: 12,
  },
  selectedOptionText: {
    color: '#036969',
  },
  optionDescription: {
    fontSize: 14,
    color: '#094d4d',
    lineHeight: 20,
  },
  schedulingScrollView: {
    maxHeight: '40%',
  },
  schedulingScrollContent: {
    paddingBottom: 20,
  },
  schedulingForm: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f9f9',
  },
  formTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0e3030',
    marginBottom: 16,
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  dateInput: {
    flex: 1,
    marginHorizontal: 4,
  },
  dateLabel: {
    fontSize: 14,
    color: '#094d4d',
    marginBottom: 4,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f0f9f9',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#036969',
  },
  dateButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0e3030',
  },
  durationInput: {
    marginTop: 16,
  },
  durationSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f9f9',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#036969',
  },
  durationButton: {
    padding: 8,
  },
  durationValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0e3030',
    marginHorizontal: 12,
  },
  totalPriceContainer: {
    marginTop: 20,
    marginBottom: 20,
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#036969',
    alignItems: 'center',
  },
  originalPriceText: {
    fontSize: 14,
    color: '#7fb3b3',
    fontWeight: '500',
    marginBottom: 8,
    textAlign: 'center',
  },
  totalPriceText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2e7d32',
    marginBottom: 8,
  },
  durationInfoText: {
    fontSize: 14,
    color: '#036969',
    fontWeight: '500',
    marginBottom: 8,
  },
  modalActions: {
    flexDirection: 'column',
    justifyContent: 'space-around',
    marginTop: 20,
    paddingTop: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f9f9',
    backgroundColor: '#ffffff',
    minHeight: 120,
  },
  cancelButton: {
    backgroundColor: '#e0e0e0',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 8,
    flex: 1,
    marginTop: 0,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    color: '#0e3030',
    fontSize: 14,
    fontWeight: '600',
  },
  confirmButton: {
    backgroundColor: '#036969',
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderRadius: 8,
    flex: 1,
    marginBottom: 10,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  confirmButtonDisabled: {
    opacity: 0.7,
  },
  confirmButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    width: '100%',
  },
  confirmButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },

  // Report User Button Styles
  reportUserContainer: {
    marginTop: 16,
    marginBottom: 20,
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

  // Report Modal Styles
  reportModalOverlay: {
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

});

export default RenterProductDetailsScreen;