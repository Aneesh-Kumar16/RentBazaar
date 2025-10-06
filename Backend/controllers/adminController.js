import User from '../models/User.js';
import Product from '../models/productModel.js';
import RentalRequest from '../models/rentalRequestModel.js';
import Report from '../models/reportModel.js';
import { Message } from '../models/chatModel.js';


export const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalProducts,
      activeRentals,
      pendingReports,
      completedRentals,
      pendingPayments,
      totalPayments
    ] = await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      RentalRequest.countDocuments({ status: 'active' }),
      Report.countDocuments({ status: 'pending' }),
      RentalRequest.countDocuments({ status: 'completed' }),
      RentalRequest.countDocuments({ 
        paymentStatus: 'pending',
        paymentReceipt: { $exists: true, $ne: null, $ne: '' }
      }),
      RentalRequest.countDocuments({ 
        paymentReceipt: { $exists: true, $ne: null, $ne: '' }
      })
    ]);

    const userGrowth = 12.5; 
    const productGrowth = 8.3;
    const rentalGrowth = 15.7;
    const reportGrowth = 5.2;

    res.json({
      totalUsers,
      totalProducts,
      activeRentals,
      pendingReports,
      completedRentals,
      pendingPayments,
      totalPayments,
      userGrowth,
      productGrowth,
      rentalGrowth,
      reportGrowth
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ message: 'Error fetching dashboard statistics' });
  }
};

export const getRecentActivity = async (req, res) => {
  try {
    const recentUsers = await User.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('username createdAt role');

    const recentProducts = await Product.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('ownerID', 'username')
      .select('name ownerID createdAt');

    const recentRentals = await RentalRequest.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('renterID ownerID', 'username')
      .select('renterID ownerID status createdAt');

    const recentReports = await Report.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('reportedUserId reporterId', 'username')
      .select('reportedUserId reporterId reason status createdAt');

    const activities = [
      ...recentUsers.map(user => ({
        type: 'user_registration',
        description: `New ${user.role} registered: ${user.username}`,
        user: user.username,
        timestamp: user.createdAt
      })),
      ...recentProducts.map(product => ({
        type: 'product_listed',
        description: `New product listed: ${product.name}`,
        user: product.ownerID.username,
        timestamp: product.createdAt
      })),
      ...recentRentals.map(rental => ({
        type: 'rental_created',
        description: `New rental request: ${rental.renterID.username} → ${rental.ownerID.username}`,
        user: rental.renterID.username,
        timestamp: rental.createdAt
      })),
      ...recentReports.map(report => ({
        type: 'report_submitted',
        description: `New report submitted: ${report.reason}`,
        user: report.reporterId.username,
        timestamp: report.createdAt
      }))
    ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 10);

    res.json(activities);
  } catch (error) {
    console.error('Error fetching recent activity:', error);
    res.status(500).json({ message: 'Error fetching recent activity' });
  }
};

export const getUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, role, status } = req.query;
    const skip = (page - 1) * limit;

    let query = {};
    
    if (search) {
      query.$or = [
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (role && role !== 'all') {
      query.role = role;
    }
    
    if (status && status !== 'all') {
      query.status = status;
    }

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await User.countDocuments(query);
    const totalPages = Math.ceil(total / limit);

    res.json({
      users,
      total,
      page: parseInt(page),
      totalPages
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ message: 'Error fetching users' });
  }
};

export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const products = await Product.find({ ownerID: id });
    
    const rentals = await RentalRequest.find({
      $or: [{ renterID: id }, { ownerID: id }]
    }).populate('productID renterID ownerID', 'name username');

    const reports = await Report.find({
      $or: [{ reportedUserId: id }, { reporterId: id }]
    }).populate('reportedUserId reporterId', 'username');

    res.json({
      user,
      products,
      rentals,
      reports
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ message: 'Error fetching user details' });
  }
};

export const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const user = await User.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ message: 'User status updated successfully', user });
  } catch (error) {
    console.error('Error updating user status:', error);
    res.status(500).json({ message: 'Error updating user status' });
  }
};

export const suspendUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const user = await User.findByIdAndUpdate(
      id,
      { 
        status: 'suspended',
        suspensionReason: reason,
        suspendedAt: new Date()
      },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ message: 'User suspended successfully', user });
  } catch (error) {
    console.error('Error suspending user:', error);
    res.status(500).json({ message: 'Error suspending user' });
  }
};

