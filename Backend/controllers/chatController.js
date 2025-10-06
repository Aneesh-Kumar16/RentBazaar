import { Conversation, Message } from '../models/chatModel.js';
import User from '../models/User.js';
import Product from '../models/productModel.js';

export const getConversations = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;
    const requestedRole = req.query.role; 
    
    const filterRole = requestedRole || userRole;
    
    console.log('=== CHAT CONTROLLER: Getting conversations ===');
    console.log('User ID:', userId);
    console.log('User Role:', userRole);
    console.log('Requested Role:', requestedRole);
    console.log('Filter Role:', filterRole);
    
    let conversations;
    
    if (filterRole === 'owner') {
      conversations = await Conversation.find({
        participants: userId,
        isActive: true
      })
      .populate('participants', 'username personalPicture')
      .populate('product', 'name images price ownerID')
      .populate('currentProductContext', 'name images price ownerID')
      .populate('lastMessage', 'content createdAt sender')
      .sort({ lastMessageTime: -1 });
      
      conversations = conversations.filter(conv => {
        const productOwnerID = conv.product?.ownerID;
        const contextOwnerID = conv.currentProductContext?.ownerID;
        
        if (!productOwnerID && !contextOwnerID) {
          console.log('Conversation missing product or ownerID:', conv._id);
          return false;
        }
        
        const isOwner = (productOwnerID && productOwnerID.toString() === userId) || 
                       (contextOwnerID && contextOwnerID.toString() === userId);
        console.log(`Conversation ${conv._id}: user ${userId} is owner: ${isOwner} (product: ${!!productOwnerID}, context: ${!!contextOwnerID})`);
        return isOwner;
      });
      
    } else if (filterRole === 'renter') {
      conversations = await Conversation.find({
        participants: userId,
        isActive: true
      })
      .populate('participants', 'username personalPicture')
      .populate('product', 'name images price ownerID')
      .populate('currentProductContext', 'name images price ownerID')
      .populate('lastMessage', 'content createdAt sender')
      .sort({ lastMessageTime: -1 });
      
      conversations = conversations.filter(conv => {
        const productOwnerID = conv.product?.ownerID;
        const contextOwnerID = conv.currentProductContext?.ownerID;
        
        if (!productOwnerID && !contextOwnerID) {
          console.log('Conversation missing product or ownerID:', conv._id);
          return false;
        }
        
        const isNotOwner = (productOwnerID && productOwnerID.toString() !== userId) || 
                          (contextOwnerID && contextOwnerID.toString() !== userId);
        console.log(`Conversation ${conv._id}: user ${userId} is not owner: ${isNotOwner} (product: ${!!productOwnerID}, context: ${!!contextOwnerID})`);
        return isNotOwner;
      });
      
    } else {
      conversations = await Conversation.find({
        participants: userId,
        isActive: true
      })
      .populate('participants', 'username personalPicture')
      .populate('product', 'name images price ownerID')
      .populate('currentProductContext', 'name images price ownerID')
      .populate('lastMessage', 'content createdAt sender')
      .sort({ lastMessageTime: -1 });
    }
    
    console.log('Filtered conversations count:', conversations.length);

    const conversationsWithDetails = await Promise.all(
      conversations.map(async (conv) => {
        const otherParticipant = conv.participants.find(p => p._id.toString() !== userId);
        const unreadCount = conv.unreadCount.get(userId) || 0;
        
        const displayProduct = conv.product || conv.currentProductContext;
        
        let lastMessage = conv.lastMessage;
        if (!lastMessage) {
          const latestMessage = await Message.findOne({ conversation: conv._id })
            .populate('sender', 'username')
            .sort({ createdAt: -1 })
            .limit(1);
          if (latestMessage) {
            lastMessage = {
              content: latestMessage.content,
              createdAt: latestMessage.createdAt,
              sender: latestMessage.sender
            };
          }
        }
        
        return {
          _id: conv._id,
          otherUser: otherParticipant,
          product: displayProduct,
          currentProductContext: conv.currentProductContext,
          lastMessage: lastMessage,
          lastMessageTime: conv.lastMessageTime,
          unreadCount,
          createdAt: conv.createdAt
        };
      })
    );

    res.json(conversationsWithDetails);
  } catch (error) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({ message: 'Error fetching conversations' });
  }
};


