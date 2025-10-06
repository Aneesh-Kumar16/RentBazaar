import io from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.userId = null;
    this.listeners = new Map();
  }

  async connect() {
    try {
      // Don't connect if already connected
      if (this.isConnected && this.socket) {
        console.log('Already connected to Socket.IO server');
        return;
      }

      const token = await AsyncStorage.getItem('token');
      const userId = await AsyncStorage.getItem('userId');
      
      if (!token || !userId) {
        console.log('No token or userId found');
        return;
      }

      this.userId = userId;
      
      // Try to connect with a timeout
      const connectionPromise = new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Connection timeout'));
        }, 10000);

        const serverUrl = __DEV__ ? 'http://172.16.182.244:3000' : 'https://your-production-server.com';
        this.socket = io(serverUrl, {
          auth: {
            token: token
          },
          transports: ['polling', 'websocket'],
          timeout: 20000,
          reconnection: true,
          reconnectionAttempts: 5,
          reconnectionDelay: 1000,
          forceNew: true,
          upgrade: true
        });

        this.socket.on('connect', () => {
          clearTimeout(timeout);
          console.log('Connected to Socket.IO server');
          this.isConnected = true;
          
          // Authenticate the user
          this.socket.emit('authenticate', userId);
          resolve();
        });

        this.socket.on('connect_error', (error) => {
          clearTimeout(timeout);
          console.error('Socket connection error:', error);
          this.isConnected = false;
          reject(error);
        });

        this.socket.on('error', (error) => {
          clearTimeout(timeout);
          console.error('Socket error:', error);
          this.isConnected = false;
          reject(error);
        });

        this.socket.on('disconnect', () => {
          console.log('Disconnected from Socket.IO server');
          this.isConnected = false;
        });

        // Handle new messages
        this.socket.on('new-message', (data) => {
          this.notifyListeners('new-message', data);
        });

        // Handle typing indicators
        this.socket.on('user-typing', (data) => {
          this.notifyListeners('user-typing', data);
        });

        this.socket.on('user-stop-typing', (data) => {
          this.notifyListeners('user-stop-typing', data);
        });

      });

      await connectionPromise;
    } catch (error) {
      console.error('Error connecting to Socket.IO:', error);
      throw error;
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      // Clear all listeners
      this.listeners.clear();
      console.log('Disconnected and cleared all listeners');
    }
  }

  joinConversation(conversationId) {
    if (this.socket && this.isConnected) {
      this.socket.emit('join-conversation', conversationId);
    }
  }

  leaveConversation(conversationId) {
    if (this.socket && this.isConnected) {
      this.socket.emit('leave-conversation', conversationId);
    }
  }

  sendMessage(conversationId, message) {
    if (this.socket && this.isConnected) {
      this.socket.emit('send-message', {
        conversationId,
        message
      });
    }
  }

  startTyping(conversationId) {
    if (this.socket && this.isConnected) {
      this.socket.emit('typing', { conversationId });
    }
  }

  stopTyping(conversationId) {
    if (this.socket && this.isConnected) {
      this.socket.emit('stop-typing', { conversationId });
    }
  }

  // Event listener management
  addListener(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    
    // Check if callback already exists to prevent duplicates
    const callbacks = this.listeners.get(event);
    if (!callbacks.includes(callback)) {
      callbacks.push(callback);
      console.log(`Added listener for ${event}, total listeners: ${callbacks.length}`);
    } else {
      console.log(`Listener for ${event} already exists, skipping`);
    }
  }

  removeListener(event, callback) {
    if (this.listeners.has(event)) {
      const callbacks = this.listeners.get(event);
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
        console.log(`Removed listener for ${event}, remaining listeners: ${callbacks.length}`);
      }
    }
  }

  notifyListeners(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach(callback => {
        callback(data);
      });
    }
  }

  // Check connection status
  isSocketConnected() {
    return this.isConnected && this.socket && this.socket.connected;
  }
}

// Create a singleton instance
const socketService = new SocketService();

export default socketService; 