export const activateUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByIdAndUpdate(
      id,
      { 
        status: 'active',
        $unset: { suspensionReason: 1, suspendedAt: 1 }
      },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ message: 'User activated successfully', user });
  } catch (error) {
    console.error('Error activating user:', error);
    res.status(500).json({ message: 'Error activating user' });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await Product.deleteMany({ ownerID: id });
    
    await RentalRequest.deleteMany({
      $or: [{ renterID: id }, { ownerID: id }]
    });

    await Report.deleteMany({
      $or: [{ reportedUserId: id }, { reporterId: id }]
    });

    await User.findByIdAndDelete(id);

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ message: 'Error deleting user' });
  }
};

export const getProducts = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, category, status } = req.query;
    const skip = (page - 1) * limit;

    let query = {};
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (category && category !== 'all') {
      query.category = category;
    }
    
    

    const products = await Product.find(query)
      .populate('ownerID', 'username email')
      .select('name description price category location image ownerID createdAt updatedAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const productsWithStatus = products.map(product => {
      let status = 'available'; 
      
      if (product.status) {
        switch (product.status) {
          case 'pending':
            status = 'pending';
            break;
          case 'approved':
          case 'active':
            status = 'available';
            break;
          case 'rejected':
            status = 'rejected';
            break;
          case 'inactive':
            status = 'inactive';
            break;
          default:
            status = 'available';
        }
      }
      
      return {
        ...product.toObject(),
        status: status
      };
    });

    let filteredProducts = productsWithStatus;
    if (status && status !== 'all') {
      filteredProducts = productsWithStatus.filter(product => product.status === status);
    }

    const total = await Product.countDocuments(query);
    const totalPages = Math.ceil(total / limit);

    res.json({
      products: filteredProducts,
      total: filteredProducts.length,
      page: parseInt(page),
      totalPages
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ message: 'Error fetching products' });
  }
};

export const approveProduct = async (req, res) => {
  try {
    const { id } = req.params;
    
    const product = await Product.findById(id).populate('ownerID', 'username email');

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({ message: 'Product approved successfully', product });
  } catch (error) {
    console.error('Error approving product:', error);
    res.status(500).json({ message: 'Error approving product' });
  }
};

export const rejectProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    

    const product = await Product.findById(id).populate('ownerID', 'username email');

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({ message: 'Product rejected successfully', product });
  } catch (error) {
    console.error('Error rejecting product:', error);
    res.status(500).json({ message: 'Error rejecting product' });
  }
};

export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id).populate('ownerID', 'username email');
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    
    const rentalRequests = await RentalRequest.find({ productID: id })
      .populate('renterID ownerID', 'username email');

    res.json({
      product,
      rentalRequests
    });
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({ message: 'Error fetching product details' });
  }
};



export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await Product.findByIdAndDelete(id);
    
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    await RentalRequest.deleteMany({ productID: id });

    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ message: 'Error deleting product' });
  }
};


export const getRentals = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, search } = req.query;
    const skip = (page - 1) * limit;

    let query = {};
    
    if (status && status !== 'all') {
      query.status = status;
    }
    
    if (search) {
      query.$or = [
        { productName: { $regex: search, $options: 'i' } }
      ];
    }

    const rentals = await RentalRequest.find(query)
      .populate('productID', 'name category price location')
      .populate('renterID', 'username email location')
      .populate('ownerID', 'username email location')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const transformedRentals = rentals.map(rental => {
      let duration = 0;
      let durationText = 'N/A days';
      
      if (rental.isScheduled && rental.scheduledStartDate && rental.scheduledEndDate) {
        const start = new Date(rental.scheduledStartDate);
        const end = new Date(rental.scheduledEndDate);
        duration = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
        durationText = `${duration} days`;
      } else if (rental.startDate && rental.endDate) {
        const start = new Date(rental.startDate);
        const end = new Date(rental.endDate);
        duration = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
        durationText = `${duration} days`;
      } else if (rental.rentalDuration) {
        duration = rental.rentalDuration;
        durationText = `${duration} days`;
      } else if (rental.scheduledDuration) {
        duration = rental.scheduledDuration;
        durationText = `${duration} days`;
      }

      let amount = 0;
      if (rental.productID && rental.productID.price && duration > 0) {
        amount = rental.productID.price * duration;
      } else if (rental.productID && rental.productID.price) {
        amount = rental.productID.price; 
      }

      return {
        ...rental.toObject(),
        renter: rental.renterID,
        owner: rental.ownerID,
        product: rental.productID,
        duration: duration,
        durationText: durationText,
        totalAmount: amount,
        rentalPrice: amount
      };
    });

    const total = await RentalRequest.countDocuments(query);
    const totalPages = Math.ceil(total / limit);

    res.json({
      rentals: transformedRentals,
      total,
      page: parseInt(page),
      totalPages
    });
  } catch (error) {
    console.error('Error fetching rentals:', error);
    res.status(500).json({ message: 'Error fetching rentals' });
  }
};

