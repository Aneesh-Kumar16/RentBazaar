import User from '../models/User.js';
import Product from '../models/productModel.js';
import RentalRequest from '../models/rentalRequestModel.js';
import bcrypt from 'bcryptjs';
import path from 'path';
import fs from 'fs';

export const getUserProfile = async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await User.findById(userId).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const totalProducts = await Product.countDocuments({ ownerID: userId });
    const totalRequests = await RentalRequest.countDocuments({ 
      $or: [
        { renterID: userId },
        { ownerID: userId }
      ]
    });

    // Get actual user rating from the User model
    const actualRating = user.averageRating || 0;
    const totalRatings = user.totalRatings || 0;

    const profileData = {
      ...user.toObject(),
      totalProducts,
      totalRequests,
      rating: actualRating,
      totalRatings
    };

    res.status(200).json(profileData);
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Server error while fetching profile' });
  }
};

export const updateUserProfile = async (req, res) => {
  try {
    const userId = req.userId || req.ownerId || req.renterId;
    const { username, email, phone, location, birthdate, cnicNumber, latitude, longitude } = req.body;

    if (!userId) {
      return res.status(401).json({ message: 'User authentication required' });
    }
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (email && email !== user.email) {
      const existingUser = await User.findOne({ 
        email: email.toLowerCase(),
        _id: { $ne: userId }
      });
      
      if (existingUser) {
        return res.status(400).json({ message: 'Email is already registered' });
      }
    }

    if (phone && phone !== user.phone) {
      const existingUser = await User.findOne({ 
        phone: phone,
        _id: { $ne: userId }
      });
      
      if (existingUser) {
        return res.status(400).json({ message: 'Phone number is already registered' });
      }
    }
    const updateData = {};
    if (username) updateData.username = username;
    if (email) updateData.email = email.toLowerCase();
    if (phone) updateData.phone = phone;
    if (location) updateData.location = location;
    if (birthdate) updateData.birthdate = new Date(birthdate);
    if (cnicNumber) updateData.cnicNumber = cnicNumber;
    if (latitude) updateData.latitude = parseFloat(latitude);
    if (longitude) updateData.longitude = parseFloat(longitude);

    if (req.files) {
      if (req.files.personalPicture && req.files.personalPicture[0]) {
        if (user.personalPicture) {
          const oldPersonalPath = path.join(process.cwd(), 'uploads', user.personalPicture);
          if (fs.existsSync(oldPersonalPath)) {
            fs.unlinkSync(oldPersonalPath);
          }
        }
        updateData.personalPicture = path.basename(req.files.personalPicture[0].path);
      }

      if (req.files.cnicPicture && req.files.cnicPicture[0]) {
        if (user.cnicPicture) {
          const oldCnicPath = path.join(process.cwd(), 'uploads', user.cnicPicture);
          if (fs.existsSync(oldCnicPath)) {
            fs.unlinkSync(oldCnicPath);
          }
        }
        updateData.cnicPicture = path.basename(req.files.cnicPicture[0].path);
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    res.status(200).json({
      message: 'Profile updated successfully',
      user: updatedUser
    });

  } catch (error) {
    console.error('Update profile error:', error);
    
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: validationErrors 
      });
    }

    res.status(500).json({ message: 'Server error while updating profile' });
  }
};

export const changePassword = async (req, res) => {
  try {
    const userId = req.userId || req.ownerId || req.renterId;
    const { currentPassword, newPassword } = req.body;

    if (!userId) {
      return res.status(401).json({ message: 'User authentication required' });
    }
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'New password must be at least 8 characters long' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedNewPassword;
    await user.save();

    res.status(200).json({ message: 'Password changed successfully' });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ message: 'Server error while changing password' });
  }
};

// Delete user account
export const deleteUserAccount = async (req, res) => {
  try {
    const userId = req.userId || req.ownerId || req.renterId;

    if (!userId) {
      return res.status(401).json({ message: 'User authentication required' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const userProducts = await Product.find({ ownerID: userId });
    for (const product of userProducts) {
      if (product.image) {
        const imagePath = path.join(process.cwd(), 'uploads', product.image);
        if (fs.existsSync(imagePath)) {
          fs.unlinkSync(imagePath);
        }
      }
    }
    await Product.deleteMany({ ownerID: userId });
    await RentalRequest.deleteMany({
      $or: [
        { renterID: userId },
        { ownerID: userId }
      ]
    });

    if (user.personalPicture) {
      const personalPath = path.join(process.cwd(), 'uploads', user.personalPicture);
      if (fs.existsSync(personalPath)) {
        fs.unlinkSync(personalPath);
      }
    }

    if (user.cnicPicture) {
      const cnicPath = path.join(process.cwd(), 'uploads', user.cnicPicture);
      if (fs.existsSync(cnicPath)) {
        fs.unlinkSync(cnicPath);
      }
    }

    await User.findByIdAndDelete(userId);

    res.status(200).json({ message: 'Account deleted successfully' });

  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ message: 'Server error while deleting account' });
  }
};

export const getUserPublicProfile = async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await User.findById(userId).select('username email phone location role createdAt personalPicture socialMedia averageRating totalRatings');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const totalProducts = await Product.countDocuments({ ownerID: userId });
    
    // Get actual user rating from the User model
    const actualRating = user.averageRating || 0;
    const totalRatings = user.totalRatings || 0;

    const publicProfile = {
      ...user.toObject(),
      totalProducts,
      rating: actualRating,
      totalRatings
    };

    res.status(200).json(publicProfile);
  } catch (error) {
    console.error('Get public profile error:', error);
    res.status(500).json({ message: 'Server error while fetching public profile' });
  }
};