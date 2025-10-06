import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, SafeAreaView, KeyboardAvoidingView, Platform, Image, Alert, ActivityIndicator, RefreshControl } from 'react-native';
import { useLocalSearchParams, useRouter, useNavigation, useFocusEffect } from 'expo-router';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import socketService from '../services/socketService';
import chatApiService from '../services/chatApiService';

const ChatConversationScreen = () => {
  const params = useLocalSearchParams();
  const router = useRouter();
  const navigation = useNavigation();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [otherUser, setOtherUser] = useState(null);
  const [conversation, setConversation] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState(new Set());
  const [shouldShowProductBadge, setShouldShowProductBadge] = useState(false);
  const [productBadgeInfo, setProductBadgeInfo] = useState(null);
  const flatListRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const conversationRef = useRef(null);
  const currentUserRef = useRef(null);

  const getImageUrl = (imagePath) => {
    if (!imagePath) return null;
    if (imagePath.startsWith('http')) return imagePath;
    return `http://172.16.182.244:3000/uploads/${imagePath}`;
  };

  useEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (messages.length > 0 && !isLoading) {
      setTimeout(() => scrollToBottom(), 200);
    }
  }, [messages.length, isLoading]);

  useEffect(() => {
    initializeChat();
    return () => {
      if (conversation?._id) {
        socketService.leaveConversation(conversation._id);
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    conversationRef.current = conversation;
  }, [conversation]);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

 
  useFocusEffect(
    useCallback(() => {
      const checkAuthAndRefresh = async () => {
        const token = await AsyncStorage.getItem('token');
        if (token && conversation?._id) {
         
          loadMessages();
        } else {
          console.log('No token or conversation found on focus, skipping message refresh');
        }
      };
      
      checkAuthAndRefresh();
    }, [conversation])
  );

  useEffect(() => {
    const handleNewMessage = (data) => {
      console.log('Received new message:', data);
     
      const currentConversation = conversationRef.current;
      const currentUserId = currentUserRef.current?.id;
      
      if (data.conversationId === currentConversation?._id) {
        setMessages(prev => {
          // Check if message already exists to prevent duplicates
          const messageExists = prev.some(msg => msg._id === data.message._id);
          if (messageExists) {
            console.log('Message already exists, skipping:', data.message._id);
            return prev;
          }
          
          if (data.message.sender._id === currentUserId) {
            console.log('Skipping own message from Socket.IO:', data.message._id);
            return prev;
          }
          
          console.log('Adding new message from other user:', data.message._id);
          return [...prev, data.message];
        });
        
        setTimeout(() => scrollToBottom(), 100);
      }
    };

    const handleUserTyping = (data) => {
      const currentConversation = conversationRef.current;
      const currentUserId = currentUserRef.current?.id;
      
      if (data.conversationId === currentConversation?._id && data.userId !== currentUserId) {
        setTypingUsers(prev => new Set(prev).add(data.userId));
      }
    };

    const handleUserStopTyping = (data) => {
      const currentConversation = conversationRef.current;
      const currentUserId = currentUserRef.current?.id;
      
      if (data.conversationId === currentConversation?._id && data.userId !== currentUserId) {
        setTypingUsers(prev => {
          const newSet = new Set(prev);
          newSet.delete(data.userId);
          return newSet;
        });
      }
    };

    
    socketService.removeListener('new-message', handleNewMessage);
    socketService.removeListener('user-typing', handleUserTyping);
    socketService.removeListener('user-stop-typing', handleUserStopTyping);

   
    socketService.addListener('new-message', handleNewMessage);
    socketService.addListener('user-typing', handleUserTyping);
    socketService.addListener('user-stop-typing', handleUserStopTyping);

    return () => {
      socketService.removeListener('new-message', handleNewMessage);
      socketService.removeListener('user-typing', handleUserTyping);
      socketService.removeListener('user-stop-typing', handleUserStopTyping);
    };
  }, []); 

  const initializeChat = async () => {
    try {
      const userId = await AsyncStorage.getItem('userId');
      const token = await AsyncStorage.getItem('token');
      
      const userResponse = await fetch(`http://172.16.182.244:3000/api/users/profile/${userId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Cache-Control': 'no-cache',
        },
      });
      
      if (userResponse.ok) {
        const userData = await userResponse.json();
        setCurrentUser({
          id: userId,
          username: userData.username,
          personalPicture: userData.personalPicture
        });
      } else {
       
        setCurrentUser({ id: userId });
      }

     
      await socketService.connect();

     
      if (params.showProductBadge === 'true' && params.productName && params.productPrice) {
        setShouldShowProductBadge(true);
        setProductBadgeInfo({
          productId: params.productId,
          productName: params.productName,
          productPrice: parseFloat(params.productPrice)
        });
      }

      if (params.conversationId) {
        // Existing conversation
        await loadExistingConversation(params.conversationId);
      } else if (params.productId && params.otherUserId) {
        // New conversation
        await createNewConversation(params.productId, params.otherUserId);
      }
    } catch (error) {
      console.error('Error initializing chat:', error);
      Alert.alert(
        'Connection Error', 
        'Unable to connect to chat server. Please check your internet connection and try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      if (conversation?._id) {
        const messagesData = await chatApiService.getMessages(conversation._id);
        if (messagesData.success) {
          setMessages(messagesData.messages || []);
          // Scroll to bottom after refreshing messages
          setTimeout(() => scrollToBottom(), 200);
        }
      }
    } catch (error) {
      console.error('Error refreshing messages:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const loadExistingConversation = async (conversationId) => {
    try {
      console.log('Loading existing conversation:', conversationId);
      
     
      const currentRole = await AsyncStorage.getItem('role');
      console.log('Current user role:', currentRole);
      
      const [conversationsData, messagesData] = await Promise.all([
        chatApiService.getConversations(currentRole),
        chatApiService.getMessages(conversationId)
      ]);
      
      console.log('All conversations:', conversationsData);
      console.log('Messages for conversation:', messagesData);
      
      const conversationData = conversationsData.find(c => c._id === conversationId);
      console.log('Found conversation data:', conversationData);

      if (!conversationData) {
        console.error('Conversation not found for ID:', conversationId);
        console.log('Available conversation IDs:', conversationsData.map(c => c._id));
        
       
        console.log('Trying fallback without role filtering...');
        const fallbackConversations = await chatApiService.getConversations();
        const fallbackConversation = fallbackConversations.find(c => c._id === conversationId);
        
        if (fallbackConversation) {
          console.log('Found conversation in fallback:', fallbackConversation);
          setConversation(fallbackConversation);
          setOtherUser(fallbackConversation.otherUser);
          
          
          const uniqueMessages = messagesData.filter((message, index, self) => 
            index === self.findIndex(m => m._id === message._id)
          );
          
          console.log('Unique messages:', uniqueMessages);
          setMessages(uniqueMessages);
          
          // Join Socket.IO room
          socketService.joinConversation(conversationId);
          await chatApiService.markAsRead(conversationId);
          setTimeout(() => scrollToBottom(), 200);
          return;
        }
        
        
        console.log('Trying direct conversation lookup...');
        try {
          const directConversation = await chatApiService.getConversationById(conversationId);
          console.log('Found conversation via direct lookup:', directConversation);
          
          setConversation(directConversation);
          setOtherUser(directConversation.otherUser);
          
          
          const uniqueMessages = messagesData.filter((message, index, self) => 
            index === self.findIndex(m => m._id === message._id)
          );
          
          console.log('Unique messages:', uniqueMessages);
          setMessages(uniqueMessages);
          
          // Join Socket.IO room
          socketService.joinConversation(conversationId);
          
          // Mark as read
          await chatApiService.markAsRead(conversationId);
          
          
          setTimeout(() => scrollToBottom(), 200);
          return;
        } catch (directError) {
          console.error('Direct conversation lookup failed:', directError);
        }
        
        Alert.alert('Error', 'Conversation not found');
        router.back();
        return;
      }

      setConversation(conversationData);
      setOtherUser(conversationData.otherUser);
      
      console.log('Set conversation:', conversationData);
      console.log('Set other user:', conversationData.otherUser);
      
      
      const uniqueMessages = messagesData.filter((message, index, self) => 
        index === self.findIndex(m => m._id === message._id)
      );
      
      console.log('Unique messages:', uniqueMessages);
      setMessages(uniqueMessages);
      
      // Join Socket.IO room
      socketService.joinConversation(conversationId);
      await chatApiService.markAsRead(conversationId);
      setTimeout(() => scrollToBottom(), 200);
      
    } catch (error) {
      console.error('Error loading conversation:', error);
      Alert.alert('Error', 'Failed to load conversation');
    } finally {
      setIsLoading(false);
    }
  };

  const createNewConversation = async (productId, otherUserId) => {
    try {
      const conversationData = await chatApiService.createConversation(productId, otherUserId);
      setConversation(conversationData);
      setOtherUser(conversationData.participants.find(p => p._id !== currentUser.id));
      setMessages([]);
      
      // Join Socket.IO room
      socketService.joinConversation(conversationData._id);
      
    } catch (error) {
      console.error('Error creating conversation:', error);
      Alert.alert('Error', 'Failed to create conversation');
    } finally {
      setIsLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !conversation?._id || isSending) return;

    setIsSending(true);
    const messageContent = newMessage.trim();
    setNewMessage(''); // Clear input immediately for better UX
    
    try {
      console.log('Sending message:', messageContent);
      
      // Check if this should be the first message with product badge
      const isFirstMessage = messages.length === 0;
      const shouldIncludeBadge = shouldShowProductBadge && isFirstMessage && productBadgeInfo;
      
      const messageData = await chatApiService.sendMessage(
        conversation._id,
        messageContent,
        'text',
        shouldIncludeBadge ? productBadgeInfo : null
      );
      
      console.log('Message sent successfully:', messageData._id);
      
     
      if (shouldIncludeBadge) {
        setShouldShowProductBadge(false);
        setProductBadgeInfo(null);
      }
      
      
      
      setMessages(prev => {
        
        const messageExists = prev.some(msg => msg._id === messageData._id);
        if (messageExists) {
          console.log('Message already exists in state, skipping:', messageData._id);
          return prev;
        }
        console.log('Adding sent message to state:', messageData._id);
        return [...prev, messageData];
      });
      
      scrollToBottom();
      
      
      socketService.sendMessage(conversation._id, messageData);
      
    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message');
      
      setNewMessage(messageContent);
    } finally {
      setIsSending(false);
    }
  };

  const handleTyping = (text) => {
    setNewMessage(text);
    
    
    if (conversation?._id) {
      socketService.startTyping(conversation._id);
      
      
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      
      typingTimeoutRef.current = setTimeout(() => {
        socketService.stopTyping(conversation._id);
      }, 1000);
    }
  };

  const scrollToBottom = () => {
    if (flatListRef.current && messages.length > 0) {
      setTimeout(() => {
        try {
          flatListRef.current.scrollToEnd({ animated: true });
        } catch (error) {
          console.log('Scroll to bottom error:', error);
          
          try {
            flatListRef.current.scrollToIndex({ 
              index: messages.length - 1, 
              animated: true,
              viewPosition: 1
            });
          } catch (scrollError) {
            console.log('Scroll to index error:', scrollError);
          }
        }
      }, 100);
    }
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const shouldShowDateSeparator = (currentMessage, previousMessage) => {
    if (!previousMessage) return true;
    
    const currentDate = new Date(currentMessage.createdAt);
    const previousDate = new Date(previousMessage.createdAt);
    
    
    return currentDate.toDateString() !== previousDate.toDateString();
  };

  const formatDateSeparator = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const messageDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    
    if (messageDate.getTime() === today.getTime()) {
      return 'Today';
    }
    
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (messageDate.getTime() === yesterday.getTime()) {
      return 'Yesterday';
    }
    
    return date.toLocaleDateString([], { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const renderMessage = ({ item, index }) => {
    const isOwnMessage = item.sender._id === currentUser?.id;
    const senderImage = isOwnMessage ? currentUser?.personalPicture : otherUser?.personalPicture;
    const hasProductContext = item.productContext && item.isFirstMessageInContext; 
    const hasProductBadge = item.hasProductBadge && item.productBadgeInfo; 
    const showDateSeparator = shouldShowDateSeparator(item, messages[index - 1]);
    
    return (
      <View>
        {showDateSeparator && (
          <View style={styles.dateSeparator}>
            <Text style={styles.dateSeparatorText}>
              {formatDateSeparator(item.createdAt)}
            </Text>
          </View>
        )}
        <View style={[
          styles.messageContainer,
          isOwnMessage ? styles.ownMessage : styles.otherMessage
        ]}>
        {!isOwnMessage && (
          <View style={styles.avatarContainer}>
            {senderImage ? (
              <Image source={{ uri: getImageUrl(senderImage) }} style={styles.messageAvatar} />
            ) : (
              <View style={styles.defaultMessageAvatar}>
                <MaterialIcons name="person" size={16} color="#036969" />
              </View>
            )}
          </View>
        )}
        <View style={[
          styles.messageBubble,
          isOwnMessage ? styles.ownBubble : styles.otherBubble
        ]}>
          {hasProductBadge && (
            <View style={[
              styles.productBadgeContainer,
              isOwnMessage ? styles.ownProductBadge : styles.otherProductBadge
            ]}>
              <MaterialIcons name="shopping-bag" size={14} color={isOwnMessage ? "#ffffff" : "#036969"} />
              <Text style={[
                styles.productBadgeText,
                isOwnMessage ? styles.ownProductBadgeText : styles.otherProductBadgeText
              ]}>
                {item.productBadgeInfo.productName} - ${item.productBadgeInfo.productPrice}
              </Text>
            </View>
          )}
          {hasProductContext && (
            <View style={styles.productContextContainer}>
              <MaterialIcons name="inventory" size={14} color="#036969" />
              <Text style={styles.productContextText}>
                Re: {item.productContext.name}
              </Text>
            </View>
          )}
          <Text style={[
            styles.messageText,
            isOwnMessage ? styles.ownMessageText : styles.otherMessageText
          ]}>
            {item.content}
          </Text>
          <Text style={[
            styles.messageTime,
            isOwnMessage ? styles.ownMessageTime : styles.otherMessageTime
          ]}>
            {formatTime(item.createdAt)}
          </Text>
        </View>
        {isOwnMessage && (
          <View style={styles.avatarContainer}>
            {senderImage ? (
              <Image source={{ uri: getImageUrl(senderImage) }} style={styles.messageAvatar} />
            ) : (
              <View style={styles.defaultMessageAvatar}>
                <MaterialIcons name="person" size={16} color="#036969" />
              </View>
            )}
          </View>
        )}
        </View>
      </View>
    );
  };

  const renderTypingIndicator = () => {
    if (typingUsers.size === 0) return null;
    
    return (
      <View style={styles.typingContainer}>
        <View style={styles.typingBubble}>
          <Text style={styles.typingText}>
            {Array.from(typingUsers).join(', ')} is typing...
          </Text>
        </View>
      </View>
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={['#036969', '#0b7f7f']}
          style={styles.headerGradient}
        >
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <MaterialIcons name="arrow-back" size={24} color="#ffffff" />
            </TouchableOpacity>
            <View style={styles.headerInfo}>
              <Text style={styles.headerTitle}>Loading...</Text>
            </View>
          </View>
        </LinearGradient>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#036969" />
          <Text style={styles.loadingText}>Loading conversation...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#036969', '#0b7f7f']}
        style={styles.headerGradient}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <MaterialIcons name="arrow-back" size={24} color="#ffffff" />
          </TouchableOpacity>
          <View style={styles.headerInfo}>
            <View style={styles.userInfo}>
              {otherUser?.personalPicture ? (
                <Image source={{ uri: getImageUrl(otherUser.personalPicture) }} style={styles.avatar} />
              ) : (
                <View style={styles.defaultAvatar}>
                  <MaterialIcons name="person" size={20} color="#036969" />
                </View>
              )}
              <View style={styles.userDetails}>
                <Text style={styles.userName}>{otherUser?.username || 'Unknown User'}</Text>
              </View>
            </View>
          </View>
          <TouchableOpacity style={styles.moreButton}>
            <MaterialIcons name="more-vert" size={24} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <KeyboardAvoidingView 
        style={styles.chatContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item, index) => {
              const id = item._id || item.id;
              const key = id ? `${id}-${index}` : `message-${index}-${Date.now()}`;
              console.log('Message key:', key, 'for item:', item);
              return key;
            }}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={renderTypingIndicator}
          onContentSizeChange={() => {
            
            setTimeout(() => scrollToBottom(), 100);
          }}
          onLayout={() => {
            
            setTimeout(() => scrollToBottom(), 100);
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#036969']}
            />
          }
        />

        <View style={styles.inputContainer}>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.textInput}
              placeholder="Type a message..."
              placeholderTextColor="#7fb3b3"
              value={newMessage}
              onChangeText={handleTyping}
              multiline
              maxLength={1000}
            />
            <TouchableOpacity
              style={[
                styles.sendButton,
                (!newMessage.trim() || isSending) && styles.sendButtonDisabled
              ]}
              onPress={sendMessage}
              disabled={!newMessage.trim() || isSending}
            >
              {isSending ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <MaterialIcons name="send" size={20} color="#ffffff" />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#e6f5f5',
  },
  headerGradient: {
    paddingTop: Platform.OS === 'ios' ? 0 : 25,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 8,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  headerInfo: {
    flex: 1,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  defaultAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f9f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  moreButton: {
    padding: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#7fb3b3',
  },
  chatContainer: {
    flex: 1,
  },
  messagesList: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  dateSeparator: {
    alignItems: 'center',
    marginVertical: 16,
  },
  dateSeparatorText: {
    backgroundColor: '#cce6e6',
    color: '#036969',
    fontSize: 12,
    fontWeight: '500',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    overflow: 'hidden',
  },
  messageContainer: {
    marginVertical: 4,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  ownMessage: {
    justifyContent: 'flex-end',
  },
  otherMessage: {
    justifyContent: 'flex-start',
  },
  messageBubble: {
    maxWidth: '75%',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  ownBubble: {
    backgroundColor: '#036969',
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    backgroundColor: '#ffffff',
    borderBottomLeftRadius: 4,
    elevation: 2,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  ownMessageText: {
    color: '#ffffff',
  },
  otherMessageText: {
    color: '#0e3030',
  },
  messageTime: {
    fontSize: 12,
    marginTop: 4,
  },
  ownMessageTime: {
    color: '#cce6e6',
    textAlign: 'right',
  },
  otherMessageTime: {
    color: '#7fb3b3',
  },
  typingContainer: {
    marginVertical: 4,
    alignItems: 'flex-start',
  },
  typingBubble: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderBottomLeftRadius: 4,
    elevation: 2,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  typingText: {
    fontSize: 14,
    color: '#7fb3b3',
    fontStyle: 'italic',
  },
  inputContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#cce6e6',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#f8fcfc',
    borderRadius: 25,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#0e3030',
    maxHeight: 100,
    paddingVertical: 8,
  },
  sendButton: {
    backgroundColor: '#036969',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  sendButtonDisabled: {
    backgroundColor: '#cce6e6',
  },
  avatarContainer: {
    width: 24, 
    height: 24,
    borderRadius: 12,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  messageAvatar: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  defaultMessageAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#f0f9f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  productContextContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f9f9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 6,
    gap: 4,
  },
  productContextText: {
    fontSize: 12,
    color: '#036969',
    fontWeight: '500',
  },
  productBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 6,
    alignSelf: 'flex-start',
  },
  ownProductBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  otherProductBadge: {
    backgroundColor: '#f0f9f9',
    borderWidth: 1,
    borderColor: '#036969',
  },
  productBadgeText: {
    fontSize: 11,
    marginLeft: 4,
    fontWeight: '600',
  },
  ownProductBadgeText: {
    color: '#ffffff',
  },
  otherProductBadgeText: {
    color: '#036969',
  },
});

export default ChatConversationScreen; 