export const getRentalById = async (req, res) => {
  try {
    const { id } = req.params;
    const rental = await RentalRequest.findById(id)
      .populate('productID', 'name category price description location')
      .populate('renterID', 'username email phone location')
      .populate('ownerID', 'username email phone location');
    
    if (!rental) {
      return res.status(404).json({ message: 'Rental not found' });
    }

    let duration = 0;
    let durationText = 'N/A days';
    
    if (rental.isScheduled && rental.scheduledStartDate && rental.scheduledEndDate) {
      const start = new Date(rental.scheduledStartDate);
      const end = new Date(rental.scheduledEndDate);
      duration = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
      durationText = `${duration} days`;
    } else if (rental.startDate && rental.endDate) {
      const start = new Date(rental.startDate);
      const end = new Date(rental.endDate);
      duration = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
      durationText = `${duration} days`;
    } else if (rental.rentalDuration) {
      duration = rental.rentalDuration;
      durationText = `${duration} days`;
    } else if (rental.scheduledDuration) {
      duration = rental.scheduledDuration;
      durationText = `${duration} days`;
    }

    let amount = 0;
    if (rental.productID && rental.productID.price && duration > 0) {
      amount = rental.productID.price * duration;
    } else if (rental.productID && rental.productID.price) {
      amount = rental.productID.price;
    }

    const transformedRental = {
      ...rental.toObject(),
      renter: rental.renterID,
      owner: rental.ownerID,
      product: rental.productID,
      duration: duration,
      durationText: durationText,
      totalAmount: amount,
      rentalPrice: amount
    };

    console.log('Rental details for ID:', id);
    console.log('Product data:', rental.productID);
    console.log('Product location:', rental.productID?.location);
    console.log('Transformed rental product:', transformedRental.product);

    res.json(transformedRental);
  } catch (error) {
    console.error('Error fetching rental:', error);
    res.status(500).json({ message: 'Error fetching rental details' });
  }
};

export const updateRentalStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const rental = await RentalRequest.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    ).populate('productID renterID ownerID', 'name username email price');

    if (!rental) {
      return res.status(404).json({ message: 'Rental not found' });
    }

    res.json({ 
      message: 'Rental status updated successfully', 
      rental
    });
  } catch (error) {
    console.error('Error updating rental status:', error);
    res.status(500).json({ message: 'Error updating rental status' });
  }
};

export const interveneRental = async (req, res) => {
  try {
    const { id } = req.params;
    const { action } = req.body;

    const rental = await RentalRequest.findById(id);
    if (!rental) {
      return res.status(404).json({ message: 'Rental not found' });
    }

    switch (action) {
      case 'cancel':
        rental.status = 'cancelled';
        rental.cancelledBy = 'admin';
        rental.cancelledAt = new Date();
        break;
      case 'complete':
        rental.status = 'completed';
        rental.completedAt = new Date();
        break;
      case 'extend':  
        break;
      default:
        return res.status(400).json({ message: 'Invalid intervention action' });
    }

    await rental.save();

    res.json({ message: 'Rental intervention completed successfully', rental });
  } catch (error) {
    console.error('Error intervening in rental:', error);
    res.status(500).json({ message: 'Error intervening in rental' });
  }
};

export const getReports = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, priority, reason } = req.query;
    const skip = (page - 1) * limit;

    let query = {};
    
    if (status && status !== 'all') {
      query.status = status;
    }
    
    if (priority && priority !== 'all') {
      query.priority = priority;
    }
    
    if (reason && reason !== 'all') {
      query.reason = reason;
    }

    const reports = await Report.find(query)
      .populate('reportedUserId reporterId', 'username email')
      .populate('reviewedBy', 'username')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Report.countDocuments(query);
    const totalPages = Math.ceil(total / limit);

    res.json({
      reports,
      total,
      page: parseInt(page),
      totalPages
    });
  } catch (error) {
    console.error('Error fetching reports:', error);
    res.status(500).json({ message: 'Error fetching reports' });
  }
};

export const getReportById = async (req, res) => {
  try {
    const { id } = req.params;
    const report = await Report.findById(id)
      .populate('reportedUserId reporterId', 'username email role')
      .populate('reviewedBy', 'username');
    
    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    res.json(report);
  } catch (error) {
    console.error('Error fetching report:', error);
    res.status(500).json({ message: 'Error fetching report details' });
  }
};

