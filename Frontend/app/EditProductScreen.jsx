import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Image, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform, Dimensions } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter, useLocalSearchParams, useNavigation, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import LocationSelector from '../components/LocationSelector';

const { width } = Dimensions.get('window');

const EditProductScreen = () => {
  const { productId } = useLocalSearchParams();
  const router = useRouter();
  const navigation = useNavigation();
  
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [timePeriod, setTimePeriod] = useState('');

  const [selectedLocation, setSelectedLocation] = useState(null);
  const [imageUri, setImageUri] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [errors, setErrors] = useState({});

  
  const [originalData, setOriginalData] = useState({});

  const categories = [
    'Electronics', 'Furniture', 'Appliances', 'Tools', 'Sports Equipment', 
    'Musical Instruments', 'Cameras', 'Gaming', 'Books', 'Other'
  ];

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

  const fetchProductDetails = async () => {
    setLoading(true);
    try {
      const response = await fetch(API_URL);
      const data = await response.json();
      if (response.ok) {
        setName(data.name);
        setCategory(data.category);
        setDescription(data.description);
        setPrice(data.price.toString()); 
        setTimePeriod(data.timePeriod.toString());

        setImageUri(data.image ? `http://172.16.182.244:3000/uploads/${data.image}` : ''); 
        
        
        if (data.latitude && data.longitude) {
          setSelectedLocation({
            lat: data.latitude,
            lng: data.longitude,
            address: data.location
          });
        }
        
        setOriginalData({
          name: data.name,
          category: data.category,
          description: data.description,
          price: data.price.toString(),
          timePeriod: data.timePeriod.toString(),
          location: data.location || '',
          imageUri: data.image ? `http://172.16.182.244:3000/uploads/${data.image}` : ''
        });
      } else {
        Alert.alert('Error', data.message || 'Failed to fetch product details.');
      }
    } catch (error) {
      Alert.alert('Network Error', 'Unable to connect to server. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const hasChanges = () => {
    const currentData = {
      name: name.trim(),
      category: category,
      description: description.trim(),
      price: price.toString(),
      timePeriod: timePeriod.toString(),
      location: selectedLocation?.address || '',
      imageUri: imageUri
    };

    return (
      currentData.name !== originalData.name ||
      currentData.category !== originalData.category ||
      currentData.description !== originalData.description ||
      currentData.price !== originalData.price ||
      currentData.timePeriod !== originalData.timePeriod ||
      currentData.location !== originalData.location ||
      currentData.imageUri !== originalData.imageUri
    );
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!name.trim()) newErrors.name = 'Product name is required';
    if (!category.trim()) newErrors.category = 'Category is required';
    if (!description.trim()) newErrors.description = 'Description is required';
    if (!price || isNaN(price) || parseFloat(price) <= 0) newErrors.price = 'Valid price is required';
    if (!timePeriod || isNaN(timePeriod) || parseInt(timePeriod) <= 0) newErrors.timePeriod = 'Valid time period is required';
    if (!selectedLocation?.address) newErrors.location = 'Please select product location on the map';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant camera roll permissions to update product images.');
        return;
      }

      setImageLoading(true);
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 12],
        quality: 0.8,
      });

      if (!result.canceled) {
        setImageUri(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    } finally {
      setImageLoading(false);
    }
  };

  const handleSave = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fill all required fields correctly.');
      return;
    }

    if (!hasChanges()) {
      Alert.alert(
        'No Changes Made!', 
        'You haven\'t made any changes to this product. Your listing is already up to date.',
        [
          {
            text: 'Continue Editing',
            style: 'cancel'
          },
          {
            text: 'Go Back',
            onPress: () => router.replace('/(ownertabs)/OwnerDashboard?refresh=true')
          }
        ]
      );
      return;
    }

    setSaving(true);
    const token = await AsyncStorage.getItem('token'); 

    const formData = new FormData();
    formData.append('name', name.trim());
    formData.append('category', category);
    formData.append('description', description.trim());
    formData.append('price', parseFloat(price));
    formData.append('timePeriod', parseInt(timePeriod));
    
   
    if (selectedLocation && selectedLocation.address) {
      formData.append('location', selectedLocation.address);
      formData.append('latitude', selectedLocation.lat.toString());
      formData.append('longitude', selectedLocation.lng.toString());
    }
    
   
    const ownerID = await AsyncStorage.getItem('userId');
    console.log('=== EDIT PRODUCT DEBUG ===');
    console.log('User ID from AsyncStorage:', ownerID);
    console.log('Product ID being edited:', productId);
    
    if (ownerID) {
      formData.append('ownerID', ownerID);
      console.log('OwnerID added to form data:', ownerID);
    } else {
      console.log('WARNING: No ownerID found in AsyncStorage');
    }

    if (imageUri && !imageUri.includes('http://172.16.182.244:3000/uploads/')) {
      const localUri = imageUri;
      const filename = localUri.split('/').pop(); 
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : 'image';

      formData.append('image', {
        uri: localUri,
        name: filename,
        type: type,
      });
    }

    try {
      const response = await fetch(`http://172.16.182.244:3000/api/products/${productId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();
      if (response.ok) {
        Alert.alert(
          'Success! 🎉', 
          'Your product has been updated successfully!',
          [
            {
              text: 'View Product',
              onPress: () => router.replace('/(ownertabs)/OwnerDashboard?refresh=true')
            }
          ]
        );
      } else {
        Alert.alert('Update Failed', data.message || 'Unable to update product. Please try again.');
      }
    } catch (error) {
      Alert.alert('Network Error', 'Unable to connect to server. Please check your connection.');
    } finally {
      setSaving(false);
    }
  };

  const clearField = (field) => {
    switch(field) {
      case 'name': setName(''); break;
      case 'category': setCategory(''); break;
      case 'description': setDescription(''); break;
      case 'price': setPrice(''); break;
      case 'timePeriod': setTimePeriod(''); break;
    }
    if (errors[field]) {
      const newErrors = { ...errors };
      delete newErrors[field];
      setErrors(newErrors);
    }
  };

  const renderHeader = () => (
    <LinearGradient
      colors={['#036969', '#0b7f7f']}
      style={styles.headerGradient}
    >
      <View style={styles.headerContent}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => router.replace('/(ownertabs)/OwnerDashboard?refresh=true')}
        >
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <MaterialIcons name="edit" size={28} color="#ffffff" />
          <Text style={styles.headerTitle}>Edit Product</Text>
        </View>
        <View style={styles.headerSpacer} />
      </View>
    </LinearGradient>
  );

  const renderImageUpload = () => (
    <View style={styles.uploadSection}>
      <Text style={styles.sectionTitle}>Product Image</Text>
      <TouchableOpacity 
        style={styles.imageContainer} 
        onPress={pickImage}
        activeOpacity={0.8}
      >
        {imageUri ? (
          <View style={styles.imagePreviewContainer}>
            <Image source={{ uri: imageUri }} style={styles.image} />
            {imageLoading && (
              <View style={styles.imageLoadingOverlay}>
                <ActivityIndicator size="large" color="#ffffff" />
              </View>
            )}
            <LinearGradient
              colors={['rgba(3, 105, 105, 0.8)', 'rgba(19, 148, 148, 0.8)']}
              style={styles.imageOverlay}
            >
              <MaterialIcons name="camera-alt" size={24} color="#ffffff" />
              <Text style={styles.changeImageText}>Change Image</Text>
            </LinearGradient>
          </View>
        ) : (
          <View style={styles.imagePlaceholder}>
            <MaterialIcons name="add-photo-alternate" size={48} color="#0b7f7f" />
            <Text style={styles.imagePlaceholderText}>Add Product Photo</Text>
            <Text style={styles.imagePlaceholderSubtext}>Tap to select from gallery</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );

  const renderInputField = (
    field, 
    value, 
    onChangeText, 
    placeholder, 
    icon, 
    keyboardType = 'default',
    multiline = false
  ) => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{placeholder}</Text>
      <View style={[styles.inputContainer, errors[field] && styles.inputContainerError]}>
        <MaterialIcons name={icon} size={20} color="#0b7f7f" style={styles.inputIcon} />
        <TextInput
          style={[styles.input, multiline && styles.multilineInput]}
          placeholder={`Enter ${placeholder.toLowerCase()}`}
          value={value}
          onChangeText={(text) => {
            onChangeText(text);
            if (errors[field]) {
              const newErrors = { ...errors };
              delete newErrors[field];
              setErrors(newErrors);
            }
          }}
          placeholderTextColor="#7fb3b3"
          keyboardType={keyboardType}
          multiline={multiline}
          numberOfLines={multiline ? 3 : 1}
        />
        {value ? (
          <TouchableOpacity onPress={() => clearField(field)} style={styles.clearButton}>
            <MaterialIcons name="clear" size={18} color="#7fb3b3" />
          </TouchableOpacity>
        ) : null}
      </View>
      {errors[field] && <Text style={styles.errorText}>{errors[field]}</Text>}
    </View>
  );

  const renderPriceInput = () => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>Rental Price</Text>
      <View style={[styles.inputContainer, errors.price && styles.inputContainerError]}>
        <View style={styles.currencyContainer}>
          <Text style={styles.currencyIcon}>Rs</Text>
        </View>
        <TextInput
          style={styles.input}
          placeholder="Enter rental price"
          value={price}
          onChangeText={(text) => {
            setPrice(text);
            if (errors.price) {
              const newErrors = { ...errors };
              delete newErrors.price;
              setErrors(newErrors);
            }
          }}
          placeholderTextColor="#7fb3b3"
          keyboardType="numeric"
        />
        {price ? (
          <TouchableOpacity onPress={() => clearField('price')} style={styles.clearButton}>
            <MaterialIcons name="clear" size={18} color="#7fb3b3" />
          </TouchableOpacity>
        ) : null}
      </View>
      {errors.price && <Text style={styles.errorText}>{errors.price}</Text>}
    </View>
  );

  const renderCategorySelector = () => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>Category</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[
              styles.categoryChip,
              category === cat && styles.categoryChipSelected
            ]}
            onPress={() => {
              setCategory(cat);
              if (errors.category) {
                const newErrors = { ...errors };
                delete newErrors.category;
                setErrors(newErrors);
              }
            }}
          >
            <Text style={[
              styles.categoryChipText,
              category === cat && styles.categoryChipTextSelected
            ]}>
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      {errors.category && <Text style={styles.errorText}>{errors.category}</Text>}
    </View>
  );

  const renderLocationField = () => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>Location</Text>
      <LocationSelector
        initialLocation={selectedLocation}
        onLocationSelect={(locationData) => {
          setSelectedLocation(locationData);
          if (errors.location) {
            const newErrors = { ...errors };
            delete newErrors.location;
            setErrors(newErrors);
          }
        }}
        placeholder="Select product location on map"
        style={errors.location && styles.locationSelectorError}
      />
      {errors.location && <Text style={styles.errorText}>{errors.location}</Text>}
    </View>
  );

  const renderSaveButton = () => {
    const changesDetected = hasChanges();
    
    return (
      <TouchableOpacity 
        style={[
          styles.saveButton, 
          saving && styles.saveButtonDisabled,
          !changesDetected && styles.saveButtonNoChanges
        ]} 
        onPress={handleSave} 
        disabled={saving}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={
            changesDetected 
              ? ['#036969', '#0b7f7f', '#139494']
              : ['#7fb3b3', '#94cccc', '#b3d9d9']
          }
          style={styles.saveButtonGradient}
        >
          {saving ? (
            <View style={styles.loadingButtonContainer}>
              <ActivityIndicator size="small" color="#ffffff" />
              <Text style={styles.saveButtonText}>Saving...</Text>
            </View>
          ) : (
            <>
              <MaterialIcons 
                name={changesDetected ? "save" : "info"} 
                size={20} 
                color="#ffffff" 
              />
              <Text style={styles.saveButtonText}>
                {changesDetected ? "Save Changes" : "No Changes"}
              </Text>
            </>
          )}
        </LinearGradient>
      </TouchableOpacity>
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

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <LinearGradient
        colors={['#e6f5f5', '#f0f9f9', '#e6f5f5']}
        style={styles.gradientContainer}
      >
        {renderHeader()}
        
        <ScrollView 
          style={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Update Your Product</Text>
            <Text style={styles.formSubtitle}>Make changes to keep your listing accurate and attractive</Text>
            
            {renderImageUpload()}
            {renderInputField('name', name, setName, 'Product Name', 'label')}
            {renderCategorySelector()}
            {renderInputField('description', description, setDescription, 'Description', 'description', 'default', true)}
            {renderPriceInput()}
            {renderInputField('timePeriod', timePeriod, setTimePeriod, 'Rental Period (Days)', 'schedule', 'numeric')}
            {renderLocationField()}
            
            <View style={styles.buttonContainer}>
              <TouchableOpacity 
                style={styles.cancelButton} 
                onPress={() => router.replace('/(ownertabs)/OwnerDashboard?refresh=true')}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              {renderSaveButton()}
            </View>
            
            {hasChanges() && (
              <View style={styles.changesIndicator}>
                <MaterialIcons name="edit" size={16} color="#036969" />
                <Text style={styles.changesText}>
                  You have unsaved changes
                </Text>
              </View>
            )}
            
            <View style={styles.helpSection}>
              <MaterialIcons name="info" size={16} color="#094d4d" />
              <Text style={styles.helpText}>
                Updated products may need review before changes are visible to renters.
              </Text>
            </View>
          </View>
        </ScrollView>
      </LinearGradient>
    </KeyboardAvoidingView>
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
  gradientContainer: {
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
  
  headerGradient: {
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginLeft: 8,
  },
  headerSpacer: {
    width: 40,
  },
  
  scrollContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  
  formCard: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    marginTop: -10,
    padding: 24,
    paddingBottom: 40,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0e3030',
    marginBottom: 8,
    textAlign: 'center',
  },
  formSubtitle: {
    fontSize: 16,
    color: '#094d4d',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 22,
  },
  
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0e3030',
    marginBottom: 12,
  },
  
  uploadSection: {
    marginBottom: 24,
  },
  imageContainer: {
    height: 200,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#cce6e6',
    borderStyle: 'dashed',
    overflow: 'hidden',
    backgroundColor: '#f7fdfd',
  },
  imagePreviewContainer: {
    position: 'relative',
    width: '100%',
    height: '100%',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageLoadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  imageOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  changeImageText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  imagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  imagePlaceholderText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0e3030',
    marginTop: 12,
  },
  imagePlaceholderSubtext: {
    fontSize: 14,
    color: '#094d4d',
    marginTop: 4,
  },
  
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0e3030',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f7fdfd',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 4,
    minHeight: 52,
    borderWidth: 2,
    borderColor: '#cce6e6',
  },
  inputContainerError: {
    borderColor: '#e74c3c',
    backgroundColor: '#fef5f5',
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    color: '#0e3030',
    fontSize: 16,
    fontWeight: '500',
    paddingVertical: 12,
  },
  multilineInput: {
    textAlignVertical: 'top',
    minHeight: 80,
  },
  clearButton: {
    padding: 4,
  },
  
  currencyContainer: {
    backgroundColor: '#e6f5f5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 12,
  },
  currencyIcon: {
    color: '#036969',
    fontSize: 18,
    fontWeight: 'bold',
  },
  
  categoryScroll: {
    marginBottom: 8,
  },
  categoryChip: {
    backgroundColor: '#f7fdfd',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#cce6e6',
  },
  categoryChipSelected: {
    backgroundColor: '#036969',
    borderColor: '#036969',
  },
  categoryChipText: {
    fontSize: 14,
    color: '#094d4d',
    fontWeight: '500',
  },
  categoryChipTextSelected: {
    color: '#ffffff',
    fontWeight: '600',
  },
  
  errorText: {
    color: '#e74c3c',
    fontSize: 14,
    marginTop: 4,
    marginLeft: 4,
  },
  
  buttonContainer: {
    flexDirection: 'row',
    marginTop: 24,
    marginBottom: 16,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#f7fdfd',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#cce6e6',
  },
  cancelButtonText: {
    color: '#094d4d',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    borderRadius: 12,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonNoChanges: {
    shadowOpacity: 0.1,
    elevation: 2,
  },
  saveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },
  loadingButtonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  
  changesIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e6f5f5',
    padding: 8,
    borderRadius: 6,
    marginBottom: 12,
    justifyContent: 'center',
  },
  changesText: {
    fontSize: 14,
    color: '#036969',
    marginLeft: 6,
    fontWeight: '600',
  },
  
  helpSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f9f9',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  helpText: {
    fontSize: 14,
    color: '#094d4d',
    marginLeft: 8,
    flex: 1,
    lineHeight: 18,
  },
  
  
  locationSelectorError: {
    borderColor: '#e74c3c',
    borderWidth: 1,
  },
  fallbackInputContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  fallbackInputLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    fontStyle: 'italic',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f7fdfd',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 4,
    minHeight: 52,
    borderWidth: 2,
    borderColor: '#cce6e6',
  },
  inputError: {
    borderColor: '#e74c3c',
    backgroundColor: '#fef5f5',
  },
  inputIcon: {
    marginRight: 12,
  },
});

export default EditProductScreen;