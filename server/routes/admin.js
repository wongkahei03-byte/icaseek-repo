const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/database');
const { authenticateToken, requireRole, auditLog } = require('../middleware/auth');

const router = express.Router();

// Get admin dashboard data
router.get('/dashboard', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    // Get total users by role
    const [userStats] = await pool.execute(`
      SELECT 
        role,
        COUNT(*) as count,
        SUM(CASE WHEN is_active = TRUE THEN 1 ELSE 0 END) as active_count
      FROM users 
      GROUP BY role
    `);

    // Get total permits by status
    const [permitStats] = await pool.execute(`
      SELECT 
        status,
        COUNT(*) as count
      FROM permits 
      GROUP BY status
    `);

    // Get total appointments by status
    const [appointmentStats] = await pool.execute(`
      SELECT 
        status,
        COUNT(*) as count
      FROM appointments 
      GROUP BY status
    `);

    // Get recent activity
    const [recentActivity] = await pool.execute(`
      SELECT 
        'user_registration' as type,
        CONCAT(first_name, ' ', last_name) as description,
        created_at as timestamp
      FROM users 
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      
      UNION ALL
      
      SELECT 
        'permit_request' as type,
        CONCAT('Permit request from ', u.first_name, ' ', u.last_name) as description,
        p.requested_at as timestamp
      FROM permits p
      JOIN users u ON p.student_id = u.id
      WHERE p.requested_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      
      UNION ALL
      
      SELECT 
        'appointment_booking' as type,
        CONCAT('Appointment with ', u.first_name, ' ', u.last_name) as description,
        a.created_at as timestamp
      FROM appointments a
      JOIN users u ON a.student_id = u.id
      WHERE a.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      
      ORDER BY timestamp DESC
      LIMIT 10
    `);

    res.json({
      userStats,
      permitStats,
      appointmentStats,
      recentActivity
    });

  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({ message: 'Failed to fetch dashboard data' });
  }
});

