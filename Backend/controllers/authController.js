import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import path from 'path';

export const register = async (req, res) => {
  const { username, email, phone, password, role, birthdate, cnicNumber, location, latitude, longitude, socialMedia } = req.body;
  const personalPictureName = path.basename(req.files.personalPicture[0].path);
  const cnicPictureName = path.basename(req.files.cnicPicture[0].path);
  
  console.log('Received socialMedia data:', socialMedia);
  console.log('Type of socialMedia:', typeof socialMedia);
  
  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ message: 'User already exists' });
    const hashedPassword = await bcrypt.hash(password, 10);

    
    let parsedSocialMedia = {};
    if (socialMedia) {
      try {
        parsedSocialMedia = JSON.parse(socialMedia);
        console.log('Parsed social media data:', parsedSocialMedia);
      } catch (parseError) {
        console.error('Error parsing social media data:', parseError);
        parsedSocialMedia = {};
      }
    }

    const user = new User({
      username,
      email,
      phone,
      password: hashedPassword,
      role,
      birthdate,
      personalPicture: personalPictureName,
      cnicPicture: cnicPictureName,
      cnicNumber,
      location,
      latitude: latitude ? parseFloat(latitude) : null,
      longitude: longitude ? parseFloat(longitude) : null,
      socialMedia: parsedSocialMedia
    });

    console.log('User object before save:', user.socialMedia);
    await user.save();
    res.status(201).json({ message: 'User registered successfully' });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'User not found' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

    
    if (user.status === 'suspended') {
      return res.status(403).json({ message: 'Your account has been Suspended.' });
    }

    // JWT Token
    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });

    res.status(200).json({ token, user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
