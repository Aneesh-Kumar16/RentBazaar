import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, Alert, ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform, Dimensions } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter, useNavigation, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { MaterialIcons, Ionicons, FontAwesome } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useMyContext } from './context/MyContext';
import LocationSelector from '../components/LocationSelector';

const { width } = Dimensions.get('window');

const AddProductScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const navigation = useNavigation();
  const { currentRole, defaultRole, isRoleSwitched } = useMyContext();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [timePeriod, setTimePeriod] = useState('');
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const API_URL = 'http://172.16.182.244:3000/api/products/create';

  const categories = [
    'Electronics', 'Furniture', 'Appliances', 'Tools', 'Sports Equipment', 
    'Musical Instruments', 'Cameras', 'Gaming', 'Books', 'Other'
  ];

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
    setName('');
    setCategory('');
    setDescription('');
    setPrice('');
    setTimePeriod('');
    setSelectedLocation(null);
    setImage(null);
    setErrors({});
  }, [params.refresh]);

 
  useEffect(() => {
    console.log('=== ADD PRODUCT SCREEN: Role check ===');
    console.log('Current role:', currentRole);
    console.log('Default role:', defaultRole);
    console.log('Is role switched:', isRoleSwitched());
    
    if (currentRole && currentRole !== 'owner') {
      console.log('User does not have owner role, redirecting to Profile Screen');
      Alert.alert(
        'Access Denied', 
        'Only users with owner role can add products. Please switch to owner role first.',
        [
          {
            text: 'Go to Profile',
            onPress: () => router.push('/ProfileScreen')
          },
          {
            text: 'Cancel',
            style: 'cancel'
          }
        ]
      );
    }
  }, [currentRole, defaultRole, router]);

  const validateForm = () => {
    const newErrors = {};
    
    if (!name.trim()) newErrors.name = 'Product name is required';
    if (!category.trim()) newErrors.category = 'Category is required';
    if (!description.trim()) newErrors.description = 'Description is required';
    if (!price || isNaN(price) || parseFloat(price) <= 0) newErrors.price = 'Valid price is required';
    if (!timePeriod || isNaN(timePeriod) || parseInt(timePeriod) <= 0) newErrors.timePeriod = 'Valid time period is required';
    if (!selectedLocation || !selectedLocation.address) newErrors.location = 'Please select product location on the map';
    if (!image) newErrors.image = 'Product image is required';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleImagePick = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant camera roll permissions to upload product images.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 12],
        quality: 0.8,
      });

      if (!result.canceled) {
        setImage(result.assets[0].uri);
        if (errors.image) {
          const newErrors = { ...errors };
          delete newErrors.image;
          setErrors(newErrors);
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  const handleAdd = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fill all required fields correctly.');
      return;
    }

    if (currentRole !== 'owner') {
      Alert.alert('Access Denied', 'Only users with owner role can add products. Please switch to owner role first.');
      return;
    }

    setLoading(true);

    const formData = new FormData();
    formData.append('name', name.trim());
    formData.append('category', category.trim());
    formData.append('description', description.trim());
    formData.append('price', price);
    formData.append('timePeriod', timePeriod);
    formData.append('location', selectedLocation.address);
    formData.append('latitude', selectedLocation.lat.toString());
    formData.append('longitude', selectedLocation.lng.toString());

    const ownerID = await AsyncStorage.getItem('userId');
    console.log('=== ADD PRODUCT DEBUG ===');
    console.log('Current role:', currentRole);
    console.log('Default role:', defaultRole);
    console.log('Is role switched:', isRoleSwitched());
    console.log('User ID from AsyncStorage:', ownerID);
    
    if (!ownerID) {
      Alert.alert('Error', 'User ID not found. Please log in again.');
      setLoading(false);
      return;
    }

    formData.append('ownerID', ownerID);

    const filename = image.split('/').pop();
    const type = `image/${filename.split('.').pop()}`;
    formData.append('image', {
      uri: image,
      name: filename,
      type,
    });
    const token = await AsyncStorage.getItem('token');

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`, 
        },
        body: formData,
      });

      const result = await response.json();
      
      if (response.ok) {
        Alert.alert(
          'Success!', 
          'Your product has been added successfully and is now available for rent!',
          [
            {
              text: 'View Dashboard',
              onPress: () => router.replace('/(ownertabs)/OwnerDashboard?refresh=true')
            }
          ]
        );
      } else {
        Alert.alert('Upload Failed', result.message || 'Unable to add product. Please try again.');
      }
    } catch (error) {
      Alert.alert('Network Error', 'Unable to connect to server. Please check your connection and try again.');
    } finally {
      setLoading(false);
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
          onPress={() => {
            console.log('Back button pressed in AddProductScreen');
            router.replace('/(ownertabs)/OwnerDashboard?refresh=true');
          }}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <MaterialIcons name="add-business" size={28} color="#ffffff" />
          <Text style={styles.headerTitle}>Add New Product</Text>
        </View>
        <View style={styles.headerSpacer} />
      </View>
    </LinearGradient>
  );

  const renderImageUpload = () => (
    <View style={styles.uploadSection}>
      <Text style={styles.sectionTitle}>Product Image</Text>
      <TouchableOpacity 
        style={[styles.imageContainer, errors.image && styles.imageContainerError]} 
        onPress={handleImagePick}
        activeOpacity={0.8}
      >
        {image ? (
          <View style={styles.imagePreviewContainer}>
            <Image source={{ uri: image }} style={styles.image} />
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
      {errors.image && <Text style={styles.errorText}>{errors.image}</Text>}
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
            <Text style={styles.formTitle}>List Your Item for Rent</Text>
            <Text style={styles.formSubtitle}>Fill in the details to make your product available for rental</Text>
            
            {renderImageUpload()}
            {renderInputField('name', name, setName, 'Product Name', 'label')}
            {renderCategorySelector()}
            {renderInputField('description', description, setDescription, 'Description', 'description', 'default', true)}
            {renderPriceInput()}
            {renderInputField('timePeriod', timePeriod, setTimePeriod, 'Rental Period (Days)', 'schedule', 'numeric')}
            {renderLocationField()}
            
            <TouchableOpacity 
              style={[styles.submitButton, loading && styles.submitButtonDisabled]} 
              onPress={handleAdd} 
              disabled={loading}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#036969', '#0b7f7f', '#139494']}
                style={styles.submitButtonGradient}
              >
                {loading ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color="#ffffff" />
                    <Text style={styles.submitButtonText}>Adding Product...</Text>
                  </View>
                ) : (
                  <>
                    <MaterialIcons name="add-circle" size={20} color="#ffffff" />
                    <Text style={styles.submitButtonText}>Add to Inventory</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
            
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
  gradientContainer: {
    flex: 1,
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
    position: 'relative',
    zIndex: 5,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    elevation: 10,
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
  imageContainerError: {
    borderColor: '#e74c3c',
    backgroundColor: '#fef5f5',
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
  
  submitButton: {
    borderRadius: 12,
    marginTop: 24,
    marginBottom: 16,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    marginLeft: 8,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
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
  
  // Location selector styles
  locationSelectorError: {
    borderColor: '#e74c3c',
    borderWidth: 1,
  },

});

export default AddProductScreen;