export const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.participants.includes(userId)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const messages = await Message.find({ conversation: conversationId })
      .populate('sender', 'username personalPicture')
      .populate('productContext', 'name images price')
      .sort({ createdAt: 1 });

    
    const messagesWithReceivers = await Promise.all(messages.map(async (message) => {
      if (conversation && conversation.participants) {
        
        const receiverId = conversation.participants.find(
          participantId => participantId.toString() !== message.sender._id.toString()
        );
        
        let receiver = null;
        if (receiverId) {
          receiver = await User.findById(receiverId).select('username personalPicture');
        }
        
        return {
          ...message.toObject(),
          receiver: receiver
        };
      }
      return message.toObject();
    }));

    
    await Message.updateMany(
      { 
        conversation: conversationId, 
        sender: { $ne: userId },
        isRead: false 
      },
      { 
        isRead: true, 
        readAt: new Date() 
      }
    );

    
    conversation.unreadCount.set(userId, 0);
    await conversation.save();

    res.json(messagesWithReceivers);
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ message: 'Error fetching messages' });
  }
};


export const createConversation = async (req, res) => {
  try {
    const { productId, otherUserId } = req.body;
    const userId = req.user.id;

    console.log('Creating conversation:', { productId, otherUserId, userId });

    
    const product = await Product.findById(productId).populate('ownerID', 'username personalPicture');
    if (!product) {
      console.log('Product not found:', productId);
      return res.status(404).json({ message: 'Product not found' });
    }

    
    const actualOtherUserId = otherUserId || product.ownerID._id;
    
    
    const otherUser = await User.findById(actualOtherUserId);
    if (!otherUser) {
      console.log('User not found:', actualOtherUserId);
      return res.status(404).json({ message: 'User not found' });
    }

    
    const existingConversationSameProduct = await Conversation.findOne({
      participants: { $all: [userId, actualOtherUserId] },
      product: productId,
      isActive: true
    });

    if (existingConversationSameProduct) {
      console.log('Existing conversation found for same product:', existingConversationSameProduct._id);
      
      
      const populatedConversation = await Conversation.findById(existingConversationSameProduct._id)
        .populate('participants', 'username personalPicture')
        .populate('product', 'name images price')
        .populate('lastMessage', 'content createdAt sender');
      
      
      const otherParticipant = populatedConversation.participants.find(p => p._id.toString() !== userId);
      const unreadCount = populatedConversation.unreadCount.get(userId) || 0;
      
      const formattedConversation = {
        _id: populatedConversation._id,
        otherUser: otherParticipant,
        product: populatedConversation.product,
        lastMessage: populatedConversation.lastMessage,
        lastMessageTime: populatedConversation.lastMessageTime,
        unreadCount,
        createdAt: populatedConversation.createdAt
      };
      
      return res.json(formattedConversation);
    }

    
    const existingConversationSameOwner = await Conversation.findOne({
      participants: { $all: [userId, actualOtherUserId] },
      isActive: true
    }).populate('product', 'ownerID');

    console.log('Checking for existing conversation with same owner. Found:', existingConversationSameOwner ? existingConversationSameOwner._id : 'None');

    if (existingConversationSameOwner) {
      console.log('Existing conversation found with same owner:', existingConversationSameOwner._id);
      
      
      existingConversationSameOwner.currentProductContext = productId;
      existingConversationSameOwner.hasFirstMessageInContext = false; 
      await existingConversationSameOwner.save();
      
      
      const populatedConversation = await Conversation.findById(existingConversationSameOwner._id)
        .populate('participants', 'username personalPicture')
        .populate('product', 'name images price')
        .populate('currentProductContext', 'name images price')
        .populate('lastMessage', 'content createdAt sender');
      
      
      const otherParticipant = populatedConversation.participants.find(p => p._id.toString() !== userId);
      const unreadCount = populatedConversation.unreadCount.get(userId) || 0;
      
      const formattedConversation = {
        _id: populatedConversation._id,
        otherUser: otherParticipant,
        product: populatedConversation.product,
        currentProductContext: populatedConversation.currentProductContext,
        lastMessage: populatedConversation.lastMessage,
        lastMessageTime: populatedConversation.lastMessageTime,
        unreadCount,
        createdAt: populatedConversation.createdAt
      };
      
      return res.json(formattedConversation);
    }

    console.log('Creating new conversation between:', userId, 'and', actualOtherUserId);

    const conversation = new Conversation({
      participants: [userId, actualOtherUserId],
      product: productId,
      currentProductContext: productId, 
      unreadCount: new Map([[actualOtherUserId, 0]])
    });

    await conversation.save();
    
    const populatedConversation = await Conversation.findById(conversation._id)
      .populate('participants', 'username personalPicture')
      .populate('product', 'name images price')
      .populate('currentProductContext', 'name images price')
      .populate('lastMessage', 'content createdAt sender');

    
    const otherParticipant = populatedConversation.participants.find(p => p._id.toString() !== userId);
    const unreadCount = populatedConversation.unreadCount.get(userId) || 0;
    
    const formattedConversation = {
      _id: populatedConversation._id,
      otherUser: otherParticipant,
      product: populatedConversation.product,
      currentProductContext: populatedConversation.currentProductContext,
      lastMessage: populatedConversation.lastMessage,
      lastMessageTime: populatedConversation.lastMessageTime,
      unreadCount,
      createdAt: populatedConversation.createdAt
    };

    console.log('Conversation created successfully:', formattedConversation._id);
    res.status(201).json(formattedConversation);
  } catch (error) {
    console.error('Error creating conversation:', error);
    res.status(500).json({ message: 'Error creating conversation' });
  }
};

