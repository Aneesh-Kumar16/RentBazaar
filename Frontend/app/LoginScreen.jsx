import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image, Alert,ScrollView,KeyboardAvoidingView,Platform,Dimensions
} from 'react-native';
import { useRouter, useNavigation } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMyContext } from './context/MyContext';
import { MaterialIcons, FontAwesome, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

const LoginScreen = () => {
  const router = useRouter();
  const navigation = useNavigation();
  const { setUserRole, reloadRoles } = useMyContext();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [fieldTouched, setFieldTouched] = useState({});

  useEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  // validation
  const validateEmail = (value) => {
    if (!value.trim()) return 'Email address is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) return 'Please enter a valid email address';
    return null;
  };

  const validatePassword = (value) => {
    if (!value) return 'Password is required';
    return null;
  };

  const validateInput = () => {
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);
    
    if (emailError || passwordError) {
      setErrors({ email: emailError, password: passwordError });
      return false;
    }
    
    setErrors({});
    return true;
  };

  const handleLogin = async () => {
    if (!validateInput()) return;

    setIsLoading(true);
    try {
      const response = await fetch('http://172.16.182.244:3000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        const { token, user } = data;

        if (!user || !user.role) {
          Alert.alert('Error', 'Invalid user data returned.');
          return;
        }

        if (user.role === 'admin') {
          Alert.alert('Access Denied', 'User not found.');
          return;
        }

        if (user.status === 'suspended') {
          Alert.alert('Account Suspended', 'Your account has been Suspended.');
          return;
        }

        await AsyncStorage.setItem('token', token);
        await AsyncStorage.setItem('role', user.role);
        await AsyncStorage.setItem('userId', user._id);
        await AsyncStorage.setItem('userName', user.username);

        await reloadRoles();
        
        setUserRole(user.role);

        Alert.alert('Welcome Back!', `Successfully logged in as ${user.role}.`);

        if (user.role === 'owner') {
          router.replace('/(ownertabs)/OwnerDashboard');
        } else if (user.role === 'renter') {
          router.replace('/(renter)/RenterDashboard');
        } else {
          Alert.alert('Error', 'Invalid user role detected.');
        }
      } else {
        Alert.alert('Login Failed', data.message || 'Invalid email or password. Please try again.');
      }
    } catch (error) {
      console.error('Login error:', error);
      Alert.alert('Connection Error', 'Unable to connect to server. Please check your internet connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <LinearGradient
        colors={['#dde5da', '#dde5da', '#dde5da']}
        style={styles.gradientContainer}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.logoSection}>
            <View style={styles.logoContainer}>
              <View style={styles.logoBackground}>
                <Image
                  source={require('../../Frontend/image src/logo.jpeg')}
                  style={styles.logoImage}
                  resizeMode="contain"
                />
                <View style={styles.logoAccent} />
              </View>
            </View>
          </View>

          <View style={styles.formSection}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email Address</Text>
              <View style={styles.inputWrapper}>
                <MaterialIcons name="email" size={20} color="#6b8e6b" style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, errors.email && styles.inputError]}
                  placeholder="Enter your email"
                  placeholderTextColor="#a5b8a5"
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    // Clear error when user starts typing again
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
              <Text style={styles.inputLabel}>Password</Text>
              <View style={styles.inputWrapper}>
                <MaterialIcons name="lock" size={20} color="#6b8e6b" style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, errors.password && styles.inputError]}
                  placeholder="Enter your password"
                  placeholderTextColor="#a5b8a5"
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
                    color="#6b8e6b" 
                  />
                </TouchableOpacity>
              </View>
              {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
            </View>

            <TouchableOpacity style={styles.forgotPasswordContainer}>
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.loginButton, isLoading && styles.loginButtonDisabled]} 
              onPress={handleLogin}
              disabled={isLoading}
            >
              <LinearGradient
                colors={['#4a7c59', '#5d8f6a']}
                style={styles.loginButtonGradient}
              >
                {isLoading ? (
                  <View style={styles.loadingContainer}>
                    <MaterialIcons name="refresh" size={20} color="#ffffff" />
                    <Text style={styles.loginButtonText}>Signing In...</Text>
                  </View>
                ) : (
                  <>
                    <MaterialIcons name="login" size={20} color="#ffffff" />
                    <Text style={styles.loginButtonText}>Sign In</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.signupSection}>
              <Text style={styles.signupText}>Don't have an account?</Text>
              <TouchableOpacity 
                style={styles.signupButton}
                onPress={() => router.push('/Registration')}
              >
                <Text style={styles.signupButtonText}>Create Account</Text>
                <MaterialIcons name="arrow-forward" size={16} color="#4a7c59" />
              </TouchableOpacity>
            </View>

            <View style={styles.featuresContainer}>
              <View style={styles.featureItem}>
                <MaterialIcons name="devices" size={24} color="#6b8e6b" />
                <Text style={styles.featureText}>Rent Electronics</Text>
              </View>
              <View style={styles.featureItem}>
                <MaterialIcons name="home-work" size={24} color="#6b8e6b" />
                <Text style={styles.featureText}>List Your Items</Text>
              </View>
              <View style={styles.featureItem}>
                <MaterialIcons name="security" size={24} color="#6b8e6b" />
                <Text style={styles.featureText}>Secure Transactions</Text>
              </View>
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
  gradientContainer: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 30,
  },

  logoSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoContainer: {
    marginBottom: 16,
  },
  logoImage: {
    width: 180,
    height: 180,
    borderRadius: 15, 
  },
  brandName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2d4a32',
    letterSpacing: 2,
    marginBottom: 4,
  },

  formSection: {
    flex: 1,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2d4a32',
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 4,
    height: 52,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#e8f0e8',
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    color: '#2d4a32',
    fontSize: 16,
    fontWeight: '500',
  },
  inputError: {
    borderColor: '#e74c3c',
    backgroundColor: '#fef5f5',
  },
  errorText: {
    color: '#e74c3c',
    fontSize: 14,
    marginTop: 4,
    marginLeft: 4,
  },
  eyeIcon: {
    padding: 4,
  },

  forgotPasswordContainer: {
    alignItems: 'flex-end',
    marginBottom: 24,
  },
  forgotPasswordText: {
    color: '#4a7c59',
    fontSize: 14,
    fontWeight: '600',
  },

  loginButton: {
    borderRadius: 12,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
  loginButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
  },
  loginButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    marginLeft: 8,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#c5d3c5',
  },
  dividerText: {
    marginHorizontal: 16,
    color: '#6b8e6b',
    fontSize: 14,
    fontWeight: '500',
  },

  signupSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  signupText: {
    fontSize: 16,
    color: '#6b8e6b',
    marginBottom: 12,
  },
  signupButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#4a7c59',
  },
  signupButtonText: {
    color: '#4a7c59',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },

  featuresContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#e8f0e8',
  },
  featureItem: {
    alignItems: 'center',
    flex: 1,
  },
  featureText: {
    fontSize: 12,
    color: '#6b8e6b',
    marginTop: 8,
    textAlign: 'center',
    fontWeight: '500',
  },
});

export default LoginScreen;