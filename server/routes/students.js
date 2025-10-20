const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken, requireRole, auditLog } = require('../middleware/auth');

const router = express.Router();

// Get student dashboard data
router.get('/dashboard', authenticateToken, requireRole(['student']), async (req, res) => {
  try {
    const studentId = req.user.id;

    // Get student's current semester and academic year
    const [currentSemester] = await pool.execute(`
      SELECT DISTINCT semester, academic_year 
      FROM enrollments 
      WHERE student_id = ? 
      ORDER BY created_at DESC 
      LIMIT 1
    `, [studentId]);

    const semester = currentSemester[0]?.semester || '1st Semester';
    const academicYear = currentSemester[0]?.academic_year || '2024-2025';

    // Get enrolled courses count
    const [enrollments] = await pool.execute(`
      SELECT COUNT(*) as count 
      FROM enrollments 
      WHERE student_id = ? AND status = 'enrolled'
    `, [studentId]);

    // Get pending permits count
    const [permits] = await pool.execute(`
      SELECT COUNT(*) as count 
      FROM permits 
      WHERE student_id = ? AND status = 'pending'
    `, [studentId]);

    // Get upcoming appointments count
    const [appointments] = await pool.execute(`
      SELECT COUNT(*) as count 
      FROM appointments 
      WHERE student_id = ? AND status = 'approved' AND appointment_date >= CURDATE()
    `, [studentId]);

    // Get recent grades
    const [grades] = await pool.execute(`
      SELECT c.course_name, e.grade, c.credits
      FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      WHERE e.student_id = ? AND e.grade IS NOT NULL
      ORDER BY e.updated_at DESC
      LIMIT 5
    `, [studentId]);

    // Calculate GPA
    const [gpaData] = await pool.execute(`
      SELECT 
        AVG(CASE 
          WHEN grade >= 97 THEN 4.0
          WHEN grade >= 93 THEN 3.7
          WHEN grade >= 90 THEN 3.3
          WHEN grade >= 87 THEN 3.0
          WHEN grade >= 83 THEN 2.7
          WHEN grade >= 80 THEN 2.3
          WHEN grade >= 77 THEN 2.0
          WHEN grade >= 73 THEN 1.7
          WHEN grade >= 70 THEN 1.3
          WHEN grade >= 67 THEN 1.0
          ELSE 0.0
        END) as gpa
      FROM enrollments 
      WHERE student_id = ? AND grade IS NOT NULL
    `, [studentId]);

    res.json({
      stats: {
        enrolledCourses: enrollments[0].count,
        pendingPermits: permits[0].count,
        upcomingAppointments: appointments[0].count,
        currentGPA: gpaData[0].gpa ? parseFloat(gpaData[0].gpa).toFixed(2) : 'N/A',
        semester,
        academicYear
      },
      recentGrades: grades
    });

  } catch (error) {
    console.error('Student dashboard error:', error);
    res.status(500).json({ message: 'Failed to fetch dashboard data' });
  }
});

// Get student grades
router.get('/grades', authenticateToken, requireRole(['student']), async (req, res) => {
  try {
    const studentId = req.user.id;
    const { semester, academicYear } = req.query;

    let query = `
      SELECT 
        c.course_code,
        c.course_name,
        c.credits,
        e.semester,
        e.academic_year,
        e.grade,
        e.status,
        e.created_at
      FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      WHERE e.student_id = ?
    `;
    
    const params = [studentId];

    if (semester) {
      query += ' AND e.semester = ?';
      params.push(semester);
    }

    if (academicYear) {
      query += ' AND e.academic_year = ?';
      params.push(academicYear);
    }

    query += ' ORDER BY e.academic_year DESC, e.semester DESC, c.course_name';

    const [grades] = await pool.execute(query, params);

    res.json({ grades });

  } catch (error) {
    console.error('Student grades error:', error);
    res.status(500).json({ message: 'Failed to fetch grades' });
  }
});

// Get student schedule
router.get('/schedule', authenticateToken, requireRole(['student']), async (req, res) => {
  try {
    const studentId = req.user.id;
    const { date } = req.query;

    // This would typically come from a schedule table
    // For now, we'll return mock data
    const mockSchedule = [
      {
        id: 1,
        course_code: 'CS101',
        course_name: 'Data Structures',
        instructor: 'Dr. Smith',
        room: 'CS-101',
        day: 'Monday',
        start_time: '08:00:00',
        end_time: '09:30:00',
        semester: '1st Semester',
        academic_year: '2024-2025'
      },
      {
        id: 2,
        course_code: 'CS102',
        course_name: 'Database Systems',
        instructor: 'Prof. Johnson',
        room: 'CS-102',
        day: 'Monday',
        start_time: '10:00:00',
        end_time: '11:30:00',
        semester: '1st Semester',
        academic_year: '2024-2025'
      }
    ];

    res.json({ schedule: mockSchedule });

  } catch (error) {
    console.error('Student schedule error:', error);
    res.status(500).json({ message: 'Failed to fetch schedule' });
  }
});

// Get student enrollments
router.get('/enrollments', authenticateToken, requireRole(['student']), async (req, res) => {
  try {
    const studentId = req.user.id;
    const { semester, academicYear } = req.query;

    let query = `
      SELECT 
        c.course_code,
        c.course_name,
        c.credits,
        c.description,
        e.semester,
        e.academic_year,
        e.status,
        e.created_at
      FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      WHERE e.student_id = ?
    `;
    
    const params = [studentId];

    if (semester) {
      query += ' AND e.semester = ?';
      params.push(semester);
    }

    if (academicYear) {
      query += ' AND e.academic_year = ?';
      params.push(academicYear);
    }

    query += ' ORDER BY e.academic_year DESC, e.semester DESC, c.course_name';

    const [enrollments] = await pool.execute(query, params);

    res.json({ enrollments });

  } catch (error) {
    console.error('Student enrollments error:', error);
    res.status(500).json({ message: 'Failed to fetch enrollments' });
  }
});

module.exports = router;
