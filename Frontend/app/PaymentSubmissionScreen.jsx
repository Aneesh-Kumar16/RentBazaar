import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, Alert, ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform, TextInput } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const PaymentSubmissionScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { rentalRequestId } = params;
  
  const [paymentReceipt, setPaymentReceipt] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [productData, setProductData] = useState(null);
  const [fetchingData, setFetchingData] = useState(true);

  const paymentMethods = ['Cash', 'Bank Transfer'];

  useEffect(() => {
    fetchRentalRequestData();
  }, []);

  const fetchRentalRequestData = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`http://172.16.182.244:3000/rentalRequests/${rentalRequestId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setProductData(data);
        if (data.productID?.price) {
          setPaymentAmount(data.productID.price.toString());
        }
      } else {
        Alert.alert('Error', 'Failed to load rental request data.');
        router.back();
      }
    } catch (error) {
      console.error('Error fetching rental request data:', error);
      Alert.alert('Error', 'Failed to load rental request data.');
      router.back();
    } finally {
      setFetchingData(false);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!paymentReceipt) {
      newErrors.paymentReceipt = 'Payment receipt image is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleImagePick = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant camera roll permissions to upload payment receipt.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled) {
        setPaymentReceipt(result.assets[0].uri);
        if (errors.paymentReceipt) {
          const newErrors = { ...errors };
          delete newErrors.paymentReceipt;
          setErrors(newErrors);
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  const handleSubmitPayment = async () => {
    if (!validateForm()) {
      Alert.alert('Validation Error', 'Please fill all required fields correctly.');
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('paymentAmount', paymentAmount);
      formData.append('paymentMethod', paymentMethod);

      const filename = paymentReceipt.split('/').pop();
      const type = `image/${filename.split('.').pop()}`;
      formData.append('paymentReceipt', {
        uri: paymentReceipt,
        name: filename,
        type,
      });

      const token = await AsyncStorage.getItem('token');

      const response = await fetch(`http://172.16.182.244:3000/rentalRequests/${rentalRequestId}/submit-payment`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await response.json();

      if (response.ok) {
        Alert.alert(
          'Payment Submitted!',
          'Your payment receipt has been submitted successfully. The owner will review and confirm it.',
          [
            {
              text: 'OK',
              onPress: () => router.back()
            }
          ]
        );
      } else {
        Alert.alert('Submission Failed', result.message || 'Unable to submit payment receipt. Please try again.');
      }
    } catch (error) {
      console.error('Payment submission error:', error);
      Alert.alert('Network Error', 'Unable to connect to server. Please check your connection and try again.');
    } finally {
      setLoading(false);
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
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <MaterialIcons name="payment" size={28} color="#ffffff" />
          <Text style={styles.headerTitle}>Submit Payment</Text>
        </View>
        <View style={styles.headerSpacer} />
      </View>
    </LinearGradient>
  );

  const renderImageUpload = () => (
    <View style={styles.uploadSection}>
      <Text style={styles.sectionTitle}>Payment Receipt</Text>
      <TouchableOpacity 
        style={[styles.imageContainer, errors.paymentReceipt && styles.imageContainerError]} 
        onPress={handleImagePick}
        activeOpacity={0.8}
      >
        {paymentReceipt ? (
          <View style={styles.imagePreviewContainer}>
            <Image source={{ uri: paymentReceipt }} style={styles.image} />
            <LinearGradient
              colors={['rgba(3, 105, 105, 0.8)', 'rgba(19, 148, 148, 0.8)']}
              style={styles.imageOverlay}
            >
              <MaterialIcons name="camera-alt" size={24} color="#ffffff" />
              <Text style={styles.changeImageText}>Change Receipt</Text>
            </LinearGradient>
          </View>
        ) : (
          <View style={styles.imagePlaceholder}>
            <MaterialIcons name="receipt" size={48} color="#0b7f7f" />
            <Text style={styles.imagePlaceholderText}>Upload Payment Receipt</Text>
            <Text style={styles.imagePlaceholderSubtext}>Tap to select from gallery</Text>
          </View>
        )}
      </TouchableOpacity>
      {errors.paymentReceipt && <Text style={styles.errorText}>{errors.paymentReceipt}</Text>}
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
      </View>
      {errors[field] && <Text style={styles.errorText}>{errors[field]}</Text>}
    </View>
  );

  const renderPaymentAmountField = () => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>Payment Amount</Text>
      <View style={[styles.inputContainer, styles.readOnlyInput]}>
        <Text style={styles.paymentAmountText}>Rs {paymentAmount || '0'}</Text>
      </View>
    </View>
  );

  const renderPaymentMethodSelector = () => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>Payment Method</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.methodScroll}>
        {paymentMethods.map((method) => (
          <TouchableOpacity
            key={method}
            style={[
              styles.methodChip,
              paymentMethod === method && styles.methodChipSelected
            ]}
            onPress={() => setPaymentMethod(method)}
          >
            <Text style={[
              styles.methodChipText,
              paymentMethod === method && styles.methodChipTextSelected
            ]}>
              {method}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  if (fetchingData) {
    return (
      <LinearGradient
        colors={['#e6f5f5', '#f0f9f9']}
        style={[styles.container, styles.center]}
      >
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#036969" />
          <Text style={styles.loadingText}>Loading payment details...</Text>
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
            <Text style={styles.formTitle}>Submit Payment Receipt</Text>
            <Text style={styles.formSubtitle}>Upload your payment receipt to confirm the rental</Text>
            
            {renderImageUpload()}
            {renderPaymentAmountField()}
            {renderPaymentMethodSelector()}
            
            <TouchableOpacity 
              style={[styles.submitButton, loading && styles.submitButtonDisabled]} 
              onPress={handleSubmitPayment} 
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
                    <Text style={styles.submitButtonText}>Submitting...</Text>
                  </View>
                ) : (
                  <>
                    <MaterialIcons name="send" size={20} color="#ffffff" />
                    <Text style={styles.submitButtonText}>Submit Payment</Text>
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
  
  methodScroll: {
    marginBottom: 8,
  },
  methodChip: {
    backgroundColor: '#f7fdfd',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#cce6e6',
  },
  methodChipSelected: {
    backgroundColor: '#036969',
    borderColor: '#036969',
  },
  methodChipText: {
    fontSize: 14,
    color: '#094d4d',
    fontWeight: '500',
  },
  methodChipTextSelected: {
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
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#0e3030',
    fontWeight: '500',
  },
  readOnlyInput: {
    backgroundColor: '#f8f9fa',
    borderColor: '#e9ecef',
  },
  paymentAmountText: {
    color: '#0e3030',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default PaymentSubmissionScreen;
