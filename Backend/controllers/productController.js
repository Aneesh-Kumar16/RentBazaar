import Product from '../models/productModel.js';
import RentalRequest from '../models/rentalRequestModel.js';
import { uploadFiles } from '../middleware/multer.js';
import path from 'path';

export const createProduct = async (req, res) => {
    const { category, name, description, price, timePeriod, location, latitude, longitude, ownerID } = req.body;
    
    // Use ownerID from form data if provided, otherwise fall back to JWT token
    const finalOwnerID = ownerID || req.ownerId;
    
    if (!finalOwnerID) {
        return res.status(400).json({ message: 'Product validation failed: ownerID: Path `ownerID` is required.' });
    }

    const imageName = path.basename(req.files.image[0].path);
    try {
        const newProduct = new Product({
            category,
            name,
            description,
            price,
            timePeriod,
            location,
            latitude: latitude ? parseFloat(latitude) : null,
            longitude: longitude ? parseFloat(longitude) : null,
            image: imageName, 
            ownerID: finalOwnerID,
        });

        await newProduct.save();
        res.status(201).json({ message: 'Product created successfully', product: newProduct });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getAllProducts = async (req, res) => {
    try {
        // First, get all products sorted by creation date (newest first)
        const products = await Product.find().populate('ownerID', 'username personalPicture location phone').sort({ createdAt: -1 });
        
        // Get all rental requests to check availability
        const rentalRequests = await RentalRequest.find({
            status: { $in: ['active', 'accepted'] }
        });
        
        const now = new Date();
        
        // Filter products based on time-aware availability
        const availableProducts = products.filter(product => {
            const productId = product._id.toString();
            
            // Find all rental requests for this product
            const productRentals = rentalRequests.filter(req => 
                req.productID?.toString() === productId
            );
            
            if (productRentals.length === 0) {
                return true; // No rentals, product is available
            }
            
            // Check each rental request
            for (const rental of productRentals) {
                if (rental.status === 'active') {
                    // Product is currently being rented
                    return false;
                }
                
                if (rental.status === 'accepted') {
                    if (rental.isScheduled) {
                        // For scheduled rentals, check if the scheduled period has started
                        if (rental.scheduledStartDate && now >= rental.scheduledStartDate) {
                            // Scheduled period has started, product is unavailable
                            return false;
                        }
                        // Scheduled period hasn't started yet, product is still available
                    } else {
                        // For immediate rentals, if accepted, product is unavailable
                        return false;
                    }
                }
            }
            
            return true; // Product is available
        });
        
        res.status(200).json(availableProducts);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const editProduct = async (req, res) => {
    const { productId } = req.params;
    const { category, name, description, price, timePeriod, location, latitude, longitude, ownerID } = req.body;

    try {
        const product = await Product.findById(productId);
        console.log('=== EDIT PRODUCT DEBUG ===');
        console.log('Product found:', product);
        console.log('Form data received:', { category, name, description, price, timePeriod, location, ownerID });
        console.log('JWT token ownerId:', req.ownerId);
        console.log('JWT token user role:', req.user?.role);
        
        if (!product) return res.status(404).json({ message: 'Product not found' });

        // Use ownerID from form data if provided, otherwise fall back to JWT token
        const finalOwnerID = ownerID || req.ownerId;
        console.log('Final ownerID to be used for authorization:', finalOwnerID);
        
        if (!finalOwnerID) {
            console.log('ERROR: No ownerID found in form data or JWT token');
            return res.status(400).json({ message: 'Authorization failed: ownerID is required.' });
        }

        if (product.ownerID.toString() !== finalOwnerID.toString()) {
            console.log('Authorization failed: Product ownerID:', product.ownerID.toString(), 'User ownerID:', finalOwnerID.toString());
            return res.status(403).json({ message: 'You are not authorized to edit this product' });
        }

        product.category = category || product.category;
        product.name = name || product.name;
        product.description = description || product.description;
        product.price = price || product.price;
        product.timePeriod = timePeriod || product.timePeriod;
        product.location = location || product.location;
        product.latitude = latitude ? parseFloat(latitude) : product.latitude;
        product.longitude = longitude ? parseFloat(longitude) : product.longitude;
        
        if (req.files && req.files.image && req.files.image[0]) {
            const imageName = path.basename(req.files.image[0].path);
            product.image = imageName;
        }

        console.log('Product object to be updated:', product);
        await product.save();
        res.status(200).json({ message: 'Product updated successfully', product });
    } catch (error) {
        console.error('Error updating product:', error);
        res.status(500).json({ message: error.message });
    }
};

export const deleteProduct = async (req, res) => {
    const { productId } = req.params;
    const { ownerID } = req.query; // Get ownerID from query parameters

    try {
        const product = await Product.findById(productId);
        console.log('=== DELETE PRODUCT DEBUG ===');
        console.log('Product found:', product);
        console.log('Query parameters received:', { ownerID });
        console.log('JWT token ownerId:', req.ownerId);
        console.log('JWT token user role:', req.user?.role);
        
        if (!product) return res.status(404).json({ message: 'Product not found' });

        // Use ownerID from query params if provided, otherwise fall back to JWT token
        const finalOwnerID = ownerID || req.ownerId;
        console.log('Final ownerID to be used for authorization:', finalOwnerID);
        
        if (!finalOwnerID) {
            console.log('ERROR: No ownerID found in query params or JWT token');
            return res.status(400).json({ message: 'Authorization failed: ownerID is required.' });
        }

        if (product.ownerID.toString() !== finalOwnerID.toString()) {
            console.log('Authorization failed: Product ownerID:', product.ownerID.toString(), 'User ownerID:', finalOwnerID.toString());
            return res.status(403).json({ message: 'You are not authorized to delete this product' });
        }

        await Product.findByIdAndDelete(productId);
        res.status(200).json({ message: 'Product deleted successfully' });
    } catch (error) {
        console.error('Error deleting product:', error);
        res.status(500).json({ message: error.message });
    }
};


export const getProductById = async (req, res) => {
    const { productId } = req.params;
    
    try {
        const product = await Product.findById(productId).populate('ownerID', 'username personalPicture location phone');
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }
        res.status(200).json(product);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// New endpoint for owner products - shows ALL products owned by the user regardless of rental status
export const getOwnerProducts = async (req, res) => {
    try {
        const ownerId = req.ownerId || req.userId;
        
        if (!ownerId) {
            return res.status(401).json({ message: 'Authentication required' });
        }
        
        // Get all products owned by this user
        const products = await Product.find({ ownerID: ownerId })
            .populate('ownerID', 'username personalPicture location phone')
            .sort({ createdAt: -1 });
        
        // Get rental requests for these products to show rental status
        const productIds = products.map(p => p._id);
        const rentalRequests = await RentalRequest.find({
            productID: { $in: productIds },
            status: { $in: ['pending', 'accepted', 'active'] }
        }).populate('renterID', 'username');
        
        // Add rental status information to each product
        const productsWithStatus = products.map(product => {
            const productRentals = rentalRequests.filter(req => 
                req.productID.toString() === product._id.toString()
            );
            
            const productObj = product.toObject();
            
            if (productRentals.length > 0) {
                const latestRental = productRentals[0]; // Get the most recent rental
                productObj.rentalStatus = {
                    status: latestRental.status,
                    isScheduled: latestRental.isScheduled,
                    renter: latestRental.renterID,
                    scheduledStartDate: latestRental.scheduledStartDate,
                    scheduledEndDate: latestRental.scheduledEndDate,
                    startDate: latestRental.startDate,
                    endDate: latestRental.endDate
                };
            } else {
                productObj.rentalStatus = null;
            }
            
            return productObj;
        });
        
        res.status(200).json(productsWithStatus);
    } catch (error) {
        console.error('Error fetching owner products:', error);
        res.status(500).json({ message: error.message });
    }
};
