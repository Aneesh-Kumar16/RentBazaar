import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Image, ActivityIndicator, Alert,ScrollView, RefreshControl, TextInput, Dimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter, useLocalSearchParams, useFocusEffect, useNavigation } from 'expo-router';
import { MaterialIcons, Ionicons, FontAwesome } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Logout from '../Logout';
import RatingBanner from '../../components/RatingBanner';
import ratingService from '../../services/ratingService';
import { useMyContext } from '../context/MyContext';
import { getCurrentLocation, calculateDistance } from '../../services/locationService';

const { width } = Dimensions.get('window');

const RenterDashboard = () => {
  const router = useRouter();
  const navigation = useNavigation();
  const params = useLocalSearchParams();
  const { currentRole, defaultRole, isRoleSwitched } = useMyContext();
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [userRequests, setUserRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [renterName, setRenterName] = useState('Renter');
  const [pendingRatings, setPendingRatings] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [selectedDistance, setSelectedDistance] = useState('All');
  const [selectedCity, setSelectedCity] = useState('All');
  const [locationLoading, setLocationLoading] = useState(false);
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);

  const categories = ['All', 'Electronics', 'Furniture', 'Appliances', 'Tools', 'Sports Equipment', 'Other'];
  const distanceOptions = ['All', '10 km', '20 km', '30 km', '40 km', '50 km'];

  // extract city from location string
  const extractCityFromLocation = (location) => {
    if (!location) return 'Unknown';
    
    const cityPatterns = [
      /Karachi/i, /Lahore/i, /Islamabad/i, /Rawalpindi/i, /Faisalabad/i, /Multan/i,
      /Peshawar/i, /Quetta/i, /Sialkot/i, /Gujranwala/i, /Hyderabad/i, /Sukkur/i,
      /Larkana/i, /Nawabshah/i, /Mirpur Khas/i, /Jacobabad/i, /Shikarpur/i,
      /Rahim Yar Khan/i, /Bahawalpur/i, /Sargodha/i, /Jhang/i, /Sheikhupura/i,
      /Gujrat/i, /Kasur/i, /Mardan/i, /Mingora/i, /Nowshera/i, /Kohat/i,
      /Abbottabad/i, /Mansehra/i, /Swat/i, /Chitral/i, /Gilgit/i, /Skardu/i
    ];
    
    for (const pattern of cityPatterns) {
      const match = location.match(pattern);
      if (match) {
        return match[0];
      }
    }
    
    // If no city pattern matches, try to extract the last part before common suffixes
    const parts = location.split(',').map(part => part.trim());
    if (parts.length > 1) {
      // Return the second-to-last part (usually the city)
      return parts[parts.length - 2] || parts[parts.length - 1];
    }
    
    return parts[0] || 'Unknown';
  };

  // get unique cities from products
  const getCityOptions = () => {
    const cities = ['All'];
    const uniqueCities = new Set();
    
    products.forEach(product => {
      const city = extractCityFromLocation(product.location);
      if (city && city !== 'Unknown') {
        uniqueCities.add(city);
      }
    });
    
    return cities.concat(Array.from(uniqueCities).sort());
  };

  const toggleDropdown = () => {
    setShowDropdown(prev => !prev);
  };

  const toggleFilterDropdown = () => {
    setShowFilterDropdown(prev => !prev);
  };

  const handleProfilePress = () => {
    setShowDropdown(false);
    navigation.navigate('ProfileScreen');
  };

  const getUserCurrentLocation = async () => {
    setLocationLoading(true);
    try {
      const location = await getCurrentLocation();
      if (location) {
        setUserLocation(location);
        console.log('User location obtained:', location);
      } else {
        console.log('Failed to get user location');
      }
    } catch (error) {
      console.error('Error getting user location:', error);
    } finally {
      setLocationLoading(false);
    }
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
        await fetchRenterData();
        await fetchProducts();
        await fetchUserRequests();
        await fetchPendingRatings();
      } catch (error) {
        console.error('Error in data loading:', error);
      } finally {
        console.log('Data loading completed, setting loading to false');
        setLoading(false);
      }
    };

    loadData();
  }, [params.refresh]);

  useEffect(() => {
    filterProducts();
  }, [products, searchQuery, selectedCategory, userRequests, userLocation, selectedDistance, selectedCity]);

  useEffect(() => {
    getUserCurrentLocation();
  }, []);

  // Check if user has switched to owner role and redirect if needed
  useEffect(() => {
    console.log('=== RENTER DASHBOARD: Role check ===');
    console.log('Current role:', currentRole);
    console.log('Default role:', defaultRole);
    console.log('Is role switched:', currentRole !== defaultRole);
    
    if (currentRole === 'owner' && currentRole !== defaultRole) {
      console.log('User switched to owner role, redirecting to OwnerDashboard');
      router.replace('/(ownertabs)/OwnerDashboard');
    }
  }, [currentRole, defaultRole, router]);

  // Refetch products when role changes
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

  useEffect(() => {
    if (params.refresh === 'true') {
      const refreshData = async () => {
        await fetchProducts();
        await fetchUserRequests();
      };
      refreshData();
    }
  }, [params.refresh]);

  useFocusEffect(
    useCallback(() => {
      const checkAuthAndFetch = async () => {
        const token = await AsyncStorage.getItem('token');
        if (token) {
          fetchRenterData();
          fetchUserRequests();
        } else {
          console.log('No authentication token found on focus, skipping user requests fetch');
        }
      };
      
      checkAuthAndFetch();
    }, [])
  );

  const fetchRenterData = async () => {
    try {
      const storedName = await AsyncStorage.getItem('userName');
      if (storedName) {
        setRenterName(storedName);
        console.log('Renter name fetched from AsyncStorage:', storedName);
      } else {
        console.log('No userName found in AsyncStorage, using default');
        setRenterName('User');
      }
    } catch (error) {
      console.log('Error fetching renter data:', error);
      setRenterName('User');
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
      console.log('Fetching products...');
      const response = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();
      if (response.ok) {
        const userId = await AsyncStorage.getItem('userId');
        console.log('=== RENTER PRODUCT FETCHING DEBUG ===');
        console.log('All products from API:', data.length);
        console.log('Current user ID:', userId);
        console.log('Current role from context:', currentRole);
        console.log('Default role from context:', defaultRole);
        console.log('Sample product owner ID:', data[0]?.ownerID?._id || data[0]?.ownerID);
        
        let availableProducts;
        
        if (currentRole === 'renter' || !isRoleSwitched()) {
          availableProducts = data.filter(product => {
            const productOwnerId = product.ownerID?._id || product.ownerID;
            const isNotOwnProduct = productOwnerId?.toString() !== userId?.toString();
            console.log(`Product ${product.name}: Owner ID ${productOwnerId}, User ID: ${userId}, Is Not Own: ${isNotOwnProduct}`);
            return isNotOwnProduct;
          });
          console.log('Filtered renter products (excluding own):', availableProducts.length);
        } else {
          availableProducts = data.filter(product => {
            const productOwnerId = product.ownerID?._id || product.ownerID;
            const isOwnProduct = productOwnerId?.toString() === userId?.toString();
            console.log(`Product ${product.name}: Owner ID ${productOwnerId}, User ID: ${userId}, Is Own: ${isOwnProduct}`);
            return isOwnProduct;
          });
          console.log('Filtered owner products:', availableProducts.length);
        }
        
        setProducts(availableProducts);
      } else {
        if (response.status === 401) {
          console.log('Authentication error in products fetch, user likely logged out');
        } else {
          console.error('Products fetch failed:', data);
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
    }
  };

  const fetchUserRequests = async () => {
    const token = await AsyncStorage.getItem('token');
    if (!token) {
      console.log('No authentication token found, skipping user requests fetch');
      setUserRequests([]);
      return;
    }
    
    const userId = await AsyncStorage.getItem('userId');
    
    try {
      const response = await fetch(REQUESTS_API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();
      if (response.ok) {
        const userRequests = data.filter(request => 
          request.renterID?.toString() === userId?.toString() ||
          request.renterID?._id?.toString() === userId?.toString()
        );
        setUserRequests(userRequests);
      } else {
        if (response.status === 401) {
          console.log('Authentication error in user requests, user likely logged out');
        } else {
          console.log('Failed to fetch user requests:', data.message);
        }
        setUserRequests([]);
      }
    } catch (error) {
      console.error('Error fetching user requests:', error);
      if (error.message && error.message.includes('401')) {
        console.log('Authentication error in user requests, user likely logged out');
      }
      setUserRequests([]);
    }
  };

  const fetchPendingRatings = async () => {
    try {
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
      if (error.message && error.message.includes('401')) {
        console.log('Authentication error in pending ratings, user likely logged out');
      }
      setPendingRatings([]);
    }
  };



  const onRefresh = async () => {
    const token = await AsyncStorage.getItem('token');
    if (!token) {
      console.log('No authentication token found, skipping refresh');
      setRefreshing(false);
      return;
    }
    
    setRefreshing(true);
    Promise.all([fetchRenterData(), fetchProducts(), fetchUserRequests(), fetchPendingRatings()]).finally(() => {
      console.log('Refresh completed');
      setRefreshing(false);
      setLoading(false); 
    });
  };

  const filterProducts = () => {
    let filtered = products;

    const requestedProductIds = userRequests
      .filter(req => req.status !== 'rejected' && req.status !== 'cancelled' && req.status !== 'completed') 
      .map(req => req.productID?._id || req.productID);
    
    filtered = filtered.filter(product => {
      const isRequested = requestedProductIds.includes(product._id);
      return !isRequested;
    });

    if (searchQuery.trim()) {
      filtered = filtered.filter(product =>
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.location.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (selectedCategory !== 'All') {
      filtered = filtered.filter(product => product.category === selectedCategory);
    }

    if (selectedCity !== 'All') {
      filtered = filtered.filter(product => {
        const productCity = extractCityFromLocation(product.location);
        return productCity === selectedCity;
      });
    }

    if (userLocation && selectedDistance !== 'All') {
      const maxDistance = parseInt(selectedDistance.replace(' km', ''));
      filtered = filtered.filter(product => {
        if (product.latitude && product.longitude) {
          const distance = calculateDistance(
            userLocation.lat,
            userLocation.lng,
            product.latitude,
            product.longitude
          );
          return distance <= maxDistance;
        }
        return true;
      });
    }

    filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    setFilteredProducts(filtered);
  };

  const handleProductPress = (productId) => {
    router.push({
      pathname: '/RenterProductDetailsScreen',
      params: { 
        productId, 
        userType: 'renter',
        returnScreen: 'RenterDashboard'
      },
    });
  };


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
              <Text style={styles.welcomeText}>Welcome back, {renterName}!</Text>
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
              onPress={handleProfilePress}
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

  const renderSearchAndFilter = () => (
    <View style={styles.searchFilterContainer}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <MaterialIcons name="search" size={18} color="#0b7f7f" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search products, locations..."
          placeholderTextColor="#7fb3b3"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery ? (
          <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearSearchButton}>
            <MaterialIcons name="clear" size={18} color="#7fb3b3" />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Filter Dropdown */}
      <View style={styles.filterDropdownContainer}>
        <TouchableOpacity 
          style={styles.filterDropdownButton}
          onPress={toggleFilterDropdown}
          activeOpacity={0.8}
        >
          <MaterialIcons name="tune" size={18} color="#0b7f7f" />
          <Text style={styles.filterDropdownText}>Filters</Text>
          <MaterialIcons 
            name={showFilterDropdown ? "keyboard-arrow-up" : "keyboard-arrow-down"} 
            size={20} 
            color="#0b7f7f" 
          />
        </TouchableOpacity>

        {showFilterDropdown && (
          <View style={styles.filterDropdownContent}>
            {/* Distance Filter */}
            <View style={styles.filterSection}>
              <View style={styles.filterSectionHeader}>
                <MaterialIcons name="location-on" size={16} color="#0b7f7f" />
                <Text style={styles.filterSectionTitle}>Distance</Text>
                {locationLoading && <ActivityIndicator size="small" color="#0b7f7f" />}
              </View>
              <View style={styles.filterOptionsContainer}>
                {distanceOptions.map((distance) => (
                  <TouchableOpacity
                    key={distance}
                    style={[
                      styles.filterOption,
                      selectedDistance === distance && styles.filterOptionSelected
                    ]}
                    onPress={() => setSelectedDistance(distance)}
                  >
                    <Text style={[
                      styles.filterOptionText,
                      selectedDistance === distance && styles.filterOptionTextSelected
                    ]}>
                      {distance}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* City Filter */}
            <View style={styles.filterSection}>
              <View style={styles.filterSectionHeader}>
                <MaterialIcons name="location-city" size={16} color="#0b7f7f" />
                <Text style={styles.filterSectionTitle}>City</Text>
              </View>
              <View style={styles.filterOptionsContainer}>
                {getCityOptions().map((city) => (
                  <TouchableOpacity
                    key={city}
                    style={[
                      styles.filterOption,
                      selectedCity === city && styles.filterOptionSelected
                    ]}
                    onPress={() => setSelectedCity(city)}
                  >
                    <Text style={[
                      styles.filterOptionText,
                      selectedCity === city && styles.filterOptionTextSelected
                    ]}>
                      {city}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Category Filter */}
            <View style={styles.filterSection}>
              <View style={styles.filterSectionHeader}>
                <MaterialIcons name="category" size={16} color="#0b7f7f" />
                <Text style={styles.filterSectionTitle}>Category</Text>
              </View>
              <View style={styles.filterOptionsContainer}>
                {categories.map((category) => (
                  <TouchableOpacity
                    key={category}
                    style={[
                      styles.filterOption,
                      selectedCategory === category && styles.filterOptionSelected
                    ]}
                    onPress={() => setSelectedCategory(category)}
                  >
                    <Text style={[
                      styles.filterOptionText,
                      selectedCategory === category && styles.filterOptionTextSelected
                    ]}>
                      {category}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Clear Filters Button */}
            <TouchableOpacity 
              style={styles.clearFiltersButton}
              onPress={() => {
                setSelectedDistance('All');
                setSelectedCity('All');
                setSelectedCategory('All');
              }}
            >
              <MaterialIcons name="refresh" size={16} color="#0b7f7f" />
              <Text style={styles.clearFiltersButtonText}>Clear All Filters</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );


  const renderProductCard = ({ item }) => {
    return (
      <TouchableOpacity
        style={styles.productCard}
        activeOpacity={0.8}
        // onPress={() => handleProductPress(item._id)}
      >
        <View style={styles.productImageContainer}>
          <Image
            source={{ uri: `http://172.16.182.244:3000/uploads/${item.image}` }}
            style={styles.productImage}
          />
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryBadgeText}>{item.category}</Text>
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
            {userLocation && item.latitude && item.longitude && (
              <View style={styles.distanceContainer}>
                <Text style={styles.distanceText}>
                  {calculateDistance(userLocation.lat, userLocation.lng, item.latitude, item.longitude).toFixed(1)} km
                </Text>
              </View>
            )}
          </View>
          
          <View style={styles.productFooter}>
            <View style={styles.ownerInfo}>
              <MaterialIcons name="verified" size={14} color="#036969" />
              <Text style={styles.ownerText}>Verified Owner</Text>
            </View>
            
            <TouchableOpacity style={styles.rentButton} onPress={() => handleProductPress(item._id)}>
              <Text style={styles.rentButtonText}>Rent Now</Text> 
              <MaterialIcons name="arrow-forward" size={12} color="#036969" />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyStateContainer}>
      <View style={styles.emptyStateCard}>
        <View style={styles.emptyStateIcon}>
          <MaterialIcons 
            name={searchQuery || selectedCategory !== 'All' || selectedDistance !== 'All' || selectedCity !== 'All' ? "search-off" : "inventory-2"} 
            size={64} 
            color="#0b7f7f" 
          />
        </View>
        <Text style={styles.emptyStateTitle}>
          {searchQuery || selectedCategory !== 'All' || selectedDistance !== 'All' || selectedCity !== 'All'
            ? 'No Results Found' 
            : 'No Items Available'
          }
        </Text>
        <Text style={styles.emptyStateMessage}>
          {searchQuery || selectedCategory !== 'All' || selectedDistance !== 'All' || selectedCity !== 'All'
            ? 'Try adjusting your search or filters to discover more items.'
            : 'New items are added regularly. Check back soon for exciting rental opportunities!'
          }
        </Text>
        {(searchQuery || selectedCategory !== 'All' || selectedDistance !== 'All' || selectedCity !== 'All') && (
          <TouchableOpacity 
            style={styles.clearFiltersButton}
            onPress={() => {
              setSearchQuery('');
              setSelectedCategory('All');
              setSelectedDistance('All');
              setSelectedCity('All');
            }}
          >
            <MaterialIcons name="refresh" size={18} color="#036969" />
            <Text style={styles.clearFiltersButtonText}>Clear Filters</Text>
          </TouchableOpacity>
        )}
      </View>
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
          <Text style={styles.loadingText}>Finding amazing rentals for you...</Text>
        </View>
      </LinearGradient>
    );
  }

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
        {renderSearchAndFilter()}
        
        <RatingBanner 
          pendingRatings={pendingRatings.filter(rating => rating.reviewType === 'renter_to_owner')}
          onRatingSubmitted={fetchPendingRatings}
        />
        
        <View style={styles.productsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {searchQuery || selectedCategory !== 'All' || selectedDistance !== 'All' || selectedCity !== 'All'
                ? `Found ${filteredProducts.length} items`
                : 'Available for Rent'
              }
            </Text>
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
              numColumns={1}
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
  
  searchFilterContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e0f0f0',
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#0e3030',
    paddingVertical: 8,
  },
  clearSearchButton: {
    padding: 4,
  },
  
  // Filter Dropdown Styles
  filterDropdownContainer: {
    position: 'relative',
    zIndex: 10,
  },
  filterDropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0f0f0',
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  filterDropdownText: {
    fontSize: 15,
    color: '#0e3030',
    fontWeight: '600',
    marginLeft: 8,
    flex: 1,
  },
  filterDropdownContent: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0f0f0',
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
    padding: 16,
    marginTop: 4,
  },
  filterSection: {
    marginBottom: 16,
  },
  filterSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  filterSectionTitle: {
    fontSize: 14,
    color: '#0e3030',
    fontWeight: '600',
    marginLeft: 6,
  },
  filterOptionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterOption: {
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e0f0f0',
  },
  filterOptionSelected: {
    backgroundColor: '#036969',
    borderColor: '#036969',
  },
  filterOptionText: {
    fontSize: 13,
    color: '#094d4d',
    fontWeight: '500',
  },
  filterOptionTextSelected: {
    color: '#ffffff',
    fontWeight: '600',
  },
  clearFiltersButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f9f9',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0f0f0',
    marginTop: 8,
  },
  clearFiltersButtonText: {
    color: '#0b7f7f',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  
  
  productsSection: {
    paddingHorizontal: 20,
    paddingBottom: 40,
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
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f9f9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  sortButtonText: {
    fontSize: 14,
    color: '#036969',
    fontWeight: '600',
    marginLeft: 4,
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
  categoryBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(3, 105, 105, 0.9)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryBadgeText: {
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  productLocation: {
    fontSize: 12,
    color: '#094d4d',
    marginLeft: 4,
    flex: 1,
  },
  distanceContainer: {
    marginLeft: 8,
  },
  distanceText: {
    fontSize: 11,
    color: '#036969',
    fontWeight: '600',
    backgroundColor: '#f0f9f9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ownerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ownerText: {
    fontSize: 11,
    color: '#094d4d',
    marginLeft: 4,
    fontWeight: '500',
  },
  rentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f9f9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  rentButtonText: {
    color: '#036969',
    fontSize: 12,
    fontWeight: '600',
    marginRight: 4,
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
  clearFiltersButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f9f9',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0f0f0',
  },
  clearFiltersButtonText: {
    color: '#036969',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
});

export default RenterDashboard;