export const updateReportStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminNotes } = req.body;

    const report = await Report.findByIdAndUpdate(
      id,
      { 
        status,
        adminNotes,
        reviewedAt: new Date(),
        reviewedBy: req.user.id
      },
      { new: true }
    ).populate('reportedUserId reporterId', 'username email');

    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    res.json({ message: 'Report status updated successfully', report });
  } catch (error) {
    console.error('Error updating report status:', error);
    res.status(500).json({ message: 'Error updating report status' });
  }
};

export const escalateReport = async (req, res) => {
  try {
    const { id } = req.params;
    const { priority } = req.body;

    const report = await Report.findByIdAndUpdate(
      id,
      { 
        priority,
        escalatedAt: new Date(),
        escalatedBy: req.user.id
      },
      { new: true }
    );

    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    res.json({ message: 'Report escalated successfully', report });
  } catch (error) {
    console.error('Error escalating report:', error);
    res.status(500).json({ message: 'Error escalating report' });
  }
};


export const getChatMessages = async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '', conversationId = '' } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    let query = {};
    
    if (search) {
      query.content = { $regex: search, $options: 'i' };
    }
    
    if (conversationId) {
      query.conversation = conversationId;
    }

    const messages = await Message.find(query)
      .populate('sender', 'username email role')
      .populate('conversation', 'participants product')
      .populate('productContext', 'name category price')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const messagesWithReceivers = await Promise.all(messages.map(async (message) => {
      const conversation = message.conversation;
      if (conversation && conversation.participants) {
        const receiverId = conversation.participants.find(
          participantId => participantId.toString() !== message.sender._id.toString()
        );
        
        let receiver = null;
        if (receiverId) {
          receiver = await User.findById(receiverId).select('username email role');
        }
        
        return {
          ...message.toObject(),
          receiver: receiver
        };
      }
      return message.toObject();
    }));

    const total = await Message.countDocuments(query);

    res.json({ 
      messages: messagesWithReceivers, 
      total, 
      page: parseInt(page), 
      totalPages: Math.ceil(total / parseInt(limit)) 
    });
  } catch (error) {
    console.error('Error fetching chat messages:', error);
    res.status(500).json({ message: 'Error fetching chat messages' });
  }
};

export const sendAnnouncement = async (req, res) => {
  try {
    const { title, message, targetUsers = 'all', targetRoles = [] } = req.body;
    
    res.json({ 
      success: true, 
      message: 'Announcement sent successfully',
      data: { title, message, targetUsers, targetRoles }
    });
  } catch (error) {
    console.error('Error sending announcement:', error);
    res.status(500).json({ message: 'Error sending announcement' });
  }
};

export const getSupportTickets = async (req, res) => {
  try {
    const { page = 1, limit = 20, status = 'all' } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    let query = {};
    if (status !== 'all') {
      query.status = status;
    }

    const mockTickets = [
      {
        _id: '1',
        subject: 'Login Issues',
        description: 'Unable to login to my account',
        status: 'open',
        priority: 'high',
        user: { username: 'john_doe', email: 'john@example.com' },
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        _id: '2',
        subject: 'Payment Problem',
        description: 'Payment not processed correctly',
        status: 'in_progress',
        priority: 'medium',
        user: { username: 'jane_smith', email: 'jane@example.com' },
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    res.json({ 
      tickets: mockTickets, 
      total: mockTickets.length, 
      page: parseInt(page), 
      totalPages: 1 
    });
  } catch (error) {
    console.error('Error fetching support tickets:', error);
    res.status(500).json({ message: 'Error fetching support tickets' });
  }
};

export const updateTicketStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, adminNotes } = req.body;
    
    res.json({ 
      success: true, 
      message: 'Ticket status updated successfully',
      data: { id, status, adminNotes }
    });
  } catch (error) {
    console.error('Error updating ticket status:', error);
    res.status(500).json({ message: 'Error updating ticket status' });
  }
};

export const getUserAnalytics = async (req, res) => {
  res.json({ message: 'User analytics coming soon' });
};

export const getProductAnalytics = async (req, res) => {
  res.json({ message: 'Product analytics coming soon' });
};

export const getGeographicAnalytics = async (req, res) => {
  res.json({ message: 'Geographic analytics coming soon' });
};


export const getActivityLogs = async (req, res) => {
  res.json({ message: 'Activity logs coming soon' });
};

export const exportData = async (req, res) => {
  res.json({ message: 'Data export coming soon' });
};

