const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get appointments (with role-based filtering)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { status, date, page = 1, limit = 10 } = req.query;
    const userId = req.user.id;
    const userRole = req.user.role;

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
    `;

    const params = [];

    // Role-based filtering
    if (userRole === 'student') {
      query += ' WHERE a.student_id = ?';
      params.push(userId);
    } else if (userRole === 'teacher') {
      query += ' WHERE a.teacher_id = ?';
      params.push(userId);
    } else {
      query += ' WHERE 1=1';
    }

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

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total 
      FROM appointments a
      JOIN users student ON a.student_id = student.id
      JOIN users teacher ON a.teacher_id = teacher.id
    `;
    const countParams = [];

    if (userRole === 'student') {
      countQuery += ' WHERE a.student_id = ?';
      countParams.push(userId);
    } else if (userRole === 'teacher') {
      countQuery += ' WHERE a.teacher_id = ?';
      countParams.push(userId);
    } else {
      countQuery += ' WHERE 1=1';
    }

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
    console.error('Get appointments error:', error);
    res.status(500).json({ message: 'Failed to fetch appointments' });
  }
});

// Create new appointment (students only)
router.post('/', [
  authenticateToken,
  requireRole(['student']),
  body('teacherId').isInt().withMessage('Valid teacher ID is required'),
  body('appointmentDate').isISO8601().withMessage('Valid appointment date is required'),
  body('appointmentTime').matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Valid appointment time is required'),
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

    const { teacherId, appointmentDate, appointmentTime, purpose } = req.body;
    const studentId = req.user.id;

    // Check if teacher exists and is active
    const [teachers] = await pool.execute(
      'SELECT id FROM users WHERE id = ? AND role = ? AND is_active = TRUE',
      [teacherId, 'teacher']
    );

    if (teachers.length === 0) {
      return res.status(404).json({ message: 'Teacher not found or inactive' });
    }

    // Check if appointment date is in the future
    const appointmentDateTime = new Date(`${appointmentDate} ${appointmentTime}`);
    if (appointmentDateTime <= new Date()) {
      return res.status(400).json({ message: 'Appointment must be scheduled for a future date and time' });
    }

    // Check for conflicting appointments
    const [conflicts] = await pool.execute(
      'SELECT id FROM appointments WHERE teacher_id = ? AND appointment_date = ? AND appointment_time = ? AND status IN (?, ?)',
      [teacherId, appointmentDate, appointmentTime, 'pending', 'approved']
    );

    if (conflicts.length > 0) {
      return res.status(400).json({ message: 'Time slot is already booked' });
    }

    // Create appointment
    const [result] = await pool.execute(
      'INSERT INTO appointments (student_id, teacher_id, appointment_date, appointment_time, purpose, status) VALUES (?, ?, ?, ?, ?, ?)',
      [studentId, teacherId, appointmentDate, appointmentTime, purpose, 'pending']
    );

    res.status(201).json({
      message: 'Appointment request submitted successfully',
      appointmentId: result.insertId
    });

  } catch (error) {
    console.error('Create appointment error:', error);
    res.status(500).json({ message: 'Failed to create appointment request' });
  }
});

// Update appointment status (teachers and admins)
router.put('/:id', [
  authenticateToken,
  requireRole(['teacher', 'admin']),
  body('status').isIn(['pending', 'approved', 'rejected', 'completed', 'cancelled']).withMessage('Invalid status'),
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
    const userId = req.user.id;
    const userRole = req.user.role;

    // Check if appointment exists
    const [appointments] = await pool.execute('SELECT * FROM appointments WHERE id = ?', [id]);

    if (appointments.length === 0) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    const appointment = appointments[0];

    // Check permissions
    if (userRole === 'teacher' && appointment.teacher_id !== userId) {
      return res.status(403).json({ message: 'Permission denied' });
    }

    // Update appointment
    await pool.execute(
      'UPDATE appointments SET status = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [status, notes, id]
    );

    res.json({ message: 'Appointment updated successfully' });

  } catch (error) {
    console.error('Update appointment error:', error);
    res.status(500).json({ message: 'Failed to update appointment' });
  }
});

// Get available time slots for a teacher on a specific date
router.get('/available-slots/:teacherId', authenticateToken, async (req, res) => {
  try {
    const { teacherId } = req.params;
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({ message: 'Date parameter is required' });
    }

    // Check if teacher exists
    const [teachers] = await pool.execute(
      'SELECT id FROM users WHERE id = ? AND role = ? AND is_active = TRUE',
      [teacherId, 'teacher']
    );

    if (teachers.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }

    // Get booked time slots for the date
    const [bookedSlots] = await pool.execute(
      'SELECT appointment_time FROM appointments WHERE teacher_id = ? AND appointment_date = ? AND status IN (?, ?)',
      [teacherId, date, 'pending', 'approved']
    );

    // Generate available time slots (9 AM to 5 PM, 30-minute intervals)
    const availableSlots = [];
    const startHour = 9;
    const endHour = 17;

    for (let hour = startHour; hour < endHour; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        
        // Check if this time slot is not booked
        const isBooked = bookedSlots.some(slot => slot.appointment_time === timeString);
        
        if (!isBooked) {
          availableSlots.push(timeString);
        }
      }
    }

    res.json({ availableSlots });

  } catch (error) {
    console.error('Get available slots error:', error);
    res.status(500).json({ message: 'Failed to fetch available slots' });
  }
});

// Get appointment by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    let query = `
      SELECT 
        a.*,
        student.first_name as student_first_name,
        student.last_name as student_last_name,
        student.student_id,
        student.email as student_email,
        teacher.first_name as teacher_first_name,
        teacher.last_name as teacher_last_name,
        teacher.email as teacher_email
      FROM appointments a
      JOIN users student ON a.student_id = student.id
      JOIN users teacher ON a.teacher_id = teacher.id
      WHERE a.id = ?
    `;

    const params = [id];

    // Add permission check
    if (userRole === 'student') {
      query += ' AND a.student_id = ?';
      params.push(userId);
    } else if (userRole === 'teacher') {
      query += ' AND a.teacher_id = ?';
      params.push(userId);
    }

    const [appointments] = await pool.execute(query, params);

    if (appointments.length === 0) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    res.json({ appointment: appointments[0] });

  } catch (error) {
    console.error('Get appointment error:', error);
    res.status(500).json({ message: 'Failed to fetch appointment' });
  }
});

// Cancel appointment (students can cancel their own pending appointments)
router.delete('/:id', authenticateToken, requireRole(['student']), async (req, res) => {
  try {
    const { id } = req.params;
    const studentId = req.user.id;

    // Check if appointment belongs to the student and is pending
    const [appointments] = await pool.execute(
      'SELECT * FROM appointments WHERE id = ? AND student_id = ? AND status = ?',
      [id, studentId, 'pending']
    );

    if (appointments.length === 0) {
      return res.status(404).json({ message: 'Appointment not found or cannot be cancelled' });
    }

    await pool.execute('DELETE FROM appointments WHERE id = ?', [id]);

    res.json({ message: 'Appointment cancelled successfully' });

  } catch (error) {
    console.error('Cancel appointment error:', error);
    res.status(500).json({ message: 'Failed to cancel appointment' });
  }
});

module.exports = router;
