import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet, Image, ActivityIndicator, ScrollView, Dimensions, Share, Platform, RefreshControl } from 'react-native';
import { useLocalSearchParams, useRouter, useNavigation, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons, Ionicons, FontAwesome } from '@expo/vector-icons';
import StartChatButton from '../components/StartChatButton';

const { width, height } = Dimensions.get('window');

const OwnerProductDetailsScreen = () => {
  const router = useRouter();
  const navigation = useNavigation();
  const { productId, userType } = useLocalSearchParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [imageLoading, setImageLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const API_URL = `http://172.16.182.244:3000/api/products/product/${productId}`;

  useEffect(() => {
    fetchProductDetails();
  }, [productId]);

  useFocusEffect(
    useCallback(() => {
      const checkAuthAndFetch = async () => {
        const token = await AsyncStorage.getItem('token');
        if (token && productId) {
          fetchProductDetails();
        } else {
          console.log('No token or productId found on focus, skipping product fetch');
        }
      };
      
      checkAuthAndFetch();
    }, [productId])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchProductDetails();
    } catch (error) {
      console.error('Error refreshing product details:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const fetchProductDetails = async () => {
    setLoading(true);
    try {
      const response = await fetch(API_URL);
      const data = await response.json();

      if (response.ok) {
        setProduct(data);
      } else {
        Alert.alert('Error', data.message || 'Failed to fetch product details.');
      }
    } catch (error) {
      Alert.alert('Network Error', 'Unable to connect to server. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    Alert.alert(
      'Delete Product', 
      'Are you sure you want to delete this product? This action cannot be undone.', 
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem('token');
              const ownerID = await AsyncStorage.getItem('userId');
              console.log('=== DELETE PRODUCT DEBUG ===');
              console.log('User ID from AsyncStorage:', ownerID);
              console.log('Product ID being deleted:', productId);
              
              const response = await fetch(`http://172.16.182.244:3000/api/products/${productId}?ownerID=${ownerID}`, {
                method: 'DELETE',
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              });
    
              if (response.ok) {
                Alert.alert(
                  'Product Deleted', 
                  'Your product has been successfully removed from the marketplace.',
                  [
                    {
                      text: 'OK',
                      onPress: () => router.replace('/(ownertabs)/OwnerDashboard?refresh=true')
                    }
                  ]
                );
              } else {
                const data = await response.json();
                Alert.alert('Deletion Failed', data.message || 'Unable to delete product. Please try again.');
              }
            } catch (error) {
              Alert.alert('Network Error', 'Unable to connect to server. Please try again.');
            }
          },
        },
      ]
    );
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

  if (!product) {
    return (
      <LinearGradient
        colors={['#e6f5f5', '#f0f9f9']}
        style={[styles.container, styles.center]}
      >
        <View style={styles.errorContainer}>
          <MaterialIcons name="error-outline" size={64} color="#094d4d" />
          <Text style={styles.errorTitle}>Product Not Found</Text>
          <Text style={styles.errorText}>The product you're looking for doesn't exist or has been removed.</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/(ownertabs)/OwnerDashboard?refresh=true')}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    );
  }

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <LinearGradient
        colors={['#036969', '#0b7f7f']}
        style={styles.headerGradient}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity 
            style={styles.headerButton} 
            onPress={() => router.replace('/(ownertabs)/OwnerDashboard?refresh=true')}
          >
            <Ionicons name="arrow-back" size={24} color="#ffffff" />
          </TouchableOpacity>
          
          <Text style={styles.headerTitle}>Product Details</Text>
          
          <TouchableOpacity 
            style={styles.headerButton} 
            onPress={handleShare}
          >
            <Ionicons name="share-outline" size={24} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </View>
  );

  const renderProductImage = () => (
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
        
      </View>
    </View>
  );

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
            <MaterialIcons name="category" size={20} color="#036969" />
          </View>
          <View style={styles.detailContent}>
            <Text style={styles.detailLabel}>Category</Text>
            <Text style={styles.detailValue}>{product.category}</Text>
          </View>
        </View>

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
            <Text style={styles.detailLabel}>Rental Period</Text>
            <Text style={styles.detailValue}>{product.timePeriod} Days </Text>
          </View>
        </View>
      </View>

      <View style={styles.descriptionSection}>
        <Text style={styles.descriptionTitle}>Description</Text>
        <Text style={styles.descriptionText}>{product.description}</Text>
      </View>
    </View>
  );

  const renderActionButtons = () => (
    <View style={styles.actionContainer}>
      <TouchableOpacity 
        style={styles.editButton} 
        onPress={() => router.push(`/EditProductScreen?productId=${productId}`)}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={['#036969', '#0b7f7f']}
          style={styles.editButtonGradient}
        >
          <MaterialIcons name="edit" size={20} color="#ffffff" />
          <Text style={styles.editButtonText}>Edit Product</Text>
        </LinearGradient>
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.deleteButton} 
        onPress={handleDelete}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={['#e74c3c', '#c0392b']}
          style={styles.deleteButtonGradient}
        >
          <MaterialIcons name="delete" size={20} color="#ffffff" />
          <Text style={styles.deleteButtonText}>Delete Product</Text>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );



  const renderChatSection = () => (
    <View style={styles.chatCard}>
      <Text style={styles.chatTitle}>Chat with Renters</Text>
      <Text style={styles.chatSubtitle}>
        Respond to inquiries and manage rental requests through real-time chat
      </Text>
      
      <View style={styles.chatActions}>
        <TouchableOpacity 
          style={styles.chatActionButton}
          onPress={() => router.push('/(ownertabs)/OwnerRequests')}
        >
          <MaterialIcons name="list" size={20} color="#036969" />
          <Text style={styles.chatActionText}>View Requests</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.chatActionButton}
                          onPress={() => router.push('/(ownertabs)/OwnerChatScreen')}
        >
          <MaterialIcons name="chat" size={20} color="#036969" />
          <Text style={styles.chatActionText}>Open Chat</Text>
        </TouchableOpacity>
      </View>
    </View>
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
        {renderChatSection()}
        
        <View style={styles.bottomPadding} />
      </ScrollView>
      
      {renderActionButtons()}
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
    marginBottom: 24,
  },
  priceSection: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: '#f0f9f9',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#cce6e6',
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



  chatCard: {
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
  chatTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0e3030',
    marginBottom: 8,
  },
  chatSubtitle: {
    fontSize: 14,
    color: '#094d4d',
    lineHeight: 20,
    marginBottom: 16,
  },
  chatActions: {
    flexDirection: 'row',
    gap: 12,
  },
  chatActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f0f9f9',
    borderRadius: 12,
    gap: 8,
  },
  chatActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#036969',
  },

  actionContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingBottom: 30,
    gap: 12,
  },
  editButton: {
    flex: 1,
    borderRadius: 12,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
  },
  editButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
  },
  editButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },
  deleteButton: {
    flex: 1,
    borderRadius: 12,
    shadowColor: '#e74c3c',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
  },
  deleteButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
  },
  deleteButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },

  bottomPadding: {
    height: 20,
  },
});

export default OwnerProductDetailsScreen;