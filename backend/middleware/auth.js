const jwt = require('jsonwebtoken');
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'logs/auth.log' })
  ]
});

const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    
    if (!authHeader) {
      return res.status(401).json({
        error: 'Access denied',
        message: 'No authorization header provided'
      });
    }

    const token = authHeader.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({
        error: 'Access denied',
        message: 'No token provided'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default-secret');
    
    // Add user info to request
    req.user = {
      id: decoded.id,
      username: decoded.username,
      role: decoded.role,
      department: decoded.department
    };

    logger.info('User authenticated', {
      userId: req.user.id,
      username: req.user.username,
      endpoint: req.path,
      method: req.method
    });

    next();
  } catch (error) {
    logger.error('Authentication failed', {
      error: error.message,
      endpoint: req.path,
      method: req.method
    });

    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Token expired',
        message: 'Please log in again'
      });
    } else if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        error: 'Invalid token',
        message: 'Please log in again'
      });
    } else {
      return res.status(401).json({
        error: 'Authentication failed',
        message: 'Invalid token'
      });
    }
  }
};

module.exports = authMiddleware;