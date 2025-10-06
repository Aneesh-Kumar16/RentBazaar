import React, { useState } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import chatApiService from '../services/chatApiService';

const StartChatButton = ({ productId, otherUserId, productName, productPrice, style }) => {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleStartChat = async () => {
    try {
      setIsLoading(true);
      
      // Get current user info
      const currentUserId = await AsyncStorage.getItem('userId');
      const currentUserRole = await AsyncStorage.getItem('role');
      
      if (!currentUserId) {
        Alert.alert('Error', 'Please log in to start a chat');
        return;
      }

      // Don't allow users to chat with themselves
      if (currentUserId === otherUserId) {
        Alert.alert('Info', 'You cannot chat with yourself');
        return;
      }

      console.log('Starting chat with:', { productId, otherUserId, currentUserId });

      // Create or get existing conversation (will return existing conversation if same renter-owner pair exists)
      const conversation = await chatApiService.createConversation(productId, otherUserId);
      
      console.log('Conversation created/retrieved:', conversation._id);
      
      // Navigate to chat screen
      router.push({
        pathname: '/ChatConversationScreen',
        params: {
          conversationId: conversation._id,
          productId: conversation.product?._id || productId,
          otherUserId: otherUserId,
          productName: productName,
          productPrice: productPrice?.toString(),
          showProductBadge: 'true', // Flag to indicate this should show product badge
        }
      });
      
    } catch (error) {
      console.error('Error starting chat:', error);
      Alert.alert('Error', 'Failed to start chat. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <TouchableOpacity
      style={[styles.button, style]}
      onPress={handleStartChat}
      disabled={isLoading}
      activeOpacity={0.8}
    >
      {isLoading ? (
        <ActivityIndicator size="small" color="#ffffff" />
      ) : (
        <>
          <MaterialIcons name="chat" size={20} color="#ffffff" />
          <Text style={styles.buttonText}>Chat</Text>
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#036969',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    elevation: 3,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    gap: 8,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default StartChatButton; 