const express = require('express');
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const router = express.Router();

// Middleware to check validation results
const checkValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array()
    });
  }
  next();
};

// Mock user database - replace with actual database
const users = [];

// POST /api/user/register - Register a new user
router.post('/register', [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('firstName').notEmpty().withMessage('First name is required'),
  body('lastName').notEmpty().withMessage('Last name is required'),
  body('role').optional().isIn(['student', 'issuer', 'verifier', 'admin']).withMessage('Invalid role')
], checkValidation, async (req, res) => {
  try {
    const { email, password, firstName, lastName, role = 'student' } = req.body;
    
    // Check if user already exists
    const existingUser = users.find(user => user.email === email);
    if (existingUser) {
      return res.status(409).json({
        error: 'User already exists',
        message: 'An account with this email already exists'
      });
    }
    
    // Hash password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    
    // Create user
    const newUser = {
      id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      email,
      password: hashedPassword,
      firstName,
      lastName,
      role,
      createdAt: new Date().toISOString(),
      isActive: true
    };
    
    users.push(newUser);
    
    // Generate JWT token
    const token = jwt.sign(
      { userId: newUser.id, email: newUser.email, role: newUser.role },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: '24h' }
    );
    
    res.status(201).json({
      success: true,
      data: {
        user: {
          id: newUser.id,
          email: newUser.email,
          firstName: newUser.firstName,
          lastName: newUser.lastName,
          role: newUser.role,
          createdAt: newUser.createdAt
        },
        token
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Registration failed',
      message: error.message
    });
  }
});

// POST /api/user/login - User login
router.post('/login', [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required')
], checkValidation, async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Find user
    const user = users.find(user => user.email === email);
    if (!user) {
      return res.status(401).json({
        error: 'Authentication failed',
        message: 'Invalid email or password'
      });
    }
    
    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        error: 'Authentication failed',
        message: 'Invalid email or password'
      });
    }
    
    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({
        error: 'Account deactivated',
        message: 'Your account has been deactivated'
      });
    }
    
    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: '24h' }
    );
    
    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          createdAt: user.createdAt
        },
        token
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Login failed',
      message: error.message
    });
  }
});

// GET /api/user/profile - Get user profile (requires authentication)
router.get('/profile', (req, res) => {
  try {
    // Mock authentication - replace with actual JWT middleware
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({
        error: 'Authentication required',
        message: 'Please provide a valid token'
      });
    }
    
    // Mock user profile
    res.json({
      success: true,
      data: {
        id: 'user_123',
        email: 'user@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: 'student',
        createdAt: '2024-01-01T00:00:00.000Z',
        certificates: [
          {
            certificateId: 'CERT_001',
            title: 'JavaScript Fundamentals',
            issuer: 'Tech Academy',
            issueDate: '2024-01-15T00:00:00.000Z'
          }
        ]
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to get profile',
      message: error.message
    });
  }
});

// PUT /api/user/profile - Update user profile
router.put('/profile', [
  body('firstName').optional().notEmpty().withMessage('First name cannot be empty'),
  body('lastName').optional().notEmpty().withMessage('Last name cannot be empty'),
  body('email').optional().isEmail().withMessage('Valid email is required')
], checkValidation, (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({
        error: 'Authentication required',
        message: 'Please provide a valid token'
      });
    }
    
    const updates = req.body;
    
    res.json({
      success: true,
      data: {
        id: 'user_123',
        ...updates,
        updatedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to update profile',
      message: error.message
    });
  }
});

// GET /api/user/certificates - Get user's certificates
router.get('/certificates', (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({
        error: 'Authentication required',
        message: 'Please provide a valid token'
      });
    }
    
    // Mock user certificates
    const certificates = [
      {
        certificateId: 'CERT_001',
        title: 'JavaScript Fundamentals',
        issuer: 'Tech Academy',
        issueDate: '2024-01-15T00:00:00.000Z',
        expiryDate: '2025-01-15T00:00:00.000Z',
        status: 'active'
      },
      {
        certificateId: 'CERT_002',
        title: 'React Development',
        issuer: 'Tech Academy',
        issueDate: '2024-02-20T00:00:00.000Z',
        expiryDate: '2025-02-20T00:00:00.000Z',
        status: 'active'
      }
    ];
    
    res.json({
      success: true,
      data: {
        certificates,
        total: certificates.length
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to get certificates',
      message: error.message
    });
  }
});

module.exports = router;
