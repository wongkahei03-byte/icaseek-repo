const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');

// Verify JWT token
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get user from database to ensure they still exist and are active
    const [users] = await pool.execute(
      'SELECT id, email, role, is_active FROM users WHERE id = ?',
      [decoded.userId]
    );

    if (users.length === 0 || !users[0].is_active) {
      return res.status(401).json({ message: 'Invalid or inactive user' });
    }

    req.user = users[0];
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired' });
    }
    return res.status(403).json({ message: 'Invalid token' });
  }
};

// Check if user has required role
const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const userRole = req.user.role;
    const allowedRoles = Array.isArray(roles) ? roles : [roles];

    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({ 
        message: 'Insufficient permissions',
        required: allowedRoles,
        current: userRole
      });
    }

    next();
  };
};

// Check if user is accessing their own data or has admin privileges
const requireOwnershipOrAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  const userId = parseInt(req.params.userId || req.params.id);
  const currentUserId = req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (userId !== currentUserId && !isAdmin) {
    return res.status(403).json({ 
      message: 'Access denied. You can only access your own data.' 
    });
  }

  next();
};

// Rate limiting for authentication endpoints
const authRateLimit = (req, res, next) => {
  // This would typically use a more sophisticated rate limiting mechanism
  // For now, we'll rely on the global rate limiter
  next();
};

// Session timeout middleware
const checkSessionTimeout = (req, res, next) => {
  if (!req.user) {
    return next();
  }

  const token = req.headers['authorization']?.split(' ')[1];
  if (token) {
    try {
      const decoded = jwt.decode(token);
      const now = Math.floor(Date.now() / 1000);
      const sessionTimeout = parseInt(process.env.SESSION_TIMEOUT) / 1000 || 600; // 10 minutes default

      if (decoded.exp && (now - decoded.iat) > sessionTimeout) {
        return res.status(401).json({ message: 'Session expired' });
      }
    } catch (error) {
      return res.status(401).json({ message: 'Invalid session' });
    }
  }

  next();
};

// Audit logging middleware
const auditLog = (action, resource) => {
  return async (req, res, next) => {
    const originalSend = res.send;
    
    res.send = function(data) {
      // Log the action after response is sent
      if (req.user) {
        const auditData = {
          user_id: req.user.id,
          action: action,
          resource: resource,
          resource_id: req.params.id || null,
          details: {
            method: req.method,
            url: req.originalUrl,
            status_code: res.statusCode,
            response_size: data ? data.length : 0
          },
          ip_address: req.ip || req.connection.remoteAddress,
          user_agent: req.get('User-Agent')
        };

        // Insert audit log asynchronously
        pool.execute(
          'INSERT INTO audit_logs (user_id, action, resource, resource_id, details, ip_address, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [
            auditData.user_id,
            auditData.action,
            auditData.resource,
            auditData.resource_id,
            JSON.stringify(auditData.details),
            auditData.ip_address,
            auditData.user_agent
          ]
        ).catch(err => console.error('Audit log error:', err));
      }

      originalSend.call(this, data);
    };

    next();
  };
};

module.exports = {
  authenticateToken,
  requireRole,
  requireOwnershipOrAdmin,
  authRateLimit,
  checkSessionTimeout,
  auditLog
};
