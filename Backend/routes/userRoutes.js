import express from 'express';
import { 
  getUserProfile, 
  updateUserProfile, 
  changePassword, 
  deleteUserAccount,
  getUserPublicProfile 
} from '../controllers/userController.js';
import authMiddleware from '../middleware/authMiddleware.js'; 
import { uploadFiles } from '../middleware/multer.js'; 

const router = express.Router();

router.get('/profile/:userId', authMiddleware, getUserProfile);
router.get('/public-profile/:userId', getUserPublicProfile); 
router.put('/profile/update', 
  authMiddleware,   
  uploadFiles,      
  updateUserProfile
);

router.put('/change-password', authMiddleware, changePassword);
router.delete('/delete-account', authMiddleware, deleteUserAccount);

export default router;