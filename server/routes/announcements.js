const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get announcements (with role-based filtering)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { targetAudience, priority, page = 1, limit = 10 } = req.query;
    const userRole = req.user.role;

    let query = `
      SELECT 
        a.*,
        u.first_name as author_first_name,
        u.last_name as author_last_name
      FROM announcements a
      JOIN users u ON a.author_id = u.id
      WHERE a.is_active = TRUE
    `;
    
    const params = [];

    // Filter by target audience
    if (targetAudience) {
      query += ' AND (a.target_audience = ? OR a.target_audience = ?)';
      params.push(targetAudience, 'all');
    } else {
      // Default filtering based on user role
      query += ' AND (a.target_audience = ? OR a.target_audience = ?)';
      params.push(userRole, 'all');
    }

    if (priority) {
      query += ' AND a.priority = ?';
      params.push(priority);
    }

    // Filter out expired announcements
    query += ' AND (a.expires_at IS NULL OR a.expires_at > NOW())';

    query += ' ORDER BY a.priority DESC, a.published_at DESC';

    // Add pagination
    const offset = (page - 1) * limit;
    query += ' LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [announcements] = await pool.execute(query, params);

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total 
      FROM announcements a
      JOIN users u ON a.author_id = u.id
      WHERE a.is_active = TRUE
    `;
    const countParams = [];

    if (targetAudience) {
      countQuery += ' AND (a.target_audience = ? OR a.target_audience = ?)';
      countParams.push(targetAudience, 'all');
    } else {
      countQuery += ' AND (a.target_audience = ? OR a.target_audience = ?)';
      countParams.push(userRole, 'all');
    }

    if (priority) {
      countQuery += ' AND a.priority = ?';
      countParams.push(priority);
    }

    countQuery += ' AND (a.expires_at IS NULL OR a.expires_at > NOW())';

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
    console.error('Get announcements error:', error);
    res.status(500).json({ message: 'Failed to fetch announcements' });
  }
});

// Get announcement by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userRole = req.user.role;

    const [announcements] = await pool.execute(`
      SELECT 
        a.*,
        u.first_name as author_first_name,
        u.last_name as author_last_name
      FROM announcements a
      JOIN users u ON a.author_id = u.id
      WHERE a.id = ? AND a.is_active = TRUE
      AND (a.target_audience = ? OR a.target_audience = ?)
      AND (a.expires_at IS NULL OR a.expires_at > NOW())
    `, [id, userRole, 'all']);

    if (announcements.length === 0) {
      return res.status(404).json({ message: 'Announcement not found' });
    }

    res.json({ announcement: announcements[0] });

  } catch (error) {
    console.error('Get announcement error:', error);
    res.status(500).json({ message: 'Failed to fetch announcement' });
  }
});

// Create announcement (teachers and admins)
router.post('/', [
  authenticateToken,
  requireRole(['teacher', 'admin']),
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

// Update announcement (teachers and admins)
router.put('/:id', [
  authenticateToken,
  requireRole(['teacher', 'admin']),
  body('title').optional().trim().isLength({ min: 5 }),
  body('content').optional().trim().isLength({ min: 10 }),
  body('targetAudience').optional().isIn(['all', 'students', 'teachers', 'admin']),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('isActive').optional().isBoolean()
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
    const userId = req.user.id;
    const userRole = req.user.role;

    // Check if announcement exists and user has permission to update it
    const [announcements] = await pool.execute(
      'SELECT * FROM announcements WHERE id = ?',
      [id]
    );

    if (announcements.length === 0) {
      return res.status(404).json({ message: 'Announcement not found' });
    }

    const announcement = announcements[0];

    // Check permissions (teachers can only update their own announcements, admins can update any)
    if (userRole === 'teacher' && announcement.author_id !== userId) {
      return res.status(403).json({ message: 'Permission denied' });
    }

    const updates = req.body;
    const updateFields = [];
    const updateValues = [];

    Object.keys(updates).forEach(key => {
      if (updates[key] !== undefined) {
        const dbField = key.replace(/([A-Z])/g, '_$1').toLowerCase();
        updateFields.push(`${dbField} = ?`);
        updateValues.push(updates[key]);
      }
    });

    if (updateFields.length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' });
    }

    updateValues.push(id);

    await pool.execute(
      `UPDATE announcements SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      updateValues
    );

    res.json({ message: 'Announcement updated successfully' });

  } catch (error) {
    console.error('Update announcement error:', error);
    res.status(500).json({ message: 'Failed to update announcement' });
  }
});

// Delete announcement (teachers and admins)
router.delete('/:id', authenticateToken, requireRole(['teacher', 'admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Check if announcement exists and user has permission to delete it
    const [announcements] = await pool.execute(
      'SELECT * FROM announcements WHERE id = ?',
      [id]
    );

    if (announcements.length === 0) {
      return res.status(404).json({ message: 'Announcement not found' });
    }

    const announcement = announcements[0];

    // Check permissions (teachers can only delete their own announcements, admins can delete any)
    if (userRole === 'teacher' && announcement.author_id !== userId) {
      return res.status(403).json({ message: 'Permission denied' });
    }

    await pool.execute('DELETE FROM announcements WHERE id = ?', [id]);

    res.json({ message: 'Announcement deleted successfully' });

  } catch (error) {
    console.error('Delete announcement error:', error);
    res.status(500).json({ message: 'Failed to delete announcement' });
  }
});

module.exports = router;
