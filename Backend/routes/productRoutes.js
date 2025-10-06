import express from 'express';
import { createProduct, getAllProducts, editProduct, deleteProduct, getProductById, getOwnerProducts } from '../controllers/productController.js';
import { uploadFiles } from '../middleware/multer.js';
import authMiddleware from '../middleware/authMiddleware.js'; 


const router = express.Router();

router.post('/create', authMiddleware, uploadFiles, createProduct);
router.get('/', getAllProducts);
router.get('/owner', authMiddleware, getOwnerProducts); // New endpoint for owner products
router.put('/:productId', authMiddleware, uploadFiles, editProduct);
router.delete('/:productId', authMiddleware, deleteProduct);
router.get('/product/:productId', getProductById);  

export default router;
