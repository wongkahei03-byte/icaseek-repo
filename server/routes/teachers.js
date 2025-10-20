const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get teacher dashboard data
router.get('/dashboard', authenticateToken, requireRole(['teacher']), async (req, res) => {
  try {
    const teacherId = req.user.id;

    // Get students count
    const [studentsCount] = await pool.execute(`
      SELECT COUNT(DISTINCT student_id) as count 
      FROM enrollments 
      WHERE teacher_id = ? AND status = 'enrolled'
    `, [teacherId]);

    // Get pending appointments count
    const [appointmentsCount] = await pool.execute(`
      SELECT COUNT(*) as count 
      FROM appointments 
      WHERE teacher_id = ? AND status = 'pending'
    `, [teacherId]);

    // Get pending permits count
    const [permitsCount] = await pool.execute(`
      SELECT COUNT(*) as count 
      FROM permits p
      JOIN enrollments e ON p.student_id = e.student_id
      WHERE e.teacher_id = ? AND p.status = 'pending'
    `, [teacherId]);

    // Get recent appointments
    const [recentAppointments] = await pool.execute(`
      SELECT 
        a.*,
        u.first_name,
        u.last_name,
        u.student_id
      FROM appointments a
      JOIN users u ON a.student_id = u.id
      WHERE a.teacher_id = ?
      ORDER BY a.appointment_date DESC, a.appointment_time DESC
      LIMIT 5
    `, [teacherId]);

    res.json({
      stats: {
        totalStudents: studentsCount[0].count,
        pendingAppointments: appointmentsCount[0].count,
        pendingPermits: permitsCount[0].count
      },
      recentAppointments
    });

  } catch (error) {
    console.error('Teacher dashboard error:', error);
    res.status(500).json({ message: 'Failed to fetch dashboard data' });
  }
});

// Get teacher's students
router.get('/students', authenticateToken, requireRole(['teacher']), async (req, res) => {
  try {
    const teacherId = req.user.id;
    const { semester, academicYear } = req.query;

    let query = `
      SELECT DISTINCT
        u.id,
        u.first_name,
        u.last_name,
        u.middle_name,
        u.student_id,
        u.email,
        u.phone,
        COUNT(e.id) as enrolled_courses
      FROM users u
      JOIN enrollments e ON u.id = e.student_id
      WHERE e.teacher_id = ? AND e.status = 'enrolled'
    `;
    
    const params = [teacherId];

    if (semester) {
      query += ' AND e.semester = ?';
      params.push(semester);
    }

    if (academicYear) {
      query += ' AND e.academic_year = ?';
      params.push(academicYear);
    }

    query += ' GROUP BY u.id ORDER BY u.last_name, u.first_name';

    const [students] = await pool.execute(query, params);

    res.json({ students });

  } catch (error) {
    console.error('Get teacher students error:', error);
    res.status(500).json({ message: 'Failed to fetch students' });
  }
});

// Get teacher's appointments
router.get('/appointments', authenticateToken, requireRole(['teacher']), async (req, res) => {
  try {
    const teacherId = req.user.id;
    const { status, date } = req.query;

    let query = `
      SELECT 
        a.*,
        u.first_name,
        u.last_name,
        u.student_id,
        u.email
      FROM appointments a
      JOIN users u ON a.student_id = u.id
      WHERE a.teacher_id = ?
    `;
    
    const params = [teacherId];

    if (status) {
      query += ' AND a.status = ?';
      params.push(status);
    }

    if (date) {
      query += ' AND a.appointment_date = ?';
      params.push(date);
    }

    query += ' ORDER BY a.appointment_date DESC, a.appointment_time DESC';

    const [appointments] = await pool.execute(query, params);

    res.json({ appointments });

  } catch (error) {
    console.error('Get teacher appointments error:', error);
    res.status(500).json({ message: 'Failed to fetch appointments' });
  }
});

// Update appointment status
router.put('/appointments/:id', [
  authenticateToken,
  requireRole(['teacher'])
], async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    const teacherId = req.user.id;

    // Check if appointment belongs to teacher
    const [appointments] = await pool.execute(
      'SELECT * FROM appointments WHERE id = ? AND teacher_id = ?',
      [id, teacherId]
    );

    if (appointments.length === 0) {
      return res.status(404).json({ message: 'Appointment not found' });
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

// Get teacher's permits to review
router.get('/permits', authenticateToken, requireRole(['teacher']), async (req, res) => {
  try {
    const teacherId = req.user.id;
    const { status } = req.query;

    let query = `
      SELECT 
        p.*,
        u.first_name,
        u.last_name,
        u.student_id,
        u.email
      FROM permits p
      JOIN users u ON p.student_id = u.id
      JOIN enrollments e ON p.student_id = e.student_id
      WHERE e.teacher_id = ?
    `;
    
    const params = [teacherId];

    if (status) {
      query += ' AND p.status = ?';
      params.push(status);
    }

    query += ' ORDER BY p.requested_at DESC';

    const [permits] = await pool.execute(query, params);

    res.json({ permits });

  } catch (error) {
    console.error('Get teacher permits error:', error);
    res.status(500).json({ message: 'Failed to fetch permits' });
  }
});

// Update permit status
router.put('/permits/:id', [
  authenticateToken,
  requireRole(['teacher'])
], async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    const teacherId = req.user.id;

    // Check if permit belongs to teacher's student
    const [permits] = await pool.execute(`
      SELECT p.* FROM permits p
      JOIN enrollments e ON p.student_id = e.student_id
      WHERE p.id = ? AND e.teacher_id = ?
    `, [id, teacherId]);

    if (permits.length === 0) {
      return res.status(404).json({ message: 'Permit not found' });
    }

    // Update permit
    await pool.execute(
      'UPDATE permits SET status = ?, notes = ?, processed_by = ?, processed_at = CURRENT_TIMESTAMP WHERE id = ?',
      [status, notes, teacherId, id]
    );

    res.json({ message: 'Permit updated successfully' });

  } catch (error) {
    console.error('Update permit error:', error);
    res.status(500).json({ message: 'Failed to update permit' });
  }
});

module.exports = router;
