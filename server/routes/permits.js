const express = require('express');
const multer = require('multer');
const path = require('path');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/database');
const { authenticateToken, requireRole, auditLog } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/permits/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024, // 5MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only images and documents are allowed'));
    }
  }
});

// Get permits (with role-based filtering)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { status, type, page = 1, limit = 10 } = req.query;
    const userId = req.user.id;
    const userRole = req.user.role;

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
    `;

    const params = [];

    // Role-based filtering
    if (userRole === 'student') {
      query += ' WHERE p.student_id = ?';
      params.push(userId);
    } else if (userRole === 'teacher') {
      // Teachers can see permits for their students
      query += ' WHERE p.student_id IN (SELECT student_id FROM enrollments WHERE teacher_id = ?)';
      params.push(userId);
    }
    // Admins can see all permits

    if (status) {
      query += userRole === 'student' ? ' AND p.status = ?' : ' AND p.status = ?';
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

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) as total FROM permits p JOIN users u ON p.student_id = u.id';
    const countParams = [];

    if (userRole === 'student') {
      countQuery += ' WHERE p.student_id = ?';
      countParams.push(userId);
    } else if (userRole === 'teacher') {
      countQuery += ' WHERE p.student_id IN (SELECT student_id FROM enrollments WHERE teacher_id = ?)';
      countParams.push(userId);
    }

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
    console.error('Get permits error:', error);
    res.status(500).json({ message: 'Failed to fetch permits' });
  }
});

// Create new permit request
router.post('/', [
  authenticateToken,
  requireRole(['student']),
  body('permitType').isIn(['exam_permit', 'clearance', 'enrollment_form', 'transcript', 'certificate']).withMessage('Invalid permit type'),
  body('purpose').trim().isLength({ min: 10 }).withMessage('Purpose must be at least 10 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { permitType, purpose } = req.body;
    const studentId = req.user.id;

    const [result] = await pool.execute(
      'INSERT INTO permits (student_id, permit_type, purpose, status) VALUES (?, ?, ?, ?)',
      [studentId, permitType, purpose, 'pending']
    );

    res.status(201).json({
      message: 'Permit request submitted successfully',
      permitId: result.insertId
    });

  } catch (error) {
    console.error('Create permit error:', error);
    res.status(500).json({ message: 'Failed to create permit request' });
  }
});

// Update permit status (teachers and admins)
router.put('/:id', [
  authenticateToken,
  requireRole(['teacher', 'admin']),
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
    const processorId = req.user.id;

    // Check if permit exists and user has permission to update it
    const [permits] = await pool.execute(
      'SELECT * FROM permits WHERE id = ?',
      [id]
    );

    if (permits.length === 0) {
      return res.status(404).json({ message: 'Permit not found' });
    }

    const permit = permits[0];

    // Check permissions
    if (req.user.role === 'teacher') {
      // Teachers can only update permits for their students
      const [enrollments] = await pool.execute(
        'SELECT COUNT(*) as count FROM enrollments WHERE student_id = ? AND teacher_id = ?',
        [permit.student_id, processorId]
      );

      if (enrollments[0].count === 0) {
        return res.status(403).json({ message: 'Permission denied' });
      }
    }

    // Update permit
    await pool.execute(
      'UPDATE permits SET status = ?, notes = ?, processed_by = ?, processed_at = CURRENT_TIMESTAMP WHERE id = ?',
      [status, notes, processorId, id]
    );

    res.json({ message: 'Permit updated successfully' });

  } catch (error) {
    console.error('Update permit error:', error);
    res.status(500).json({ message: 'Failed to update permit' });
  }
});

// Upload file for permit
router.post('/:id/upload', [
  authenticateToken,
  requireRole(['student']),
  upload.single('file')
], async (req, res) => {
  try {
    const { id } = req.params;
    const studentId = req.user.id;

    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    // Check if permit belongs to the student
    const [permits] = await pool.execute(
      'SELECT * FROM permits WHERE id = ? AND student_id = ?',
      [id, studentId]
    );

    if (permits.length === 0) {
      return res.status(404).json({ message: 'Permit not found' });
    }

    // Update permit with file path
    const filePath = req.file.path;
    await pool.execute(
      'UPDATE permits SET file_path = ? WHERE id = ?',
      [filePath, id]
    );

    res.json({ 
      message: 'File uploaded successfully',
      filePath: filePath
    });

  } catch (error) {
    console.error('Upload file error:', error);
    res.status(500).json({ message: 'Failed to upload file' });
  }
});

// Get permit by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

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
      WHERE p.id = ?
    `;

    const params = [id];

    // Add permission check
    if (userRole === 'student') {
      query += ' AND p.student_id = ?';
      params.push(userId);
    } else if (userRole === 'teacher') {
      query += ' AND p.student_id IN (SELECT student_id FROM enrollments WHERE teacher_id = ?)';
      params.push(userId);
    }

    const [permits] = await pool.execute(query, params);

    if (permits.length === 0) {
      return res.status(404).json({ message: 'Permit not found' });
    }

    res.json({ permit: permits[0] });

  } catch (error) {
    console.error('Get permit error:', error);
    res.status(500).json({ message: 'Failed to fetch permit' });
  }
});

// Delete permit (students can delete their own pending permits)
router.delete('/:id', authenticateToken, requireRole(['student']), async (req, res) => {
  try {
    const { id } = req.params;
    const studentId = req.user.id;

    // Check if permit belongs to the student and is pending
    const [permits] = await pool.execute(
      'SELECT * FROM permits WHERE id = ? AND student_id = ? AND status = ?',
      [id, studentId, 'pending']
    );

    if (permits.length === 0) {
      return res.status(404).json({ message: 'Permit not found or cannot be deleted' });
    }

    await pool.execute('DELETE FROM permits WHERE id = ?', [id]);

    res.json({ message: 'Permit deleted successfully' });

  } catch (error) {
    console.error('Delete permit error:', error);
    res.status(500).json({ message: 'Failed to delete permit' });
  }
});

module.exports = router;
