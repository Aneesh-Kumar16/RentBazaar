import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true, trim: true },
  messageType: { type: String, enum: ['text', 'image', 'file'], default: 'text' },
  productContext: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  isFirstMessageInContext: { type: Boolean, default: false }, 
  hasProductBadge: { type: Boolean, default: false }, 
  productBadgeInfo: { 
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    productName: { type: String },
    productPrice: { type: Number }
  },
  isRead: { type: Boolean, default: false },
  readAt: { type: Date }
}, { timestamps: true });

const conversationSchema = new mongoose.Schema({
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  currentProductContext: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' }, 
  hasFirstMessageInContext: { type: Boolean, default: false }, 
  lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
  lastMessageTime: { type: Date, default: Date.now },
  unreadCount: { type: Map, of: Number, default: new Map() },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });


conversationSchema.index({ participants: 1, product: 1 });
conversationSchema.index({ lastMessageTime: -1 });

export const Message = mongoose.model('Message', messageSchema);
export const Conversation = mongoose.model('Conversation', conversationSchema); 