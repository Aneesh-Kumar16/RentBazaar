import jwt from 'jsonwebtoken';

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  
  if (!authHeader) {
    return res.status(401).json({ message: 'Access Denied - No token provided' });
  }

  const token = authHeader.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ message: 'Access Denied - Invalid token format' });
  }

  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET);
    
    
    req.user = {
      id: verified.id,
      role: verified.role
    };
    
    if(verified.role === "renter"){
      req.renterId = verified.id;
      req.userId = verified.id;
    }
    if(verified.role === "owner"){
      req.ownerId = verified.id;
      req.userId = verified.id;
    }
    if(verified.role === "admin"){
      req.adminId = verified.id;
      req.userId = verified.id;
    }
   
    next();
  } catch (err) {
    console.error('Token verification error:', err);
    res.status(401).json({ message: 'Invalid Token' });
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

export { authenticateToken, requireAdmin };
export default authenticateToken;  
