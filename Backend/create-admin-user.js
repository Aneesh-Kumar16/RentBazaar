import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';
import dotenv from 'dotenv';

dotenv.config();

const createAdminUser = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.DB_URI);
    console.log('Connected to MongoDB');

    // Check if admin user already exists
    const existingAdmin = await User.findOne({ role: 'admin' });
    if (existingAdmin) {
      console.log('Admin user already exists:', existingAdmin.email);
      process.exit(0);
    }

    // Create admin user
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    const adminUser = new User({
      username: 'admin',
      email: 'admin@rentbazaar.com',
      password: hashedPassword,
      role: 'admin',
      birthdate: new Date('1990-01-01'),
      personalPicture: 'default-admin.jpg',
      cnicPicture: 'default-admin-cnic.jpg',
      cnicNumber: '1234567890123',
      location: 'Admin Office',
      latitude: 0,
      longitude: 0,
      socialMedia: {
        facebook: 'https://facebook.com/rentbazaar',
        instagram: 'https://instagram.com/rentbazaar'
      }
    });

    await adminUser.save();
    console.log('Admin user created successfully!');
    console.log('Email: admin@rentbazaar.com');
    console.log('Password: admin123');
    console.log('Please change the password after first login.');

  } catch (error) {
    console.error('Error creating admin user:', error);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
};

createAdminUser();
