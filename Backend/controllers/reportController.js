import Report from '../models/reportModel.js';
import User from '../models/User.js';

// Create a new user report
export const createReport = async (req, res) => {
  try {
    const { reportedUserId, userType, reason, description, priority, severity } = req.body;
    const reporterId = req.userId || req.ownerId || req.renterId;

    if (!reporterId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    if (!reportedUserId || !userType || !reason) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Prevent users from reporting themselves
    if (reportedUserId === reporterId) {
      return res.status(400).json({ message: 'You cannot report yourself' });
    }

    // Check if the reported user exists
    const reportedUser = await User.findById(reportedUserId);
    if (!reportedUser) {
      return res.status(404).json({ message: 'Reported user not found' });
    }

    // Check if user has already reported this user for the same reason
    const existingReport = await Report.findOne({
      reportedUserId,
      reporterId,
      reason
    });

    if (existingReport) {
      return res.status(400).json({ message: 'You have already reported this user for this reason' });
    }

    // Create the report
    const report = new Report({
      reportedUserId,
      reporterId,
      userType,
      reason,
      description: description || '',
      priority: priority || 'medium',
      severity: severity || 'moderate',
      status: 'pending'
    });

    await report.save();

    res.status(201).json({
      message: 'Report submitted successfully',
      report: {
        id: report._id,
        reportedUserId: report.reportedUserId,
        userType: report.userType,
        reason: report.reason,
        status: report.status,
        timestamp: report.timestamp
      }
    });

  } catch (error) {
    console.error('Create report error:', error);
    
    // Handle duplicate key error (unique constraint violation)
    if (error.code === 11000) {
      return res.status(400).json({ message: 'You have already reported this user for this reason' });
    }
    
    res.status(500).json({ message: 'Server error while creating report' });
  }
};

// Get user's own reports for status tracking
export const getMyReports = async (req, res) => {
  try {
    const userId = req.userId || req.ownerId || req.renterId;
    
    if (!userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const reports = await Report.find({ reporterId: userId })
      .populate('reportedUserId', 'username email')
      .sort({ timestamp: -1 })
      .limit(20);

    res.status(200).json({
      message: 'Reports retrieved successfully',
      reports: reports.map(report => ({
        id: report._id,
        reportedUser: {
          username: report.reportedUserId.username,
          email: report.reportedUserId.email
        },
        reason: report.reason,
        description: report.description,
        priority: report.priority,
        severity: report.severity,
        status: report.status,
        adminNotes: report.adminNotes,
        timestamp: report.timestamp,
        reviewedAt: report.reviewedAt
      }))
    });

  } catch (error) {
    console.error('Get my reports error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

// Get reports for a specific user (admin only)
export const getUserReports = async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Check if user is admin (you can implement your own admin check)
    // const isAdmin = req.userRole === 'admin';
    // if (!isAdmin) {
    //   return res.status(403).json({ message: 'Admin access required' });
    // }

    const reports = await Report.find({ reportedUserId: userId })
      .populate('reporterId', 'username email')
      .populate('reviewedBy', 'username')
      .sort({ timestamp: -1 });

    res.status(200).json({
      reportedUserId: userId,
      totalReports: reports.length,
      reports
    });

  } catch (error) {
    console.error('Get user reports error:', error);
    res.status(500).json({ message: 'Server error while fetching reports' });
  }
};

// Get all reports (admin only)
export const getAllReports = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    
    // Check if user is admin (you can implement your own admin check)
    // const isAdmin = req.userRole === 'admin';
    // if (!isAdmin) {
    //   return res.status(403).json({ message: 'Admin access required' });
    // }

    const query = {};
    if (status && ['pending', 'reviewed', 'resolved', 'dismissed'].includes(status)) {
      query.status = status;
    }

    const skip = (page - 1) * limit;
    
    const reports = await Report.find(query)
      .populate('reportedUserId', 'username email role')
      .populate('reporterId', 'username email')
      .populate('reviewedBy', 'username')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Report.countDocuments(query);

    res.status(200).json({
      reports,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit)
    });

  } catch (error) {
    console.error('Get all reports error:', error);
    res.status(500).json({ message: 'Server error while fetching reports' });
  }
};

// Update report status (admin only)
export const updateReportStatus = async (req, res) => {
  try {
    const { reportId } = req.params;
    const { status, adminNotes } = req.body;
    const adminId = req.userId || req.ownerId || req.renterId;

    if (!adminId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    // Check if user is admin (you can implement your own admin check)
    // const isAdmin = req.userRole === 'admin';
    // if (!isAdmin) {
    //   return res.status(403).json({ message: 'Admin access required' });
    // }

    if (!status || !['pending', 'reviewed', 'resolved', 'dismissed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const report = await Report.findById(reportId);
    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    report.status = status;
    report.adminNotes = adminNotes || report.adminNotes;
    report.reviewedAt = new Date();
    report.reviewedBy = adminId;

    await report.save();

    res.status(200).json({
      message: 'Report status updated successfully',
      report: {
        id: report._id,
        status: report.status,
        adminNotes: report.adminNotes,
        reviewedAt: report.reviewedAt,
        reviewedBy: report.reviewedBy
      }
    });

  } catch (error) {
    console.error('Update report status error:', error);
    res.status(500).json({ message: 'Server error while updating report' });
  }
};

// Get report statistics
export const getReportStats = async (req, res) => {
  try {
    const stats = await Report.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const totalReports = await Report.countDocuments();
    const pendingReports = await Report.countDocuments({ status: 'pending' });

    const statsObject = {
      total: totalReports,
      pending: pendingReports,
      byStatus: {}
    };

    stats.forEach(stat => {
      statsObject.byStatus[stat._id] = stat.count;
    });

    res.status(200).json(statsObject);

  } catch (error) {
    console.error('Get report stats error:', error);
    res.status(500).json({ message: 'Server error while fetching report statistics' });
  }
};