// Send a message
export const sendMessage = async (req, res) => {
  try {
    const { conversationId, content, messageType = 'text', hasProductBadge, productBadgeInfo } = req.body;
    const userId = req.user.id;

    // Verify user is part of the conversation
    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.participants.includes(userId)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const productContext = conversation.currentProductContext || conversation.product;
    const isFirstMessageInContext = !conversation.hasFirstMessageInContext;
    
    console.log('Sending message with product context:', {
      messageContent: content,
      productContextId: productContext,
      conversationId: conversationId,
      isFirstMessageInContext: isFirstMessageInContext,
      hasProductBadge: hasProductBadge
    });

    const messageData = {
      conversation: conversationId,
      sender: userId,
      content,
      messageType,
      productContext: productContext, 
      isFirstMessageInContext: isFirstMessageInContext
    };

    
    if (hasProductBadge && productBadgeInfo) {
      messageData.hasProductBadge = true;
      messageData.productBadgeInfo = {
        productId: productBadgeInfo.productId,
        productName: productBadgeInfo.productName,
        productPrice: productBadgeInfo.productPrice
      };
    }

    const message = new Message(messageData);
    await message.save();

    // Update conversation
    conversation.lastMessage = message._id;
    conversation.lastMessageTime = new Date();
    
    
    if (isFirstMessageInContext) {
      conversation.hasFirstMessageInContext = true;
    }
    
    // Increment unread count 
    conversation.participants.forEach(participantId => {
      if (participantId.toString() !== userId) {
        const currentCount = conversation.unreadCount.get(participantId.toString()) || 0;
        conversation.unreadCount.set(participantId.toString(), currentCount + 1);
      }
    });

    await conversation.save();

    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'username personalPicture')
      .populate('productContext', 'name images price');

    res.status(201).json(populatedMessage);
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ message: 'Error sending message' });
  }
};


export const markAsRead = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !conversation.participants.includes(userId)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    
    await Message.updateMany(
      { 
        conversation: conversationId, 
        sender: { $ne: userId },
        isRead: false 
      },
      { 
        isRead: true, 
        readAt: new Date() 
      }
    );

    // Reset unread count
    conversation.unreadCount.set(userId, 0);
    await conversation.save();

    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    console.error('Error marking messages as read:', error);
    res.status(500).json({ message: 'Error marking messages as read' });
  }
};

export const getConversationById = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    console.log('Getting conversation by ID:', conversationId, 'for user:', userId);

    const conversation = await Conversation.findById(conversationId)
      .populate('participants', 'username personalPicture')
      .populate('product', 'name images price ownerID')
      .populate('currentProductContext', 'name images price ownerID')
      .populate('lastMessage', 'content createdAt sender');

    if (!conversation) {
      console.log('Conversation not found:', conversationId);
      return res.status(404).json({ message: 'Conversation not found' });
    }

    if (!conversation.participants.some(p => p._id.toString() === userId)) {
      console.log('User not authorized to access conversation:', conversationId);
      return res.status(403).json({ message: 'Access denied' });
    }

    
    const otherParticipant = conversation.participants.find(p => p._id.toString() !== userId);
    const unreadCount = conversation.unreadCount.get(userId) || 0;
    
    // Use currentProductContext as fallback if product is null
    const displayProduct = conversation.product || conversation.currentProductContext;
    
    const formattedConversation = {
      _id: conversation._id,
      otherUser: otherParticipant,
      product: displayProduct,
      currentProductContext: conversation.currentProductContext,
      lastMessage: conversation.lastMessage,
      lastMessageTime: conversation.lastMessageTime,
      unreadCount,
      createdAt: conversation.createdAt
    };

    console.log('Returning conversation:', formattedConversation._id);
    res.json(formattedConversation);
  } catch (error) {
    console.error('Error fetching conversation by ID:', error);
    res.status(500).json({ message: 'Error fetching conversation' });
  }
};

// Get unread count for a user
export const getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const conversations = await Conversation.find({
      participants: userId,
      isActive: true
    });

    const totalUnread = conversations.reduce((total, conv) => {
      return total + (conv.unreadCount.get(userId) || 0);
    }, 0);

    res.json({ unreadCount: totalUnread });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({ message: 'Error fetching unread count' });
  }
}; 