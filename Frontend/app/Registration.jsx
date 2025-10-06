import { useRouter, useNavigation } from 'expo-router';
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, Alert, ScrollView, KeyboardAvoidingView, Platform, Dimensions, Animated } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { MaterialIcons, FontAwesome, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import LocationSelector from '../components/LocationSelector';

const { width } = Dimensions.get('window');

const Registration = () => {
  const router = useRouter();
  const navigation = useNavigation();
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const progressAnim = new Animated.Value(0);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+92');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [birthdate, setBirthdate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [personalImage, setPersonalImage] = useState(null);
  const [cnicImage, setCnicImage] = useState(null);
  const [cnicNumber, setCnicNumber] = useState('');
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [userType, setUserType] = useState(null);
  const [socialMedia, setSocialMedia] = useState({
    facebook: '',
    instagram: ''
  });
  const [errors, setErrors] = useState({});
  const [fieldTouched, setFieldTouched] = useState({});

  useEffect(() => {
    navigation.setOptions({ headerShown: false });
    Animated.timing(progressAnim, {
      toValue: step === 1 ? 0.5 : 1,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [navigation, step]);

  const calculateAge = (dob) => {
    const today = new Date();
    const birth = new Date(dob);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };

  const isValidFacebookUrl = (url) => {
    const facebookRegex = /^https?:\/\/(www\.)?facebook\.com\/[a-zA-Z0-9.]+$/;
    return facebookRegex.test(url);
  };

  const isValidInstagramUrl = (url) => {
    const instagramRegex = /^https?:\/\/(www\.)?instagram\.com\/[a-zA-Z0-9._]+\/?$/;
    return instagramRegex.test(url);
  };

  const validateStep1 = () => {
    const e = {};
    
    if (!name.trim()) {
      e.name = 'Full name is required';
    } else if (name.trim().length < 2) {
      e.name = 'Name must be at least 2 characters';
    } else if (name.trim().length > 50) {
      e.name = 'Name must be less than 50 characters';
    } else if (/\d/.test(name.trim())) {
      e.name = 'Name cannot contain numbers';
    } else if (!/^[a-zA-Z\s]+$/.test(name.trim())) {
      e.name = 'Name can only contain letters and spaces';
    }
    
    if (!email.trim()) {
      e.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      e.email = 'Please enter a valid email address';
    } else if (email.trim().length > 100) {
      e.email = 'Email address is too long';
    }
    
    if (!phone.trim()) {
      e.phone = 'Phone number is required';
    } else {
      const cleaned = phone.replace(/\s/g, '');
      if (!cleaned.startsWith('+92')) {
        e.phone = 'Phone number must start with +92';
      } else if (cleaned.length !== 13) {
        e.phone = 'Phone number must be 13 digits (including +92)';
      } else if (!/^\+92[0-9]{10}$/.test(cleaned)) {
        e.phone = 'Please enter a valid Pakistani phone number';
      }
    }
    
    if (!password) {
      e.password = 'Password is required';
    } else if (password.length < 8) {
      e.password = 'Password must be at least 8 characters';
    } else if (password.length > 128) {
      e.password = 'Password is too long';
    } else if (!/(?=.*[a-z])/.test(password)) {
      e.password = 'Password must contain at least one lowercase letter';
    } else if (!/(?=.*[A-Z])/.test(password)) {
      e.password = 'Password must contain at least one uppercase letter';
    } else if (!/(?=.*\d)/.test(password)) {
      e.password = 'Password must contain at least one number';
    } else if (!/(?=.*[@$!%*?&.])/.test(password)) {
      e.password = 'Password must contain at least one special character (@$!%*?&.)';
    }
    
    if (!confirmPassword) {
      e.confirmPassword = 'Please confirm your password';
    } else if (password !== confirmPassword) {
      e.confirmPassword = 'Passwords do not match';
    }
    
    const age = calculateAge(birthdate);
    if (age < 18) {
      e.birthdate = 'You must be at least 18 years old to register';
    } else if (age > 120) {
      e.birthdate = 'Please enter a valid birth date';
    }
    
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateName = (value) => {
    if (!value.trim()) return 'Full name is required';
    if (value.trim().length < 2) return 'Name must be at least 2 characters';
    if (value.trim().length > 50) return 'Name must be less than 50 characters';
    if (/\d/.test(value.trim())) return 'Name cannot contain numbers';
    if (!/^[a-zA-Z\s]+$/.test(value.trim())) return 'Name can only contain letters and spaces';
    return null;
  };

  const validateEmail = (value) => {
    if (!value.trim()) return 'Email address is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) return 'Please enter a valid email address';
    if (value.trim().length > 100) return 'Email address is too long';
    return null;
  };

  const validatePhone = (value) => {
    if (!value.trim()) return 'Phone number is required';
    const cleaned = value.replace(/\s/g, '');
    if (!cleaned.startsWith('+92')) return 'Phone number must start with +92';
    if (cleaned.length !== 13) return 'Phone number must be 13 digits (including +92)';
    if (!/^\+92[0-9]{10}$/.test(cleaned)) return 'Please enter a valid Pakistani phone number';
    return null;
  };

  const validatePassword = (value) => {
    if (!value) return 'Password is required';
    if (value.length < 8) return 'Password must be at least 8 characters';
    if (value.length > 128) return 'Password is too long';
    if (!/(?=.*[a-z])/.test(value)) return 'Password must contain at least one lowercase letter';
    if (!/(?=.*[A-Z])/.test(value)) return 'Password must contain at least one uppercase letter';
    if (!/(?=.*\d)/.test(value)) return 'Password must contain at least one number';
    if (!/(?=.*[@$!%*?&.])/.test(value)) return 'Password must contain at least one special character (@$!%*?&.)';
    return null;
  };

  const validateConfirmPassword = (value, originalPassword) => {
    if (!value) return 'Please confirm your password';
    if (value !== originalPassword) return 'Passwords do not match';
    return null;
  };

  const validateCnic = (value) => {
    if (!value.trim()) return 'CNIC number is required';
    if (!/^\d{13}$/.test(value.trim())) return 'CNIC must be exactly 13 digits';
    if (value.startsWith('0')) return 'CNIC cannot start with 0';
    return null;
  };

  const validateStep2 = () => {
    const e = {};
    
    if (!personalImage) {
      e.personalImage = 'Please upload your personal photo';
    }
    if (!cnicImage) {
      e.cnicImage = 'Please upload your CNIC photo';
    }
    
    if (!cnicNumber.trim()) {
      e.cnicNumber = 'CNIC number is required';
    } else if (!/^\d{13}$/.test(cnicNumber.trim())) {
      e.cnicNumber = 'CNIC must be exactly 13 digits';
    } else if (cnicNumber.startsWith('0')) {
      e.cnicNumber = 'CNIC cannot start with 0';
    }
    
    if (!selectedLocation || !selectedLocation.address) {
      e.location = 'Please select your location on the map';
    }
    
    if (!userType) {
      e.userType = 'Please select your role';
    }
    
    if (socialMedia.facebook.trim() && !isValidFacebookUrl(socialMedia.facebook.trim())) {
      e.facebook = 'Please enter a valid Facebook profile URL';
    }
    
    if (socialMedia.instagram.trim() && !isValidInstagramUrl(socialMedia.instagram.trim())) {
      e.instagram = 'Please enter a valid Instagram profile URL';
    }
    
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleImagePick = async (setter, type) => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant camera roll permissions to upload images.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: type === 'personal' ? [1, 1] : [16, 10],
        quality: 0.8,
      });

      if (!result.canceled) {
        setter(result.assets[0].uri);
        const newErrors = { ...errors };
        delete newErrors[type === 'personal' ? 'personalImage' : 'cnicImage'];
        setErrors(newErrors);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  const handleRegister = async () => {
    if (!validateStep2()) return;
    
    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append('username', name.trim());
      formData.append('email', email.toLowerCase().trim());
      formData.append('phone', phone.trim());
      formData.append('password', password);
      formData.append('birthdate', birthdate.toISOString());
      formData.append('cnicNumber', cnicNumber);
  
      const finalLocation = selectedLocation?.address || location.trim();
      formData.append('location', finalLocation);
      
      if (selectedLocation) {
        formData.append('latitude', selectedLocation.lat.toString());
        formData.append('longitude', selectedLocation.lng.toString());
      }
      formData.append('role', userType);

      const socialMediaData = {};
      if (socialMedia.facebook.trim()) {
        socialMediaData.facebook = socialMedia.facebook.trim();
      }
      if (socialMedia.instagram.trim()) {
        socialMediaData.instagram = socialMedia.instagram.trim();
      }
      formData.append('socialMedia', JSON.stringify(socialMediaData));
      
      console.log('Sending social media data:', socialMediaData);
      console.log('JSON stringified:', JSON.stringify(socialMediaData));

      const personalName = personalImage.split('/').pop();
      const personalExt = personalName.split('.').pop();
      const cnicName = cnicImage.split('/').pop();
      const cnicExt = cnicName.split('.').pop();

      formData.append('personalPicture', {
        uri: personalImage,
        name: personalName,
        type: `image/${personalExt}`,
      });
      formData.append('cnicPicture', {
        uri: cnicImage,
        name: cnicName,
        type: `image/${cnicExt}`,
      });

      const res = await fetch('http://172.16.182.244:3000/api/auth/register', {
        method: 'POST',
        body: formData,
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const data = await res.json();

      if (res.ok) {
        Alert.alert(
          'Registration Successful!', 
          `Welcome to RentBazaar, ${name}! You've been registered as a ${userType}. Please login to continue.`,
          [
            {
              text: 'Login Now',
              onPress: () => router.push('/LoginScreen')
            }
          ]
        );
      } else {
        Alert.alert('Registration Failed', data.message || 'Unable to create account. Please try again.');
      }
    } catch (err) {
      console.error('Registration error:', err);
      Alert.alert('Network Error', 'Unable to connect to server. Please check your internet connection and try again.');
    } finally {
      setIsLoading(false);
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

  const renderProgressBar = () => (
    <View style={styles.progressContainer}>
      <View style={styles.progressBackground}>
        <Animated.View 
          style={[
            styles.progressFill,
            {
              width: progressAnim.interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      </View>
      <Text style={styles.progressText}>Step {step} of 2</Text>
    </View>
  );

  const renderHeader = () => (
    <View style={styles.headerSection}>
      <TouchableOpacity 
        style={styles.backButton} 
        onPress={() => step === 1 ? router.push('/LoginScreen') : setStep(1)}
      >
        <Ionicons name="arrow-back" size={24} color="#139494" />
      </TouchableOpacity>
      <View style={styles.headerContent}>
        <View style={styles.logoContainer}>
          <LinearGradient
            colors={['#036969', '#0b7f7f']}
            style={styles.logoBackground}
          >
            <Text style={styles.logoText}>RB</Text>
            <View style={styles.logoAccent} />
          </LinearGradient>
        </View>
        <Text style={styles.headerTitle}>Join RentBazaar</Text>
        <Text style={styles.headerSubtitle}>
          {step === 1 ? 'Create your account' : 'Complete your profile'}
        </Text>
      </View>
    </View>
  );

  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Personal Information</Text>
      <Text style={styles.stepDescription}>Let's start with your basic details</Text>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Full Name</Text>
        <View style={[styles.inputWrapper, errors.name && styles.inputError]}>
          <FontAwesome name="user-circle" size={20} color="#0b7f7f" style={styles.inputIcon} />
          <TextInput 
            placeholder="Enter your full name" 
            placeholderTextColor="#7fb3b3" 
            style={styles.input} 
            value={name} 
            onChangeText={(text) => {
              setName(text);
              if (errors.name) {
                const newErrors = { ...errors };
                delete newErrors.name;
                setErrors(newErrors);
              }
            }}
            onBlur={() => {
              setFieldTouched({ ...fieldTouched, name: true });
              const error = validateName(name);
              if (error) {
                setErrors({ ...errors, name: error });
              } else {
                const newErrors = { ...errors };
                delete newErrors.name;
                setErrors(newErrors);
              }
            }}
            autoCapitalize="words"
          />
        </View>
        {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Email Address</Text>
        <View style={[styles.inputWrapper, errors.email && styles.inputError]}>
          <MaterialIcons name="email" size={20} color="#0b7f7f" style={styles.inputIcon} />
          <TextInput 
            placeholder="Enter your email address" 
            placeholderTextColor="#7fb3b3" 
            style={styles.input} 
            value={email} 
            onChangeText={(text) => {
              setEmail(text);
              if (errors.email) {
                const newErrors = { ...errors };
                delete newErrors.email;
                setErrors(newErrors);
              }
            }}
            onBlur={() => {
              setFieldTouched({ ...fieldTouched, email: true });
              const error = validateEmail(email);
              if (error) {
                setErrors({ ...errors, email: error });
              } else {
                const newErrors = { ...errors };
                delete newErrors.email;
                setErrors(newErrors);
              }
            }}
            keyboardType="email-address" 
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
        {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Phone Number</Text>
        <View style={[styles.inputWrapper, errors.phone && styles.inputError]}>
          <MaterialIcons name="phone" size={20} color="#0b7f7f" style={styles.inputIcon} />
          <TextInput 
            placeholder="+92 3XX XXXXXXX" 
            placeholderTextColor="#7fb3b3" 
            style={styles.input} 
            value={phone} 
            onChangeText={(text) => {
              if (!text.startsWith('+92')) {
                setPhone('+92');
              } else {
                if (text.length <= 13) {
                  setPhone(text);
                }
              }
              if (errors.phone) {
                const newErrors = { ...errors };
                delete newErrors.phone;
                setErrors(newErrors);
              }
            }}
            onBlur={() => {
              setFieldTouched({ ...fieldTouched, phone: true });
              const error = validatePhone(phone);
              if (error) {
                setErrors({ ...errors, phone: error });
              } else {
                const newErrors = { ...errors };
                delete newErrors.phone;
                setErrors(newErrors);
              }
            }}
            keyboardType="phone-pad" 
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
        {errors.phone && <Text style={styles.errorText}>{errors.phone}</Text>}
        <Text style={styles.phoneHintText}>
          Pakistani phone number format: +92 3XX XXXXXXX
        </Text>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Password</Text>
        <Text style={styles.passwordRequirements}>
          Password must be 8 characters with a Capital letter, one special character (@$!%*?&.), and one digit
        </Text>
        <View style={[styles.inputWrapper, errors.password && styles.inputError]}>
          <FontAwesome name="lock" size={20} color="#0b7f7f" style={styles.inputIcon} />
          <TextInput 
            placeholder="Create a strong password" 
            placeholderTextColor="#7fb3b3" 
            style={styles.input} 
            value={password} 
            onChangeText={(text) => {
              setPassword(text);
              if (errors.password) {
                const newErrors = { ...errors };
                delete newErrors.password;
                setErrors(newErrors);
              }
            }}
            onBlur={() => {
              setFieldTouched({ ...fieldTouched, password: true });
              const error = validatePassword(password);
              if (error) {
                setErrors({ ...errors, password: error });
              } else {
                const newErrors = { ...errors };
                delete newErrors.password;
                setErrors(newErrors);
              }
            }}
            secureTextEntry={!showPassword}
            autoCorrect={false}
          />
          <TouchableOpacity 
            onPress={() => setShowPassword(!showPassword)}
            style={styles.eyeIcon}
          >
            <Ionicons 
              name={showPassword ? "eye-off" : "eye"} 
              size={20} 
              color="#0b7f7f" 
            />
          </TouchableOpacity>
        </View>
        {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Confirm Password</Text>
        <View style={[styles.inputWrapper, errors.confirmPassword && styles.inputError]}>
          <FontAwesome name="lock" size={20} color="#0b7f7f" style={styles.inputIcon} />
          <TextInput 
            placeholder="Confirm your password" 
            placeholderTextColor="#7fb3b3" 
            style={styles.input} 
            value={confirmPassword} 
            onChangeText={(text) => {
              setConfirmPassword(text);
              if (errors.confirmPassword) {
                const newErrors = { ...errors };
                delete newErrors.confirmPassword;
                setErrors(newErrors);
              }
            }}
            onBlur={() => {
              setFieldTouched({ ...fieldTouched, confirmPassword: true });
              const error = validateConfirmPassword(confirmPassword, password);
              if (error) {
                setErrors({ ...errors, confirmPassword: error });
              } else {
                const newErrors = { ...errors };
                delete newErrors.confirmPassword;
                setErrors(newErrors);
              }
            }}
            secureTextEntry={!showConfirmPassword}
            autoCorrect={false}
          />
          <TouchableOpacity 
            onPress={() => setShowConfirmPassword(!showConfirmPassword)}
            style={styles.eyeIcon}
          >
            <Ionicons 
              name={showConfirmPassword ? "eye-off" : "eye"} 
              size={20} 
              color="#0b7f7f" 
            />
          </TouchableOpacity>
        </View>
        {errors.confirmPassword && <Text style={styles.errorText}>{errors.confirmPassword}</Text>}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Date of Birth</Text>
        <TouchableOpacity 
          style={[styles.inputWrapper, errors.birthdate && styles.inputError]}
          onPress={() => setShowDatePicker(true)}
        >
          <FontAwesome name="calendar" size={20} color="#0b7f7f" style={styles.inputIcon} />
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
              if (errors.birthdate) {
                const newErrors = { ...errors };
                delete newErrors.birthdate;
                setErrors(newErrors);
              }
            }
          }}
        />
      )}

      <TouchableOpacity 
        style={styles.continueButton}
        onPress={() => validateStep1() && setStep(2)}
      >
        <LinearGradient
          colors={['#036969', '#0b7f7f', '#139494']}
          style={styles.buttonGradient}
        >
          <Text style={styles.continueButtonText}>Continue</Text>
          <MaterialIcons name="arrow-forward" size={20} color="#ffffff" />
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Verification & Role</Text>
      <Text style={styles.stepDescription}>Help us verify your identity and choose your role</Text>

      <View style={styles.uploadSection}>
        <Text style={styles.uploadLabel}>Personal Photo</Text>
        <TouchableOpacity 
          style={[styles.imageUploadButton, errors.personalImage && styles.uploadError]}
          onPress={() => handleImagePick(setPersonalImage, 'personal')}
        >
          {personalImage ? (
            <View style={styles.imagePreviewContainer}>
              <Image source={{ uri: personalImage }} style={styles.personalImagePreview} />
              <LinearGradient
                colors={['rgba(3, 105, 105, 0.8)', 'rgba(19, 148, 148, 0.8)']}
                style={styles.imageOverlay}
              >
                <Ionicons name="camera" size={24} color="#ffffff" />
                <Text style={styles.changeImageText}>Change Photo</Text>
              </LinearGradient>
            </View>
          ) : (
            <View style={styles.uploadPlaceholder}>
              <Ionicons name="person-add" size={40} color="#0b7f7f" />
              <Text style={styles.uploadPlaceholderText}>Upload Personal Photo</Text>
              <Text style={styles.uploadHintText}>Clear photo of yourself</Text>
            </View>
          )}
        </TouchableOpacity>
        {errors.personalImage && <Text style={styles.errorText}>{errors.personalImage}</Text>}
      </View>

      <View style={styles.uploadSection}>
        <Text style={styles.uploadLabel}>CNIC Photo</Text>
        <TouchableOpacity 
          style={[styles.imageUploadButton, errors.cnicImage && styles.uploadError]}
          onPress={() => handleImagePick(setCnicImage, 'cnic')}
        >
          {cnicImage ? (
            <View style={styles.imagePreviewContainer}>
              <Image source={{ uri: cnicImage }} style={styles.cnicImagePreview} />
              <LinearGradient
                colors={['rgba(3, 105, 105, 0.8)', 'rgba(19, 148, 148, 0.8)']}
                style={styles.imageOverlay}
              >
                <MaterialIcons name="camera-alt" size={24} color="#ffffff" />
                <Text style={styles.changeImageText}>Change Photo</Text>
              </LinearGradient>
            </View>
          ) : (
            <View style={styles.uploadPlaceholder}>
              <MaterialIcons name="badge" size={40} color="#0b7f7f" />
              <Text style={styles.uploadPlaceholderText}>Upload CNIC Photo</Text>
              <Text style={styles.uploadHintText}>Clear photo of both sides</Text>
            </View>
          )}
        </TouchableOpacity>
        {errors.cnicImage && <Text style={styles.errorText}>{errors.cnicImage}</Text>}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>CNIC Number</Text>
        <View style={[styles.inputWrapper, errors.cnicNumber && styles.inputError]}>
          <MaterialCommunityIcons name="card-account-details" size={20} color="#0b7f7f" style={styles.inputIcon} />
          <TextInput 
            placeholder="Without Dashes" 
            placeholderTextColor="#7fb3b3" 
            style={styles.input} 
            value={formatCNIC(cnicNumber)}
            onChangeText={(text) => {
              const cleaned = text.replace(/\D/g, '');
              if (cleaned.length <= 13) {
                setCnicNumber(cleaned);
                // Clear error when user starts typing again
                if (errors.cnicNumber) {
                  const newErrors = { ...errors };
                  delete newErrors.cnicNumber;
                  setErrors(newErrors);
                }
              }
            }}
            onBlur={() => {
              setFieldTouched({ ...fieldTouched, cnicNumber: true });
              const error = validateCnic(cnicNumber);
              if (error) {
                setErrors({ ...errors, cnicNumber: error });
              } else {
                const newErrors = { ...errors };
                delete newErrors.cnicNumber;
                setErrors(newErrors);
              }
            }}
            keyboardType="numeric" 
            maxLength={15}
          />
        </View>
        {errors.cnicNumber && <Text style={styles.errorText}>{errors.cnicNumber}</Text>}
      </View>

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
          placeholder="Select your location on map"
          style={errors.location && styles.locationSelectorError}
        />
        {errors.location && <Text style={styles.errorText}>{errors.location}</Text>}
      </View>

      <View style={styles.socialMediaSection}>
        <Text style={styles.socialMediaTitle}>Social Media Verification</Text>
        <Text style={styles.socialMediaDescription}>
          Add your social media profiles to help renters verify your identity. At least one social media profile (Facebook or Instagram) is required.
        </Text>
        
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Facebook Profile URL (Optional)</Text>
          <View style={[styles.inputWrapper, errors.facebook && styles.inputError]}>
            <FontAwesome name="facebook" size={20} color="#0b7f7f" style={styles.inputIcon} />
            <TextInput 
              placeholder="https://facebook.com/yourprofile" 
              placeholderTextColor="#7fb3b3" 
              style={styles.input} 
              value={socialMedia.facebook} 
              onChangeText={(text) => {
                setSocialMedia(prev => ({ ...prev, facebook: text }));
                if (errors.facebook) {
                  const newErrors = { ...errors };
                  delete newErrors.facebook;
                  setErrors(newErrors);
                }
                if (errors.socialMedia) {
                  const newErrors = { ...errors };
                  delete newErrors.socialMedia;
                  setErrors(newErrors);
                }
              }}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
          </View>
          {errors.facebook && <Text style={styles.errorText}>{errors.facebook}</Text>}
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Instagram Profile URL (Optional)</Text>
          <View style={[styles.inputWrapper, errors.instagram && styles.inputError]}>
            <FontAwesome name="instagram" size={20} color="#0b7f7f" style={styles.inputIcon} />
            <TextInput 
              placeholder="https://instagram.com/yourprofile" 
              placeholderTextColor="#7fb3b3" 
              style={styles.input} 
              value={socialMedia.instagram} 
              onChangeText={(text) => {
                setSocialMedia(prev => ({ ...prev, instagram: text }));
                if (errors.instagram) {
                  const newErrors = { ...errors };
                  delete newErrors.instagram;
                  setErrors(newErrors);
                }
                if (errors.socialMedia) {
                  const newErrors = { ...errors };
                  delete newErrors.socialMedia;
                  setErrors(newErrors);
                }
              }}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
          </View>
          {errors.instagram && <Text style={styles.errorText}>{errors.instagram}</Text>}
        </View>
        
        {errors.socialMedia && <Text style={styles.errorText}>{errors.socialMedia}</Text>}
      </View>

      <View style={styles.roleSection}>
        <Text style={styles.roleTitle}>Choose Your Role</Text>
        <Text style={styles.roleDescription}>Select how you want to use RentBazaar</Text>
        
        <View style={styles.roleContainer}>
          <TouchableOpacity
            style={[styles.roleButton, userType === 'owner' && styles.roleButtonSelected]}
            onPress={() => {
              setUserType('owner');
              if (errors.userType) {
                const newErrors = { ...errors };
                delete newErrors.userType;
                setErrors(newErrors);
              }
            }}
          >
            <LinearGradient
              colors={userType === 'owner' ? ['#036969', '#0b7f7f'] : ['#ffffff', '#ffffff']}
              style={styles.roleButtonGradient}
            >
              <MaterialIcons 
                name="home-work" 
                size={32} 
                color={userType === 'owner' ? "#ffffff" : "#036969"} 
              />
              <Text style={[styles.roleButtonTitle, userType === 'owner' && styles.roleButtonTitleSelected]}>
                Owner
              </Text>
              <Text style={[styles.roleButtonSubtitle, userType === 'owner' && styles.roleButtonSubtitleSelected]}>
                Rent out your items
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.roleButton, userType === 'renter' && styles.roleButtonSelected]}
            onPress={() => {
              setUserType('renter');
              if (errors.userType) {
                const newErrors = { ...errors };
                delete newErrors.userType;
                setErrors(newErrors);
              }
            }}
          >
            <LinearGradient
              colors={userType === 'renter' ? ['#036969', '#0b7f7f'] : ['#ffffff', '#ffffff']}
              style={styles.roleButtonGradient}
            >
              <MaterialIcons 
                name="shopping-bag" 
                size={32} 
                color={userType === 'renter' ? "#ffffff" : "#036969"} 
              />
              <Text style={[styles.roleButtonTitle, userType === 'renter' && styles.roleButtonTitleSelected]}>
                Renter
              </Text>
              <Text style={[styles.roleButtonSubtitle, userType === 'renter' && styles.roleButtonSubtitleSelected]}>
                Rent items you need
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
        {errors.userType && <Text style={styles.errorText}>{errors.userType}</Text>}
      </View>

      <TouchableOpacity 
        style={[styles.registerButton, isLoading && styles.registerButtonDisabled]}
        onPress={handleRegister}
        disabled={isLoading}
      >
        <LinearGradient
          colors={['#036969', '#0b7f7f', '#139494']}
          style={styles.buttonGradient}
        >
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <MaterialIcons name="refresh" size={20} color="#ffffff" />
              <Text style={styles.registerButtonText}>Creating Account...</Text>
            </View>
          ) : (
            <>
              <MaterialIcons name="check-circle" size={20} color="#ffffff" />
              <Text style={styles.registerButtonText}>Create Account</Text>
            </>
          )}
        </LinearGradient>
      </TouchableOpacity>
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
        <ScrollView 
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {renderHeader()}
          {renderProgressBar()}
          
          <View style={styles.formCard}>
            {step === 1 ? renderStep1() : renderStep2()}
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
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 30,
  },

  headerSection: {
    marginBottom: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  headerContent: {
    alignItems: 'center',
  },
  logoContainer: {
    marginBottom: 12,
  },
  logoBackground: {
    width: 60,
    height: 60,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
  },
  logoText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: {width: 1, height: 1},
    textShadowRadius: 2,
  },
  logoAccent: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 10,
    height: 10,
    backgroundColor: '#139494',
    borderRadius: 5,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#0e3030',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#094d4d',
    textAlign: 'center',
  },

  progressContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  progressBackground: {
    width: '100%',
    height: 6,
    backgroundColor: '#b3d9d9',
    borderRadius: 3,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#036969',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 14,
    color: '#094d4d',
    fontWeight: '600',
  },

  formCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#cce6e6',
  },

  stepContainer: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0e3030',
    marginBottom: 8,
    textAlign: 'center',
  },
  stepDescription: {
    fontSize: 16,
    color: '#094d4d',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 22,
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
  passwordRequirements: {
    fontSize: 12,
    color: '#7f7f7f',
    marginBottom: 8,
    fontStyle: 'italic',
    lineHeight: 16,
  },
  phoneHintText: {
    fontSize: 12,
    color: '#7f7f7f',
    marginTop: 4,
    fontStyle: 'italic',
    lineHeight: 16,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f7fdfd',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 4,
    height: 52,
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
  input: {
    flex: 1,
    color: '#0e3030',
    fontSize: 16,
    fontWeight: '500',
  },
  eyeIcon: {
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

  uploadSection: {
    marginBottom: 24,
  },
  uploadLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0e3030',
    marginBottom: 12,
  },
  imageUploadButton: {
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#cce6e6',
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  uploadError: {
    borderColor: '#e74c3c',
  },
  imagePreviewContainer: {
    position: 'relative',
    width: '100%',
  },
  personalImagePreview: {
    width: '100%',
    height: 120,
    borderRadius: 10,
  },
  cnicImagePreview: {
    width: '100%',
    height: 80,
    borderRadius: 10,
  },
  imageOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
  },
  changeImageText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  uploadPlaceholder: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  uploadPlaceholderText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0e3030',
    marginTop: 8,
  },
  uploadHintText: {
    fontSize: 14,
    color: '#094d4d',
    marginTop: 4,
  },

  socialMediaSection: {
    marginBottom: 32,
  },
  socialMediaTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0e3030',
    marginBottom: 8,
    textAlign: 'center',
  },
  socialMediaDescription: {
    fontSize: 14,
    color: '#094d4d',
    textAlign: 'center',
    marginBottom: 20,
  },

  roleSection: {
    marginBottom: 32,
  },
  roleTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0e3030',
    marginBottom: 8,
    textAlign: 'center',
  },
  roleDescription: {
    fontSize: 14,
    color: '#094d4d',
    textAlign: 'center',
    marginBottom: 20,
  },
  roleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  roleButton: {
    flex: 1,
    borderRadius: 12,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  roleButtonSelected: {
    shadowOpacity: 0.25,
    elevation: 6,
  },
  roleButtonGradient: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#cce6e6',
  },
  roleButtonTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0e3030',
    marginTop: 8,
  },
  roleButtonTitleSelected: {
    color: '#ffffff',
  },
  roleButtonSubtitle: {
    fontSize: 12,
    color: '#094d4d',
    marginTop: 4,
    textAlign: 'center',
  },
  roleButtonSubtitleSelected: {
    color: '#ffffff',
    opacity: 0.9,
  },

  continueButton: {
    borderRadius: 12,
    marginTop: 16,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  registerButton: {
    borderRadius: 12,
    marginTop: 24,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  registerButtonDisabled: {
    opacity: 0.7,
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
  },
  continueButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    marginRight: 8,
  },
  registerButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    marginLeft: 8,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  
  // Location selector styles
  locationSelectorError: {
    borderColor: '#e74c3c',
    borderWidth: 1,
  },

});

export default Registration;