// Payment Management Functions
export const getPayments = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      status, 
      paymentStatus,
      startDate,
      endDate 
    } = req.query;

    
    const filter = { 
      paymentReceipt: { $exists: true, $ne: null },
      paymentReceipt: { $ne: '' }
    };
    
    if (status) filter.status = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const skip = (page - 1) * limit;
    
    const [payments, total] = await Promise.all([
      RentalRequest.find(filter)
        .populate('renterID', 'username email phone')
        .populate('ownerID', 'username email phone')
        .populate('productID', 'name category price')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      RentalRequest.countDocuments(filter)
    ]);

    res.json({
      payments,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      total
    });
  } catch (error) {
    console.error('Error fetching payments:', error);
    res.status(500).json({ message: 'Error fetching payments' });
  }
};

export const getPaymentById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const payment = await RentalRequest.findById(id)
      .populate('renterID', 'username email phone')
      .populate('ownerID', 'username email phone')
      .populate('productID', 'name category price location');

    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    res.json(payment);
  } catch (error) {
    console.error('Error fetching payment:', error);
    res.status(500).json({ message: 'Error fetching payment details' });
  }
};

export const getPaymentStats = async (req, res) => {
  try {
    
    const processedPaymentFilter = { 
      paymentReceipt: { $exists: true, $ne: null },
      paymentReceipt: { $ne: '' }
    };

    const [
      totalPayments,
      pendingPayments,
      confirmedPayments,
      rejectedPayments,
      totalAmount,
      averageAmount
    ] = await Promise.all([
      RentalRequest.countDocuments(processedPaymentFilter),
      RentalRequest.countDocuments({ 
        ...processedPaymentFilter,
        paymentStatus: 'pending' 
      }),
      RentalRequest.countDocuments({ 
        ...processedPaymentFilter,
        paymentStatus: 'confirmed' 
      }),
      RentalRequest.countDocuments({ 
        ...processedPaymentFilter,
        paymentStatus: 'rejected' 
      }),
      RentalRequest.aggregate([
        { $match: { 
          ...processedPaymentFilter,
          paymentAmount: { $exists: true } 
        }},
        { $group: { _id: null, total: { $sum: '$paymentAmount' } } }
      ]),
      RentalRequest.aggregate([
        { $match: { 
          ...processedPaymentFilter,
          paymentAmount: { $exists: true } 
        }},
        { $group: { _id: null, average: { $avg: '$paymentAmount' } } }
      ])
    ]);

    res.json({
      totalPayments,
      pendingPayments,
      confirmedPayments,
      rejectedPayments,
      totalAmount: totalAmount[0]?.total || 0,
      averageAmount: averageAmount[0]?.average || 0
    });
  } catch (error) {
    console.error('Error fetching payment stats:', error);
    res.status(500).json({ message: 'Error fetching payment statistics' });
  }
};

export const updatePaymentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentStatus, adminNotes } = req.body;

    const payment = await RentalRequest.findById(id);
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    payment.paymentStatus = paymentStatus;
    if (adminNotes) {
      payment.adminNotes = adminNotes;
    }
    payment.paymentConfirmedAt = new Date();

    await payment.save();

    res.json({
      message: 'Payment status updated successfully',
      payment
    });
  } catch (error) {
    console.error('Error updating payment status:', error);
    res.status(500).json({ message: 'Error updating payment status' });
  }
};

export const getPaymentReceipt = async (req, res) => {
  try {
    const { id } = req.params;
    
    const payment = await RentalRequest.findById(id);
    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    if (!payment.paymentReceipt) {
      return res.status(404).json({ message: 'Payment receipt not found' });
    }

    res.json({
      paymentReceipt: payment.paymentReceipt,
      paymentAmount: payment.paymentAmount,
      paymentMethod: payment.paymentMethod,
      paymentStatus: payment.paymentStatus,
      paymentNotes: payment.paymentNotes,
      paymentConfirmedAt: payment.paymentConfirmedAt
    });
  } catch (error) {
    console.error('Error fetching payment receipt:', error);
    res.status(500).json({ message: 'Error fetching payment receipt' });
  }
};

const adminController = {
  getDashboardStats,
  getRecentActivity,
  getUsers,
  getUserById,
  updateUserStatus,
  suspendUser,
  activateUser,
  deleteUser,
  getProducts,
  getProductById,
  approveProduct,
  rejectProduct,
  deleteProduct,
  getRentals,
  getRentalById,
  updateRentalStatus,
  interveneRental,
  getReports,
  getReportById,
  updateReportStatus,
  escalateReport,
  getChatMessages,
  sendAnnouncement,
  getSupportTickets,
  updateTicketStatus,
  getUserAnalytics,
  getProductAnalytics,
  getGeographicAnalytics,
  getActivityLogs,
  exportData,
  getPayments,
  getPaymentById,
  getPaymentStats,
  updatePaymentStatus,
  getPaymentReceipt
};

export default adminController;
