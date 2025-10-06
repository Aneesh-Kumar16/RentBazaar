import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = __DEV__ ? 'http://172.16.182.244:3000/api' : 'https://your-production-server.com/api';

class ChatApiService {
  constructor() {
    this.baseURL = API_BASE_URL;
  }

  async getAuthHeaders() {
    const token = await AsyncStorage.getItem('token');
    const headers = {
      'Content-Type': 'application/json',
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    return headers;
  }

  async makeRequest(endpoint, options = {}) {
    try {
      const headers = await this.getAuthHeaders();
      const response = await fetch(`${this.baseURL}${endpoint}`, {
        ...options,
        headers: {
          ...headers,
          ...options.headers
        },
        timeout: 10000
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Request failed' }));
        throw new Error(errorData.message || 'Request failed');
      }

      return await response.json();
    } catch (error) {
      console.error('API request error:', error);
      if (error.name === 'TypeError' && error.message.includes('Network request failed')) {
        throw new Error('Unable to connect to server. Please check your internet connection.');
      }
      throw error;
    }
  }

  // Get all conversations for the current user with role filtering
  async getConversations(role = null) {
    const endpoint = role ? `/chat/conversations?role=${role}` : '/chat/conversations';
    return this.makeRequest(endpoint);
  }

  // Get a specific conversation by ID
  async getConversationById(conversationId) {
    return this.makeRequest(`/chat/conversations/${conversationId}`);
  }

  // Get messages for a specific conversation
  async getMessages(conversationId) {
    return this.makeRequest(`/chat/conversations/${conversationId}/messages`);
  }

  // Create a new conversation
  async createConversation(productId, otherUserId) {
    return this.makeRequest('/chat/conversations', {
      method: 'POST',
      body: JSON.stringify({
        productId,
        otherUserId
      })
    });
  }

  // Send a message
  async sendMessage(conversationId, content, messageType = 'text', productBadgeInfo = null) {
    const requestBody = {
      conversationId,
      content,
      messageType
    };

    // Add product badge information if provided
    if (productBadgeInfo) {
      requestBody.hasProductBadge = true;
      requestBody.productBadgeInfo = productBadgeInfo;
    }

    return this.makeRequest('/chat/messages', {
      method: 'POST',
      body: JSON.stringify(requestBody)
    });
  }

  // Mark conversation as read
  async markAsRead(conversationId) {
    return this.makeRequest(`/chat/conversations/${conversationId}/read`, {
      method: 'PUT'
    });
  }

  // Get unread count
  async getUnreadCount() {
    return this.makeRequest('/chat/unread-count');
  }
}

// Create a singleton instance
const chatApiService = new ChatApiService();

export default chatApiService; 