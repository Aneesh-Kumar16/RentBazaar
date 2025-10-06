import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  SafeAreaView,
  Dimensions,
  Image,
  TextInput,
  Platform,
  RefreshControl,
  ActivityIndicator,
  AppState,
} from 'react-native';
import { useRouter, useNavigation, useFocusEffect } from 'expo-router';
import { MaterialIcons, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import chatApiService from '../../services/chatApiService';
import socketService from '../../services/socketService';
import { useMyContext } from '../context/MyContext';

const { width } = Dimensions.get('window');

const ChatDashboard = () => {
  const router = useRouter();
  const navigation = useNavigation();
  const { currentRole } = useMyContext();
  const [conversations, setConversations] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [totalUnreadCount, setTotalUnreadCount] = useState(0);
  const [hasNewNotifications, setHasNewNotifications] = useState(false);
  const appState = useRef(AppState.currentState);
  const conversationsRef = useRef(conversations);

  // Helper function to construct proper image URL
  const getImageUrl = (imagePath) => {
    if (!imagePath) return null;
    if (imagePath.startsWith('http')) return imagePath;
    return `http://172.16.182.244:3000/uploads/${imagePath}`;
  };

  // Update ref when conversations change
  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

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
    initializeChat();
    setupSocketListeners();
    setupAppStateListener();

    return () => {
      cleanupSocketListeners();
    };
  }, []);

  // Update total unread count when conversations change
  useEffect(() => {
    const total = conversations.reduce((sum, conv) => sum + (conv.unreadCount || 0), 0);
    setTotalUnreadCount(total);
    setHasNewNotifications(total > 0);
  }, [conversations]);



  const setupAppStateListener = () => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        // App has come to foreground, refresh conversations
        loadConversations();
      }
      appState.current = nextAppState;
    });

    return () => subscription?.remove();
  };

  const setupSocketListeners = () => {
    // Listen for new messages
    socketService.addListener('newMessage', handleNewMessage);
    
    // Listen for message read status updates
    socketService.addListener('messageRead', handleMessageRead);
    
    // Listen for user online/offline status
    socketService.addListener('userStatusChange', handleUserStatusChange);
    
    // Listen for typing indicators
    socketService.addListener('typing', handleTypingIndicator);
  };

  const cleanupSocketListeners = () => {
    socketService.removeListener('newMessage', handleNewMessage);
    socketService.removeListener('messageRead', handleMessageRead);
    socketService.removeListener('userStatusChange', handleUserStatusChange);
    socketService.removeListener('typing', handleTypingIndicator);
  };

  const handleNewMessage = (data) => {
    console.log('New message received:', data);
    
    setConversations(prevConversations => {
      const updatedConversations = prevConversations.map(conv => {
        if (conv._id === data.conversationId) {
          // Update last message and increment unread count if not from current user
          const currentUserId = AsyncStorage.getItem('userId');
          const isOwnMessage = data.senderId === currentUserId;
          
          return {
            ...conv,
            lastMessage: {
              content: data.content,
              createdAt: data.createdAt,
              sender: data.sender
            },
            unreadCount: isOwnMessage ? conv.unreadCount : (conv.unreadCount || 0) + 1,
            updatedAt: new Date().toISOString()
          };
        }
        return conv;
      });

      // Sort conversations by last message time
      return updatedConversations.sort((a, b) => 
        new Date(b.updatedAt || b.lastMessage?.createdAt) - new Date(a.updatedAt || a.lastMessage?.createdAt)
      );
    });

    // Show notification indicator
    setHasNewNotifications(true);
  };

  const handleMessageRead = (data) => {
    console.log('Message read status updated:', data);
    
    setConversations(prevConversations => {
      return prevConversations.map(conv => {
        if (conv._id === data.conversationId) {
          return {
            ...conv,
            unreadCount: 0
          };
        }
        return conv;
      });
    });
  };

  const handleUserStatusChange = (data) => {
    console.log('User status changed:', data);
    
    setConversations(prevConversations => {
      return prevConversations.map(conv => {
        if (conv.otherUser?._id === data.userId) {
          return {
            ...conv,
            otherUser: {
              ...conv.otherUser,
              isOnline: data.isOnline
            }
          };
        }
        return conv;
      });
    });
  };

  const handleTypingIndicator = (data) => {
    console.log('Typing indicator:', data);
    // You can add typing indicator state here if needed
  };

  const loadUserData = async () => {
    try {
      const userId = await AsyncStorage.getItem('userId');
      const userName = await AsyncStorage.getItem('userName');
      setCurrentUser({ id: userId, name: userName });
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const initializeChat = async () => {
    try {
      await loadUserData();
      await checkConnection();
      await loadConversations();
    } catch (error) {
      console.error('Error initializing chat:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const checkConnection = async () => {
    try {
      await socketService.connect();
      setIsConnected(socketService.isSocketConnected());
    } catch (error) {
      console.error('Connection check error:', error);
      setIsConnected(false);
    }
  };

  const loadConversations = async () => {
    try {
      console.log('=== RENTER CHAT: Loading conversations ===');
      console.log('Current role:', currentRole);
      
      const conversationsData = await chatApiService.getConversations(currentRole);
      console.log('Loaded conversations:', conversationsData);
      
      // Remove duplicates based on _id
      const uniqueConversations = conversationsData.filter((conversation, index, self) => 
        index === self.findIndex(c => c._id === conversation._id)
      );
      
      // Sort by last message time
      const sortedConversations = uniqueConversations.sort((a, b) => 
        new Date(b.updatedAt || b.lastMessage?.createdAt) - new Date(a.updatedAt || a.lastMessage?.createdAt)
      );
      
      setConversations(sortedConversations);
    } catch (error) {
      console.error('Error loading conversations:', error);
      // Fallback to mock data if API fails
      const mockConversations = [
        {
          _id: '1',
          otherUser: { _id: 'user001', username: 'Sarah Wilson', personalPicture: null },
          product: { _id: 'item001', name: 'MacBook Pro 2022', category: 'laptop' },
          lastMessage: { content: 'Perfect! How do we proceed with the booking?', createdAt: new Date(Date.now() - 900000).toISOString() },
          unreadCount: 2,
          updatedAt: new Date().toISOString(),
        },
        {
          _id: '2',
          otherUser: { _id: 'user002', username: 'Mike Johnson', personalPicture: null },
          product: { _id: 'item002', name: 'Canon EOS R5', category: 'camera' },
          lastMessage: { content: 'Thanks for the quick response!', createdAt: new Date(Date.now() - 1800000).toISOString() },
          unreadCount: 0,
          updatedAt: new Date().toISOString(),
        },
        {
          _id: '3',
          otherUser: { _id: 'user003', username: 'Emma Davis', personalPicture: null },
          product: { _id: 'item003', name: 'DJI Mavic Pro', category: 'drone' },
          lastMessage: { content: 'Is the drone still available for next weekend?', createdAt: new Date(Date.now() - 3600000).toISOString() },
          unreadCount: 1,
          updatedAt: new Date().toISOString(),
        },
        {
          _id: '4',
          otherUser: { _id: 'user004', username: 'Alex Chen', personalPicture: null },
          product: { _id: 'item004', name: 'Gaming Setup', category: 'gaming' },
          lastMessage: { content: 'Great! I\'ll pick it up tomorrow morning.', createdAt: new Date(Date.now() - 7200000).toISOString() },
          unreadCount: 0,
          updatedAt: new Date().toISOString(),
        },
        {
          _id: '5',
          otherUser: { _id: 'user005', username: 'Lisa Rodriguez', personalPicture: null },
          product: { _id: 'item005', name: 'Mountain Bike', category: 'bike' },
          lastMessage: { content: 'The bike is in excellent condition. When do you need it?', createdAt: new Date(Date.now() - 10800000).toISOString() },
          unreadCount: 3,
          updatedAt: new Date().toISOString(),
        },
        {
          _id: '6',
          otherUser: { _id: 'user006', username: 'David Kim', personalPicture: null },
          product: { _id: 'item006', name: 'Professional Camera Kit', category: 'camera' },
          lastMessage: { content: 'Can I extend the rental for one more day?', createdAt: new Date(Date.now() - 14400000).toISOString() },
          unreadCount: 0,
          updatedAt: new Date().toISOString(),
        },
        {
          _id: '7',
          otherUser: { _id: 'user007', username: 'Rachel Green', personalPicture: null },
          product: { _id: 'item007', name: 'Sound System', category: 'audio' },
          lastMessage: { content: 'Sure, I can deliver it to your location.', createdAt: new Date(Date.now() - 18000000).toISOString() },
          unreadCount: 0,
          updatedAt: new Date().toISOString(),
        },
        {
          _id: '8',
          otherUser: { _id: 'user008', username: 'Tom Wilson', personalPicture: null },
          product: { _id: 'item008', name: 'Power Tools Set', category: 'tools' },
          lastMessage: { content: 'Is there any discount for longer rentals?', createdAt: new Date(Date.now() - 21600000).toISOString() },
          unreadCount: 1,
          updatedAt: new Date().toISOString(),
        },
      ];
      setConversations(mockConversations);
    }
  };

  const fetchLastMessage = async (conversationId) => {
    try {
      const messages = await chatApiService.getMessages(conversationId);
      if (messages && messages.length > 0) {
        const lastMessage = messages[messages.length - 1];
        return {
          content: lastMessage.content,
          createdAt: lastMessage.createdAt,
          sender: lastMessage.sender
        };
      }
      return null;
    } catch (error) {
      console.error('Error fetching last message:', error);
      return null;
    }
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await loadConversations();
    setIsRefreshing(false);
  };



  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    
    const now = new Date();
    const messageTime = new Date(timestamp);
    const diffInMinutes = Math.floor((now - messageTime) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Now';
    if (diffInMinutes < 60) return `${diffInMinutes}m`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h`;
    return `${Math.floor(diffInMinutes / 1440)}d`;
  };



  const getTotalUnreadCount = () => {
    return conversations.reduce((total, conv) => total + (conv.unreadCount || 0), 0);
  };

  const openChat = (conversation) => {
    console.log('Opening chat with conversation:', conversation);
    
    // Mark conversation as read when opening
    if (conversation.unreadCount > 0) {
      markConversationAsRead(conversation._id);
    }
    
    router.push({
      pathname: '/ChatConversationScreen',
      params: {
        conversationId: conversation._id,
        productId: conversation.currentProductContext?._id || conversation.product?._id,
        otherUserId: conversation.otherUser?._id,
      }
    });
  };

  const markConversationAsRead = async (conversationId) => {
    try {
      await chatApiService.markAsRead(conversationId);
      
      // Update local state
      setConversations(prevConversations => {
        return prevConversations.map(conv => {
          if (conv._id === conversationId) {
            return {
              ...conv,
              unreadCount: 0
            };
          }
          return conv;
        });
      });
    } catch (error) {
      console.error('Error marking conversation as read:', error);
    }
  };

  const renderConversation = ({ item }) => {
    const hasUnread = item.unreadCount > 0;
    
    return (
      <TouchableOpacity
        style={[styles.conversationItem, hasUnread && styles.unreadConversation]}
        onPress={() => openChat(item)}
        activeOpacity={0.7}
      >
        <View style={styles.avatarContainer}>
          {item.otherUser?.personalPicture ? (
            <Image source={{ uri: getImageUrl(item.otherUser.personalPicture) }} style={styles.avatar} />
          ) : (
            <View style={styles.defaultAvatar}>
              <MaterialIcons name="person" size={24} color="#036969" />
            </View>
          )}

          {hasUnread && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadBadgeText}>
                {item.unreadCount > 99 ? '99+' : item.unreadCount}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.conversationInfo}>
          <View style={styles.conversationHeader}>
            <Text style={[styles.userName, hasUnread && styles.unreadUserName]}>
              {item.otherUser?.username || 'Unknown User'}
            </Text>
            <Text style={styles.timeText}>
              {formatTime(item.lastMessage?.createdAt || item.updatedAt)}
            </Text>
          </View>
          
          {/* Removed product info display as requested */}
          
          <Text style={[styles.lastMessage, hasUnread && styles.unreadLastMessage]} numberOfLines={1}>
            {item.lastMessage?.content || (item.unreadCount > 0 ? 'New messages' : 'Start conversation')}
          </Text>
        </View>

        {hasUnread && (
          <View style={styles.unreadCountContainer}>
            <Text style={styles.unreadCount}>
              {item.unreadCount > 99 ? '99+' : item.unreadCount}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderHeader = () => (
    <View style={styles.header}>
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
            <Text style={styles.headerTitle}>Chat with Owners</Text>
            {hasNewNotifications && (
              <View style={styles.notificationIndicator}>
                <Text style={styles.notificationText}>{totalUnreadCount}</Text>
              </View>
            )}
          </View>
          
          <View style={styles.headerSpacer} />
        </View>
      </LinearGradient>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <MaterialIcons name="chat" size={80} color="#7fb3b3" />
      <Text style={styles.emptyStateTitle}>No Conversations Yet</Text>
      <Text style={styles.emptyStateSubtitle}>
        Start chatting with product owners to see your conversations here.
      </Text>
    </View>
  );

  if (isLoading) {
    return (
      <LinearGradient
        colors={['#e6f5f5', '#f0f9f9']}
        style={[styles.container, styles.center]}
      >
        <ActivityIndicator size="large" color="#036969" />
        <Text style={styles.loadingText}>Loading conversations...</Text>
      </LinearGradient>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#e6f5f5', '#f0f9f9']}
        style={styles.container}
      >
        {renderHeader()}
        
        <FlatList
          data={conversations}
          keyExtractor={(item, index) => `${item._id}-${index}`}
          renderItem={renderConversation}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              colors={['#036969']}
              tintColor="#036969"
            />
          }
          ListEmptyComponent={renderEmptyState}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContainer}
        />
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#e6f5f5',
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // Header Styles
  header: {
    backgroundColor: 'transparent',
    zIndex: 10,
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
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backButton: {
    padding: 8,
  },
  headerTitleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: 40, // Same width as back button to balance the layout
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginRight: 8,
  },
  notificationIndicator: {
    backgroundColor: '#ff4444',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },


  
  // Conversations Container
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20, // Add some padding at the bottom for the refresh control
    paddingTop: 10, // Add top padding to account for header
  },
  
  // Conversation Item Styles
  conversationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#036969',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  unreadConversation: {
    backgroundColor: '#f0f9f9',
    borderLeftWidth: 4,
    borderLeftColor: '#036969',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 16,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  defaultAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f0f9f9',
    justifyContent: 'center',
    alignItems: 'center',
  },

  unreadBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#ff4444',
    borderWidth: 2,
    borderColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  unreadBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  conversationInfo: {
    flex: 1,
  },
  conversationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0e3030',
  },
  unreadUserName: {
    fontWeight: 'bold',
  },
  timeText: {
    fontSize: 12,
    color: '#7fb3b3',
  },

  lastMessage: {
    fontSize: 14,
    color: '#7fb3b3',
  },
  unreadLastMessage: {
    color: '#0e3030',
    fontWeight: '500',
  },
  unreadCountContainer: {
    backgroundColor: '#ff4444',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  unreadCount: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  separator: {
    height: 8,
  },
  
  // Empty State
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    marginTop: 100,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#7fb3b3',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtitle: {
    fontSize: 16,
    color: '#7fb3b3',
    textAlign: 'center',
    lineHeight: 24,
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
  connectionIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
});

export default ChatDashboard;