// Get analytics data
router.get('/analytics', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { period = '30' } = req.query;

    // Get user registrations over time
    const [userRegistrations] = await pool.execute(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as count
      FROM users 
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `, [period]);

    // Get permit requests over time
    const [permitRequests] = await pool.execute(`
      SELECT 
        DATE(requested_at) as date,
        COUNT(*) as count
      FROM permits 
      WHERE requested_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
      GROUP BY DATE(requested_at)
      ORDER BY date DESC
    `, [period]);

    // Get appointment bookings over time
    const [appointmentBookings] = await pool.execute(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as count
      FROM appointments 
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `, [period]);

    // Get chatbot usage
    const [chatbotUsage] = await pool.execute(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as count
      FROM chatbot_messages 
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `, [period]);

    res.json({
      userRegistrations,
      permitRequests,
      appointmentBookings,
      chatbotUsage
    });

  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ message: 'Failed to fetch analytics data' });
  }
});

// Get all permits for admin
router.get('/permits', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { status, type, page = 1, limit = 10 } = req.query;

    let query = `
      SELECT 
        p.*,
        u.first_name,
        u.last_name,
        u.student_id,
        u.email,
        processor.first_name as processor_first_name,
        processor.last_name as processor_last_name
      FROM permits p
      JOIN users u ON p.student_id = u.id
      LEFT JOIN users processor ON p.processed_by = processor.id
      WHERE 1=1
    `;
    
    const params = [];

    if (status) {
      query += ' AND p.status = ?';
      params.push(status);
    }

    if (type) {
      query += ' AND p.permit_type = ?';
      params.push(type);
    }

    query += ' ORDER BY p.requested_at DESC';

    // Add pagination
    const offset = (page - 1) * limit;
    query += ' LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [permits] = await pool.execute(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM permits p JOIN users u ON p.student_id = u.id WHERE 1=1';
    const countParams = [];

    if (status) {
      countQuery += ' AND p.status = ?';
      countParams.push(status);
    }

    if (type) {
      countQuery += ' AND p.permit_type = ?';
      countParams.push(type);
    }

    const [countResult] = await pool.execute(countQuery, countParams);

    res.json({
      permits,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult[0].total,
        pages: Math.ceil(countResult[0].total / limit)
      }
    });

  } catch (error) {
    console.error('Get admin permits error:', error);
    res.status(500).json({ message: 'Failed to fetch permits' });
  }
});

// Update permit status (admin override)
router.put('/permits/:id', [
  authenticateToken,
  requireRole(['admin']),
  body('status').isIn(['pending', 'approved', 'rejected']).withMessage('Invalid status'),
  body('notes').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { id } = req.params;
    const { status, notes } = req.body;
    const adminId = req.user.id;

    // Check if permit exists
    const [permits] = await pool.execute('SELECT * FROM permits WHERE id = ?', [id]);

    if (permits.length === 0) {
      return res.status(404).json({ message: 'Permit not found' });
    }

    // Update permit
    await pool.execute(
      'UPDATE permits SET status = ?, notes = ?, processed_by = ?, processed_at = CURRENT_TIMESTAMP WHERE id = ?',
      [status, notes, adminId, id]
    );

    res.json({ message: 'Permit updated successfully' });

  } catch (error) {
    console.error('Update admin permit error:', error);
    res.status(500).json({ message: 'Failed to update permit' });
  }
});

// Get all appointments for admin
router.get('/appointments', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { status, date, page = 1, limit = 10 } = req.query;

    let query = `
      SELECT 
        a.*,
        student.first_name as student_first_name,
        student.last_name as student_last_name,
        student.student_id,
        teacher.first_name as teacher_first_name,
        teacher.last_name as teacher_last_name
      FROM appointments a
      JOIN users student ON a.student_id = student.id
      JOIN users teacher ON a.teacher_id = teacher.id
      WHERE 1=1
    `;
    
    const params = [];

    if (status) {
      query += ' AND a.status = ?';
      params.push(status);
    }

    if (date) {
      query += ' AND a.appointment_date = ?';
      params.push(date);
    }

    query += ' ORDER BY a.appointment_date DESC, a.appointment_time DESC';

    // Add pagination
    const offset = (page - 1) * limit;
    query += ' LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [appointments] = await pool.execute(query, params);

    // Get total count
    let countQuery = `
      SELECT COUNT(*) as total 
      FROM appointments a
      JOIN users student ON a.student_id = student.id
      JOIN users teacher ON a.teacher_id = teacher.id
      WHERE 1=1
    `;
    const countParams = [];

    if (status) {
      countQuery += ' AND a.status = ?';
      countParams.push(status);
    }

    if (date) {
      countQuery += ' AND a.appointment_date = ?';
      countParams.push(date);
    }

    const [countResult] = await pool.execute(countQuery, countParams);

    res.json({
      appointments,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult[0].total,
        pages: Math.ceil(countResult[0].total / limit)
      }
    });

  } catch (error) {
    console.error('Get admin appointments error:', error);
    res.status(500).json({ message: 'Failed to fetch appointments' });
  }
});

// Get all announcements
router.get('/announcements', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { targetAudience, priority, page = 1, limit = 10 } = req.query;

    let query = `
      SELECT 
        a.*,
        u.first_name as author_first_name,
        u.last_name as author_last_name
      FROM announcements a
      JOIN users u ON a.author_id = u.id
      WHERE 1=1
    `;
    
    const params = [];

    if (targetAudience) {
      query += ' AND a.target_audience = ?';
      params.push(targetAudience);
    }

    if (priority) {
      query += ' AND a.priority = ?';
      params.push(priority);
    }

    query += ' ORDER BY a.published_at DESC';

    // Add pagination
    const offset = (page - 1) * limit;
    query += ' LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [announcements] = await pool.execute(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM announcements a JOIN users u ON a.author_id = u.id WHERE 1=1';
    const countParams = [];

    if (targetAudience) {
      countQuery += ' AND a.target_audience = ?';
      countParams.push(targetAudience);
    }

    if (priority) {
      countQuery += ' AND a.priority = ?';
      countParams.push(priority);
    }

    const [countResult] = await pool.execute(countQuery, countParams);

    res.json({
      announcements,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult[0].total,
        pages: Math.ceil(countResult[0].total / limit)
      }
    });

  } catch (error) {
    console.error('Get admin announcements error:', error);
    res.status(500).json({ message: 'Failed to fetch announcements' });
  }
});

// Create announcement
router.post('/announcements', [
  authenticateToken,
  requireRole(['admin']),
  body('title').trim().isLength({ min: 5 }).withMessage('Title must be at least 5 characters'),
  body('content').trim().isLength({ min: 10 }).withMessage('Content must be at least 10 characters'),
  body('targetAudience').isIn(['all', 'students', 'teachers', 'admin']).withMessage('Invalid target audience'),
  body('priority').isIn(['low', 'medium', 'high', 'urgent']).withMessage('Invalid priority')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { title, content, targetAudience, priority, expiresAt } = req.body;
    const authorId = req.user.id;

    const [result] = await pool.execute(
      'INSERT INTO announcements (title, content, author_id, target_audience, priority, expires_at) VALUES (?, ?, ?, ?, ?, ?)',
      [title, content, authorId, targetAudience, priority, expiresAt || null]
    );

    res.status(201).json({
      message: 'Announcement created successfully',
      announcementId: result.insertId
    });

  } catch (error) {
    console.error('Create announcement error:', error);
    res.status(500).json({ message: 'Failed to create announcement' });
  }
});

module.exports = router;
