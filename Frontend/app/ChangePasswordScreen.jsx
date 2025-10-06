import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform, ActivityIndicator, ScrollView } from 'react-native';
import { useRouter, useNavigation, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const ChangePasswordScreen = () => {
  const router = useRouter();
  const navigation = useNavigation();
  
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      const checkAuthAndClear = async () => {
        const token = await AsyncStorage.getItem('token');
        if (token) {
          setCurrentPassword('');
          setNewPassword('');
          setConfirmPassword('');
          setErrors({});
        } else {
          console.log('No authentication token found on focus, redirecting to login');
          router.push('/LoginScreen');
        }
      };
      
      checkAuthAndClear();
    }, [])
  );

  const validateForm = () => {
    const newErrors = {};
    
    if (!currentPassword) newErrors.currentPassword = 'Current password is required';
    if (!newPassword) newErrors.newPassword = 'New password is required';
    
   
    if (newPassword.length < 8 || !/(?=.*[A-Z])(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?])(?=.*\d)/.test(newPassword)) {
      newErrors.newPassword = 'Password must be 8 characters with a Capital letter, one special character, and one digit';
    }
    
    if (!confirmPassword) newErrors.confirmPassword = 'Please confirm your new password';
    if (newPassword !== confirmPassword) newErrors.confirmPassword = 'New passwords do not match';
    if (currentPassword === newPassword) newErrors.newPassword = 'New password must be different from current password';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChangePassword = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fix the errors and try again.');
      return;
    }

    setLoading(true);
    
    try {
      const token = await AsyncStorage.getItem('token');
      
      const response = await fetch('http://172.16.182.244:3000/api/users/change-password', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const data = await response.json();

      if (response.ok) {
       
        await AsyncStorage.multiRemove([
          'token',
          'userId',
          'username',
          'userType',
          'personalPicture'
        ]);

        Alert.alert(
          'Password Changed!',
          'Your password has been successfully updated. For security reasons, you need to log in again with your new password.',
          [
            {
              text: 'Login Now',
              onPress: () => router.replace('/LoginScreen')
            }
          ]
        );
      } else {
        Alert.alert('Password Change Failed', data.message || 'Unable to change password. Please try again.');
      }
    } catch (error) {
      Alert.alert('Network Error', 'Unable to connect to server. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const clearError = (field) => {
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
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <MaterialIcons name="lock" size={28} color="#ffffff" />
          <Text style={styles.headerTitle}>Change Password</Text>
        </View>
        <View style={styles.headerSpacer} />
      </View>
    </LinearGradient>
  );

  const renderPasswordField = (
    field, 
    value, 
    onChangeText, 
    placeholder, 
    showPassword, 
    toggleShow,
    icon = 'lock'
  ) => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{placeholder}</Text>
      {field === 'newPassword' && (
        <Text style={styles.passwordRequirements}>
          Password must be 8 characters with a Capital letter, one special character, and one digit
        </Text>
      )}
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
          secureTextEntry={!showPassword}
          autoCorrect={false}
          autoCapitalize="none"
        />
        <TouchableOpacity onPress={toggleShow} style={styles.eyeButton}>
          <Ionicons 
            name={showPassword ? "eye-off" : "eye"} 
            size={20} 
            color="#0b7f7f" 
          />
        </TouchableOpacity>
      </View>
      {errors[field] && <Text style={styles.errorText}>{errors[field]}</Text>}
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
          style={styles.scrollView}
          contentContainerStyle={styles.scrollViewContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Update Your Password</Text>
            <Text style={styles.formSubtitle}>Choose a strong password to keep your account secure</Text>
            
            <View style={styles.securityTip}>
              <MaterialIcons name="security" size={20} color="#036969" />
              <Text style={styles.securityTipText}>
                Use a strong password with 8 characters including a capital letter, special character, and digit.
              </Text>
            </View>

            {renderPasswordField(
              'currentPassword',
              currentPassword,
              setCurrentPassword,
              'Current Password',
              showCurrentPassword,
              () => setShowCurrentPassword(!showCurrentPassword),
              'lock-outline'
            )}

            {renderPasswordField(
              'newPassword',
              newPassword,
              setNewPassword,
              'New Password',
              showNewPassword,
              () => setShowNewPassword(!showNewPassword),
              'lock'
            )}

            {renderPasswordField(
              'confirmPassword',
              confirmPassword,
              setConfirmPassword,
              'Confirm New Password',
              showConfirmPassword,
              () => setShowConfirmPassword(!showConfirmPassword),
              'lock'
            )}

            <View style={styles.passwordStrength}>
              <Text style={styles.strengthTitle}>Password Requirements:</Text>
              <View style={styles.requirementsList}>
                <View style={styles.requirement}>
                  <MaterialIcons 
                    name={newPassword.length >= 8 ? "check-circle" : "radio-button-unchecked"} 
                    size={16} 
                    color={newPassword.length >= 8 ? "#139494" : "#7fb3b3"} 
                  />
                  <Text style={[
                    styles.requirementText,
                    newPassword.length >= 8 && styles.requirementMet
                  ]}>
                    At least 8 characters
                  </Text>
                </View>
                <View style={styles.requirement}>
                  <MaterialIcons 
                    name={/[A-Z]/.test(newPassword) ? "check-circle" : "radio-button-unchecked"} 
                    size={16} 
                    color={/[A-Z]/.test(newPassword) ? "#139494" : "#7fb3b3"} 
                  />
                  <Text style={[
                    styles.requirementText,
                    /[A-Z]/.test(newPassword) && styles.requirementMet
                  ]}>
                    Contains capital letter
                  </Text>
                </View>
                <View style={styles.requirement}>
                  <MaterialIcons 
                    name={/\d/.test(newPassword) ? "check-circle" : "radio-button-unchecked"} 
                    size={16} 
                    color={/\d/.test(newPassword) ? "#139494" : "#7fb3b3"} 
                  />
                  <Text style={[
                    styles.requirementText,
                    /\d/.test(newPassword) && styles.requirementMet
                  ]}>
                    Contains digit
                  </Text>
                </View>
                <View style={styles.requirement}>
                  <MaterialIcons 
                    name={/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword) ? "check-circle" : "radio-button-unchecked"} 
                    size={16} 
                    color={/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword) ? "#139494" : "#7fb3b3"} 
                  />
                  <Text style={[
                    styles.requirementText,
                    /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword) && styles.requirementMet
                  ]}>
                    Contains special character
                  </Text>
                </View>
              </View>
            </View>
            
            <View style={styles.buttonContainer}>
              <TouchableOpacity 
                style={styles.cancelButton} 
                onPress={() => router.back()}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.changeButton, loading && styles.changeButtonDisabled]} 
                onPress={handleChangePassword} 
                disabled={loading}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={['#036969', '#0b7f7f', '#139494']}
                  style={styles.changeButtonGradient}
                >
                  {loading ? (
                    <View style={styles.loadingContainer}>
                      <ActivityIndicator size="small" color="#ffffff" />
                      <Text style={styles.changeButtonText}>Changing...</Text>
                    </View>
                  ) : (
                    <>
                      <MaterialIcons name="security" size={20} color="#ffffff" />
                      <Text style={styles.changeButtonText}>Change Password</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
            
            <View style={styles.helpSection}>
              <MaterialIcons name="info" size={16} color="#094d4d" />
              <Text style={styles.helpText}>
                After changing your password, you'll need to log in again on other devices.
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
  gradientContainer: {
    flex: 1,
  },
  
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    flexGrow: 1,
    paddingBottom: 20,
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
  
  formCard: {
    backgroundColor: '#ffffff',
    marginHorizontal: 20,
    marginTop: -10,
    borderRadius: 20,
    padding: 24,
    paddingBottom: 40,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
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
    marginBottom: 24,
    lineHeight: 22,
  },
  
  securityTip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#f0f9f9',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: '#036969',
  },
  securityTipText: {
    fontSize: 14,
    color: '#094d4d',
    marginLeft: 12,
    flex: 1,
    lineHeight: 20,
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
  eyeButton: {
    padding: 4,
  },
  errorText: {
    color: '#e74c3c',
    fontSize: 14,
    marginTop: 4,
    marginLeft: 4,
  },
  
  passwordStrength: {
    backgroundColor: '#f7fdfd',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#cce6e6',
  },
  strengthTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0e3030',
    marginBottom: 12,
  },
  requirementsList: {
    gap: 8,
  },
  requirement: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  requirementText: {
    fontSize: 14,
    color: '#7fb3b3',
    marginLeft: 8,
  },
  requirementMet: {
    color: '#139494',
    fontWeight: '500',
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
  changeButton: {
    flex: 1,
    borderRadius: 12,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  changeButtonDisabled: {
    opacity: 0.7,
  },
  changeButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
  },
  changeButtonText: {
    color: '#ffffff',
    fontSize: 16,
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
});

export default ChangePasswordScreen;