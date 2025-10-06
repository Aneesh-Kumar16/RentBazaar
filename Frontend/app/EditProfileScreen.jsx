import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, Alert, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform, Dimensions } from 'react-native';
import { useRouter, useNavigation, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import LocationSelector from '../components/LocationSelector';

const { width } = Dimensions.get('window');

const EditProfileScreen = () => {
  const router = useRouter();
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+92');
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [birthdate, setBirthdate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [cnicNumber, setCnicNumber] = useState('');
  const [personalImage, setPersonalImage] = useState(null);
  const [cnicImage, setCnicImage] = useState(null);
  const [currentPersonalImage, setCurrentPersonalImage] = useState('');
  const [currentCnicImage, setCurrentCnicImage] = useState('');
  const [errors, setErrors] = useState({});
  const [originalData, setOriginalData] = useState({});

  useEffect(() => {
    navigation.setOptions({ headerShown: false });
    fetchUserProfile();
  }, [navigation]);

  
  useFocusEffect(
    useCallback(() => {
      const checkAuthAndFetch = async () => {
        const token = await AsyncStorage.getItem('token');
        if (token) {
          fetchUserProfile(); 
        } else {
          console.log('No authentication token found on focus, skipping profile fetch');
        }
      };
      
      checkAuthAndFetch();
    }, [])
  );

  const fetchUserProfile = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const userId = await AsyncStorage.getItem('userId');
      
      const response = await fetch(`http://172.16.182.244:3000/api/users/profile/${userId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setUsername(data.username || '');
        setEmail(data.email || '');
        setPhone(data.phone || '+92');
        setBirthdate(data.birthdate ? new Date(data.birthdate) : new Date());
        setCnicNumber(data.cnicNumber || '');
        setCurrentPersonalImage(data.personalPicture || '');
        setCurrentCnicImage(data.cnicPicture || '');

        // Set selectedLocation if latitude and longitude exist
        if (data.latitude && data.longitude) {
          setSelectedLocation({
            lat: data.latitude,
            lng: data.longitude,
            address: data.location || ''
          });
        }

        setOriginalData({
          username: data.username || '',
          email: data.email || '',
          phone: data.phone || '+92',
          location: data.location || '',
          birthdate: data.birthdate ? new Date(data.birthdate).toISOString() : new Date().toISOString(),
          cnicNumber: data.cnicNumber || '',
          currentPersonalImage: data.personalPicture || '',
          currentCnicImage: data.cnicPicture || '',
          personalImage: null,
          cnicImage: null,
          selectedLocation: data.latitude && data.longitude ? {
            lat: data.latitude,
            lng: data.longitude,
            address: data.location || ''
          } : null
        });
      } else {
        Alert.alert('Error', 'Failed to fetch profile data');
        router.back();
      }
    } catch (error) {
      Alert.alert('Network Error', 'Unable to connect to server');
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const hasChanges = () => {
    const currentData = {
      username: username.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      location: selectedLocation?.address || '',
      birthdate: birthdate.toISOString(),
      cnicNumber: cnicNumber,
      currentPersonalImage: currentPersonalImage,
      currentCnicImage: currentCnicImage,
      personalImage: personalImage,
      cnicImage: cnicImage,
      selectedLocation: selectedLocation
    };

    return (
      currentData.username !== originalData.username ||
      currentData.email !== originalData.email ||
      currentData.phone !== originalData.phone ||
      currentData.location !== originalData.location ||
      currentData.birthdate !== originalData.birthdate ||
      currentData.cnicNumber !== originalData.cnicNumber ||
      currentData.personalImage !== originalData.personalImage ||
      currentData.cnicImage !== originalData.cnicImage ||
      JSON.stringify(currentData.selectedLocation) !== JSON.stringify(originalData.selectedLocation)
    );
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!username.trim()) newErrors.username = 'Username is required';
    if (username.trim().length < 2) newErrors.username = 'Username must be at least 2 characters';
    if (!email.trim()) newErrors.email = 'Email is required';
    if (!/\S+@\S+\.\S+/.test(email)) newErrors.email = 'Please enter a valid email';
    if (!phone.trim()) newErrors.phone = 'Phone number is required';
    if (phone.trim() && !/^\+92[0-9]{10}$/.test(phone.trim())) newErrors.phone = 'Please enter a valid Pakistani phone number (+92XXXXXXXXXX)';
    if (!selectedLocation?.address) newErrors.location = 'Please select your location on the map';
    if (cnicNumber && !/^\d{13}$/.test(cnicNumber)) newErrors.cnicNumber = 'CNIC must be exactly 13 digits';
    
    const age = calculateAge(birthdate);
    if (age < 18) newErrors.birthdate = 'You must be at least 18 years old';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const calculateAge = (dob) => {
    const today = new Date();
    const birth = new Date(dob);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };

  const handleImagePick = async (type) => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant camera roll permissions to update images.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: type === 'personal' ? [1, 1] : [16, 10],
        quality: 0.8,
      });

      if (!result.canceled) {
        if (type === 'personal') {
          setPersonalImage(result.assets[0].uri);
        } else {
          setCnicImage(result.assets[0].uri);
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  const handleSave = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fix the errors and try again.');
      return;
    }

    if (!hasChanges()) {
      Alert.alert(
        'No Changes Made!',
        'You haven\'t made any changes to your profile. Your information is already up to date.',
        [
          {
            text: 'Continue Editing',
            style: 'cancel'
          },
          {
            text: 'Go Back',
            onPress: () => router.back()
          }
        ]
      );
      return;
    }

    setSaving(true);
    
    try {
      const token = await AsyncStorage.getItem('token');
      const formData = new FormData();
      
      formData.append('username', username.trim());
      formData.append('email', email.toLowerCase().trim());
      formData.append('phone', phone.trim());
      formData.append('location', selectedLocation?.address || '');
      formData.append('birthdate', birthdate.toISOString());
      formData.append('cnicNumber', cnicNumber);
      
      // Add latitude and longitude if available
      if (selectedLocation) {
        formData.append('latitude', selectedLocation.lat.toString());
        formData.append('longitude', selectedLocation.lng.toString());
      }

      if (personalImage) {
        const personalName = personalImage.split('/').pop();
        const personalExt = personalName.split('.').pop();
        formData.append('personalPicture', {
          uri: personalImage,
          name: personalName,
          type: `image/${personalExt}`,
        });
      }

      if (cnicImage) {
        const cnicName = cnicImage.split('/').pop();
        const cnicExt = cnicName.split('.').pop();
        formData.append('cnicPicture', {
          uri: cnicImage,
          name: cnicName,
          type: `image/${cnicExt}`,
        });
      }

      const response = await fetch('http://172.16.182.244:3000/api/users/profile/update', {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        await AsyncStorage.setItem('userName', username.trim());
        
        Alert.alert(
          'Profile Updated!',
          'Your profile has been successfully updated.',
          [
            {
              text: 'OK',
              onPress: () => router.back()
            }
          ]
        );
      } else {
        Alert.alert('Update Failed', data.message || 'Unable to update profile. Please try again.');
      }
    } catch (error) {
      Alert.alert('Network Error', 'Unable to connect to server. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const formatCNIC = (text) => {
    const cleaned = text.replace(/\D/g, '');
    const match = cleaned.match(/^(\d{0,5})(\d{0,7})(\d{0,1})$/);
    if (match) {
      return [match[1], match[2], match[3]].filter(Boolean).join('-');
    }
    return cleaned;
  };

  const clearError = (field) => {
    if (errors[field]) {
      const newErrors = { ...errors };
      delete newErrors[field];
      setErrors(newErrors);
    }
  };

  const onLocationSelect = (location) => {
    setSelectedLocation(location);
    clearError('location');
  };

  const renderLocationField = () => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>Location</Text>
      <LocationSelector
        initialLocation={selectedLocation}
        onLocationSelect={onLocationSelect}
        placeholder="Select your location on the map"
        error={errors.location}
      />
      {errors.location && <Text style={styles.errorText}>{errors.location}</Text>}
    </View>
  );

  const renderHeader = () => (
    <LinearGradient
      colors={['#036969', '#0b7f7f']}
      style={styles.headerGradient}
    >
      <View style={styles.headerContent}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <MaterialIcons name="edit" size={28} color="#ffffff" />
          <Text style={styles.headerTitle}>Edit Profile</Text>
        </View>
        <View style={styles.headerSpacer} />
      </View>
    </LinearGradient>
  );

  const renderImageUpload = (type, currentImage, newImage, title) => (
    <View style={styles.uploadSection}>
      <Text style={styles.uploadLabel}>{title}</Text>
      <TouchableOpacity 
        style={styles.imageContainer} 
        onPress={() => handleImagePick(type)}
        activeOpacity={0.8}
      >
        {newImage || currentImage ? (
          <View style={styles.imagePreviewContainer}>
            <Image 
              source={{ 
                uri: newImage || `http://172.16.182.244:3000/uploads/${currentImage}` 
              }} 
              style={type === 'personal' ? styles.personalImage : styles.cnicImage} 
            />
            <LinearGradient
              colors={['rgba(3, 105, 105, 0.8)', 'rgba(19, 148, 148, 0.8)']}
              style={styles.imageOverlay}
            >
              <MaterialIcons name="camera-alt" size={24} color="#ffffff" />
              <Text style={styles.changeImageText}>Change {title}</Text>
            </LinearGradient>
          </View>
        ) : (
          <View style={styles.imagePlaceholder}>
            <MaterialIcons 
              name={type === 'personal' ? 'person-add' : 'badge'} 
              size={48} 
              color="#0b7f7f" 
            />
            <Text style={styles.imagePlaceholderText}>Upload {title}</Text>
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
    keyboardType = 'default'
  ) => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{placeholder}</Text>
      <View style={[styles.inputContainer, errors[field] && styles.inputContainerError]}>
        <MaterialIcons name={icon} size={20} color="#0b7f7f" style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder={`Enter ${placeholder.toLowerCase()}`}
          value={value}
          onChangeText={(text) => {
            onChangeText(text);
            clearError(field);
          }}
          placeholderTextColor="#7fb3b3"
          keyboardType={keyboardType}
        />
        {value ? (
          <TouchableOpacity onPress={() => onChangeText('')} style={styles.clearButton}>
            <MaterialIcons name="clear" size={18} color="#7fb3b3" />
          </TouchableOpacity>
        ) : null}
      </View>
      {errors[field] && <Text style={styles.errorText}>{errors[field]}</Text>}
    </View>
  );

  const renderPhoneField = () => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>Phone Number</Text>
      <View style={[styles.inputContainer, errors.phone && styles.inputContainerError]}>
        <MaterialIcons name="phone" size={20} color="#0b7f7f" style={styles.inputIcon} />
        <TextInput
          style={styles.input}
          placeholder="+92 3XX XXXXXXX"
          value={phone}
          onChangeText={(text) => {
            // Ensure it always starts with +92
            if (!text.startsWith('+92')) {
              setPhone('+92');
            } else {
              // Limit to 13 characters total (+92 + 10 digits)
              if (text.length <= 13) {
                setPhone(text);
              }
            }
            clearError('phone');
          }}
          placeholderTextColor="#7fb3b3"
          keyboardType="phone-pad"
          autoCapitalize="none"
          autoCorrect={false}
        />
        {phone && phone !== '+92' ? (
          <TouchableOpacity onPress={() => setPhone('+92')} style={styles.clearButton}>
            <MaterialIcons name="clear" size={18} color="#7fb3b3" />
          </TouchableOpacity>
        ) : null}
      </View>
      {errors.phone && <Text style={styles.errorText}>{errors.phone}</Text>}
      <Text style={styles.phoneHintText}>
        Pakistani phone number format: +92 3XX XXXXXXX
      </Text>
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
              <Text style={styles.saveButtonText}>Updating...</Text>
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
          <Text style={styles.loadingText}>Loading profile data...</Text>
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
            <Text style={styles.formTitle}>Update Your Profile</Text>
            <Text style={styles.formSubtitle}>Keep your information current and accurate</Text>
            
            {renderImageUpload('personal', currentPersonalImage, personalImage, 'Personal Photo')}
            {renderImageUpload('cnic', currentCnicImage, cnicImage, 'CNIC Photo')}
            
            {renderInputField('username', username, setUsername, 'Full Name', 'person')}
            {renderInputField('email', email, setEmail, 'Email Address', 'email', 'email-address')}
            {renderPhoneField()}
            {renderLocationField()}

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Date of Birth</Text>
              <TouchableOpacity 
                style={[styles.inputContainer, errors.birthdate && styles.inputContainerError]}
                onPress={() => setShowDatePicker(true)}
              >
                <MaterialIcons name="cake" size={20} color="#0b7f7f" style={styles.inputIcon} />
                <Text style={styles.dateText}>
                  {birthdate.toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </Text>
                <MaterialIcons name="keyboard-arrow-down" size={24} color="#0b7f7f" />
              </TouchableOpacity>
              {errors.birthdate && <Text style={styles.errorText}>{errors.birthdate}</Text>}
              <Text style={styles.ageText}>Age: {calculateAge(birthdate)} years</Text>
            </View>

            {showDatePicker && (
              <DateTimePicker
                value={birthdate}
                mode="date"
                maximumDate={new Date()}
                onChange={(event, selectedDate) => {
                  setShowDatePicker(false);
                  if (selectedDate) {
                    setBirthdate(selectedDate);
                    clearError('birthdate');
                  }
                }}
              />
            )}

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>CNIC Number</Text>
              <View style={[styles.inputContainer, errors.cnicNumber && styles.inputContainerError]}>
                <MaterialIcons name="credit-card" size={20} color="#0b7f7f" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="XXXXX-XXXXXXX-X"
                  value={formatCNIC(cnicNumber)}
                  onChangeText={(text) => {
                    const cleaned = text.replace(/\D/g, '');
                    if (cleaned.length <= 13) {
                      setCnicNumber(cleaned);
                      clearError('cnicNumber');
                    }
                  }}
                  placeholderTextColor="#7fb3b3"
                  keyboardType="numeric"
                  maxLength={15}
                />
                {cnicNumber ? (
                  <TouchableOpacity onPress={() => setCnicNumber('')} style={styles.clearButton}>
                    <MaterialIcons name="clear" size={18} color="#7fb3b3" />
                  </TouchableOpacity>
                ) : null}
              </View>
              {errors.cnicNumber && <Text style={styles.errorText}>{errors.cnicNumber}</Text>}
            </View>
            
            <View style={styles.buttonContainer}>
              <TouchableOpacity 
                style={styles.cancelButton} 
                onPress={() => router.back()}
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
                Your updated information will be visible to other users when you interact with them.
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
  
  uploadSection: {
    marginBottom: 24,
  },
  uploadLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0e3030',
    marginBottom: 12,
  },
  imageContainer: {
    height: 160,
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
  personalImage: {
    width: '100%',
    height: '100%',
  },
  cnicImage: {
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
  clearButton: {
    padding: 4,
  },
  dateText: {
    flex: 1,
    color: '#0e3030',
    fontSize: 16,
    fontWeight: '500',
  },
  ageText: {
    fontSize: 14,
    color: '#094d4d',
    marginTop: 4,
    fontStyle: 'italic',
  },
  errorText: {
    color: '#e74c3c',
    fontSize: 14,
    marginTop: 4,
    marginLeft: 4,
  },
  phoneHintText: {
    fontSize: 12,
    color: '#7f7f7f',
    marginTop: 4,
    fontStyle: 'italic',
    lineHeight: 16,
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
});

export default EditProfileScreen;