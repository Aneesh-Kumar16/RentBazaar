import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Image, ActivityIndicator, Alert,ScrollView,RefreshControl,Dimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter, useLocalSearchParams, useNavigation, useFocusEffect } from 'expo-router';
import { MaterialIcons, Ionicons, FontAwesome } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Logout from '../Logout';
import RatingBanner from '../../components/RatingBanner';
import ratingService from '../../services/ratingService';
import { useMyContext } from '../context/MyContext';

const { width } = Dimensions.get('window');

const OwnerDashboard = () => {
  const router = useRouter();
  const navigation = useNavigation();
  const params = useLocalSearchParams();
  const { currentRole, defaultRole, isRoleSwitched } = useMyContext();
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [ownerRequests, setOwnerRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [ownerName, setOwnerName] = useState('Owner');
  const [pendingRatings, setPendingRatings] = useState([]);

  const toggleDropdown = () => {
    setShowDropdown(prev => !prev);
  };

  const API_URL = 'http://172.16.182.244:3000/api/products/';
  const REQUESTS_API_URL = 'http://172.16.182.244:3000/rentalRequests/';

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

  useFocusEffect(
    useCallback(() => {
      const checkAuthAndFetch = async () => {
        const token = await AsyncStorage.getItem('token');
        if (token) {
          fetchOwnerData();
        } else {
          console.log('No authentication token found on focus, skipping user data fetch');
        }
      };
      
      checkAuthAndFetch();
    }, [])
  );

  useEffect(() => {
    const loadData = async () => {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        console.log('No authentication token found, skipping data load');
        setLoading(false);
        return;
      }
      
      setLoading(true);
      
      try {
        await fetchOwnerData();
        await fetchProducts();
        await fetchOwnerRequests();
        await fetchPendingRatings();
      } catch (error) {
        console.error('Error in data loading:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [params.refresh]);

  useEffect(() => {
    filterAvailableProducts();
  }, [products]);

  useEffect(() => {
    console.log('=== OWNER DASHBOARD: Role check ===');
    console.log('Current role:', currentRole);
    console.log('Default role:', defaultRole);
    console.log('Is role switched:', currentRole !== defaultRole);
    
    if (currentRole === 'renter' && currentRole !== defaultRole) {
      console.log('User switched to renter role, redirecting to RenterDashboard');
      router.replace('/(renter)/RenterDashboard');
    }
  }, [currentRole, defaultRole, router]);

  useEffect(() => {
    if (currentRole) {
      const checkAuthAndRefetch = async () => {
        const token = await AsyncStorage.getItem('token');
        if (token) {
          console.log('Role changed, refetching products. Current role:', currentRole);
          fetchProducts();
        } else {
          console.log('Role changed but no token found, skipping refetch');
        }
      };
      
      checkAuthAndRefetch();
    }
  }, [currentRole]);

  const fetchOwnerData = async () => {
    try {
      const storedName = await AsyncStorage.getItem('userName');
      if (storedName) {
        setOwnerName(storedName);
        console.log('Owner name fetched from AsyncStorage:', storedName);
      } else {
        console.log('No userName found in AsyncStorage, using default');
        setOwnerName('User');
      }
    } catch (error) {
      console.log('Error fetching owner data:', error);
      setOwnerName('User');
    }
  };

  const fetchOwnerRequests = async () => {
    const token = await AsyncStorage.getItem('token');
    if (!token) {
      console.log('No authentication token found, skipping owner requests fetch');
      setOwnerRequests([]);
      return;
    }
    
    const ownerID = await AsyncStorage.getItem('userId');
    
    try {
      // console.log('Fetching owner requests');
      const response = await fetch(REQUESTS_API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        const ownerRequests = data.filter(request => 
          request.ownerID?.toString() === ownerID?.toString() ||
          request.ownerID?._id?.toString() === ownerID?.toString()
        );
        setOwnerRequests(ownerRequests);
        // console.log('Owner requests set:', ownerRequests.length);
      } else {
        if (response.status === 401) {
          console.log('Authentication error in owner requests, user likely logged out');
        } else {
          console.log('Failed to fetch owner requests:', data.message);
        }
        setOwnerRequests([]);
      }
    } catch (error) {
      console.error('Error fetching owner requests:', error);
      if (error.message && error.message.includes('401')) {
        console.log('Authentication error in owner requests, user likely logged out');
      }
      setOwnerRequests([]);
    }
  };

  const fetchProducts = async () => {
    const token = await AsyncStorage.getItem('token');
    if (!token) {
      console.log('No authentication token found, skipping products fetch');
      setProducts([]);
      return;
    }

    try {
      const response = await fetch(`${API_URL}owner`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        console.log('Owner products from API:', data.length);
        console.log('Sample product with rental status:', data[0]?.rentalStatus);
        setProducts(data);
      } else {
        if (response.status === 401) {
          console.log('Authentication error in products fetch, user likely logged out');
        } else {
          Alert.alert('Error', data.message || 'Failed to fetch products.');
        }
        setProducts([]);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      if (error.message && error.message.includes('401')) {
        console.log('Authentication error in products fetch, user likely logged out');
      } else {
        Alert.alert('Network Error', 'Unable to connect to server. Please check your connection.');
      }
      setProducts([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const filterAvailableProducts = () => {
    console.log('Filtering products. Total products:', products.length);
    
    const currentDate = new Date();
    
    // Filter products based on their rental status
    const availableProducts = products.filter(product => {
      const rentalStatus = product.rentalStatus;
      
      // If no rental status, product is available
      if (!rentalStatus) {
        return true;
      }
      
      // If rental is active, product is unavailable
      if (rentalStatus.status === 'active') {
        return false;
      }
      
      // If rental is accepted and scheduled, check if scheduled period has started
      if (rentalStatus.status === 'accepted' && rentalStatus.isScheduled) {
        if (rentalStatus.scheduledStartDate) {
          const scheduledStart = new Date(rentalStatus.scheduledStartDate);
          // If scheduled period has started, product is unavailable
          if (currentDate >= scheduledStart) {
            return false;
          }
        }
        // Scheduled period hasn't started yet, product is still available
        return true;
      }
      
      // If rental is accepted but not scheduled (immediate rental), product is unavailable
      if (rentalStatus.status === 'accepted' && !rentalStatus.isScheduled) {
        return false;
      }
      
      // For pending rentals, product is still available
      if (rentalStatus.status === 'pending') {
        return true;
      }
      
      // Default to available for any other status
      return true;
    });
    
    console.log('Available products after filtering:', availableProducts.length);
    setFilteredProducts(availableProducts);
  };

  const fetchPendingRatings = async () => {
    try {
      // Check if user is still authenticated
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        console.log('No authentication token found, skipping pending ratings fetch');
        setPendingRatings([]);
        return;
      }
      
      const ratings = await ratingService.getPendingRatings();
      setPendingRatings(ratings);
    } catch (error) {
      console.error('Error fetching pending ratings:', error);
      // Don't log error for authentication failures after logout
      if (error.message && error.message.includes('401')) {
        console.log('Authentication error in pending ratings, user likely logged out');
      }
      setPendingRatings([]);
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
    Promise.all([fetchOwnerData(), fetchProducts(), fetchOwnerRequests(), fetchPendingRatings()]).finally(() => {
      console.log('Refresh completed');
      setRefreshing(false);
    });
  };

  const handleProductPress = (productId) => {
    router.push({
      pathname: '/OwnerProductDetailsScreen',
      params: { productId, userType: 'owner' },
    });
  };

  const handleAddProduct = () => {
    router.push('/AddProductScreen');
  };


  if (loading) {
    return (
      <LinearGradient
        colors={['#e6f5f5', '#f0f9f9']}
        style={[styles.container, styles.center]}
      >
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#036969" />
          <Text style={styles.loadingText}>Loading your inventory...</Text>
        </View>
      </LinearGradient>
    );
  }

  const RupeeIcon = () => (
    <View style={styles.currencyIconContainer}>
      <Text style={styles.currencyIcon}>Rs</Text>
    </View>
  );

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
            <View style={styles.welcomeContainer}>
              <Text style={styles.welcomeText}>Welcome back, {ownerName}!</Text>
            </View>
          </View>
          <TouchableOpacity onPress={toggleDropdown} style={styles.profileButton}>
            <MaterialIcons name="account-circle" size={28} color="#ffffff" />
            <MaterialIcons 
              name={showDropdown ? "keyboard-arrow-up" : "keyboard-arrow-down"} 
              size={16} 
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
              onPress={() => {
                setShowDropdown(false);
                router.push('/ProfileScreen');
              }}
            >
              <MaterialIcons name="person" size={18} color="#ffffff" />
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
  );


  const renderProductCard = ({ item }) => (
    <TouchableOpacity
      style={styles.productCard}
      activeOpacity={0.8}
    >
      <View style={styles.productImageContainer}>
        <Image
          source={{ uri: `http://172.16.182.244:3000/uploads/${item.image}` }}
          style={styles.productImage}
        />
        <View style={styles.statusBadge}>
          <Text style={styles.statusText}>
            {filteredProducts.some(p => p._id === item._id) ? 'Available' : 'Rented'}
          </Text>
        </View>
      </View>
      
      <View style={styles.productDetails}>
        <View style={styles.productHeader}>
          <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
          <View style={styles.priceContainer}>
            <Text style={styles.currencySymbol}>Rs</Text>
            <Text style={styles.productPrice}>{item.price}</Text>
            <Text style={styles.priceUnit}>/{item.timePeriod} days</Text>
          </View>
        </View>
        
        <View style={styles.productMeta}>
          <View style={styles.locationContainer}>
            <Ionicons name="location" size={12} color="#094d4d" />
            <Text 
              style={styles.productLocation}
            >
              {item.location}
            </Text>
          </View>
        </View>
        
        <View style={styles.productActions}>
          <TouchableOpacity style={styles.actionButton} onPress={() => handleProductPress(item._id)}>
            <MaterialIcons name="visibility" size={14} color="#036969" />
            <Text style={styles.actionButtonText}>View</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton} onPress={() => router.push(`/EditProductScreen?productId=${item._id}`)}>
            <MaterialIcons name="edit" size={14} color="#036969" />
            <Text style={styles.actionButtonText}>Edit</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyStateContainer}>
      <View style={styles.emptyStateCard}>
        <View style={styles.emptyStateIcon}>
          <MaterialIcons name="inventory-2" size={64} color="#0b7f7f" />
        </View>
        <Text style={styles.emptyStateTitle}>Start Your Rental Business!</Text>
        <Text style={styles.emptyStateMessage}>
          You haven't added any products yet. List your first item and start earning money from rentals.
        </Text>
        <TouchableOpacity style={styles.emptyStateButton} onPress={handleAddProduct}>
          <MaterialIcons name="add" size={18} color="#036969" />
          <Text style={styles.emptyStateButtonText}>Add Your First Item</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderFloatingActionButton = () => (
    <TouchableOpacity 
      style={styles.fab} 
      onPress={handleAddProduct}
      activeOpacity={0.8}
    >
      <LinearGradient
        colors={['#036969', '#0b7f7f']}
        style={styles.fabGradient}
      >
        <MaterialIcons name="add" size={28} color="#ffffff" />
      </LinearGradient>
    </TouchableOpacity>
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
        
        <RatingBanner 
          pendingRatings={pendingRatings.filter(rating => rating.reviewType === 'owner_to_renter')}
          onRatingSubmitted={fetchPendingRatings}
        />
        
        <View style={styles.inventorySection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>My Inventory</Text>
          </View>
          
          {filteredProducts.length === 0 ? (
            renderEmptyState()
          ) : (
            <FlatList
              data={filteredProducts}
              keyExtractor={(item, index) => {
              const id = item?.id || item?._id;
              return id ? `${id}-${index}` : `product-${index}-${Date.now()}`;
            }}
              renderItem={renderProductCard}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>
      </ScrollView>
      
      {filteredProducts.length > 0 && renderFloatingActionButton()}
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
    marginBottom: 16,
    position: 'relative',
  },
  headerGradient: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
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
    width: 36,
    height: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  logoText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  welcomeContainer: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 16,
    color: '#ffffff',
    fontWeight: '500',
  },
  profileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  dropdown: {
    position: 'absolute',
    top: 80,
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
    padding: 8,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  dropdownItemText: {
    color: '#ffffff',
    marginLeft: 8,
    fontSize: 15,
    fontWeight: '500',
  },
  logoutCustomStyle: {
    marginTop: 4,
  },
  

  
  inventorySection: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0e3030',
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewAllText: {
    fontSize: 14,
    color: '#036969',
    fontWeight: '600',
    marginRight: 4,
  },
  
  productCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    borderWidth: 1,
    borderColor: '#e0f0f0',
  },
  productImageContainer: {
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: 160,
  },
  statusBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#036969',
  },
  statusText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
  },
  productDetails: {
    padding: 12,
  },
  productHeader: {
    marginBottom: 8,
  },
  productName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0e3030',
    marginBottom: 6,
    lineHeight: 20,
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
    marginLeft: 2,
  },
  productMeta: {
    marginBottom: 10,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  productLocation: {
    fontSize: 12,
    color: '#094d4d',
    marginLeft: 4,
    flex: 1,
  },
  productActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f9f9',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  actionButtonText: {
    color: '#036969',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  
  emptyStateContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyStateCard: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 24,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    width: '100%',
    borderWidth: 1,
    borderColor: '#e0f0f0',
  },
  emptyStateIcon: {
    width: 80,
    height: 80,
    backgroundColor: '#f0f9f9',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0e3030',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateMessage: {
    fontSize: 14,
    color: '#094d4d',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  emptyStateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f9f9',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0f0f0',
  },
  emptyStateButtonText: {
    color: '#036969',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 20,
    borderRadius: 28,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  fabGradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default OwnerDashboard;