const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../config/database');
const { authenticateToken, auditLog } = require('../middleware/auth');

const router = express.Router();

// Pre-defined chatbot responses
const defaultResponses = [
  {
    keywords: ['tuition', 'fee', 'payment', 'cost'],
    response: 'For tuition and fee inquiries, please visit the Registrar\'s Office or check your student portal. You can also contact the Finance Office at (02) 123-4567.',
    intent: 'tuition_inquiry'
  },
  {
    keywords: ['schedule', 'class', 'time', 'timetable'],
    response: 'Your class schedule is available in your student dashboard. For schedule changes or conflicts, please contact the Registrar\'s Office.',
    intent: 'schedule_inquiry'
  },
  {
    keywords: ['grade', 'grades', 'result', 'score', 'mark'],
    response: 'Your grades are posted in your student portal. If you have concerns about your grades, please contact your instructor or the Registrar\'s Office.',
    intent: 'grade_inquiry'
  },
  {
    keywords: ['permit', 'exam permit', 'clearance', 'document'],
    response: 'You can request permits and documents through the "Document Requests" section in your dashboard. Processing time is 3-5 business days.',
    intent: 'document_request'
  },
  {
    keywords: ['appointment', 'meeting', 'consultation'],
    response: 'You can book appointments with faculty or administrative staff through the "Appointments" section in your dashboard.',
    intent: 'appointment_booking'
  },
  {
    keywords: ['enrollment', 'enroll', 'registration', 'register'],
    response: 'For enrollment inquiries, please visit the Registrar\'s Office or check the enrollment schedule posted in announcements.',
    intent: 'enrollment_inquiry'
  },
  {
    keywords: ['library', 'book', 'borrow', 'research'],
    response: 'The library is open Monday to Friday, 8:00 AM to 6:00 PM. You can access online resources through the library portal.',
    intent: 'library_inquiry'
  },
  {
    keywords: ['canteen', 'food', 'lunch', 'snack'],
    response: 'The school canteen is open Monday to Friday, 7:00 AM to 5:00 PM. Various food options are available at affordable prices.',
    intent: 'canteen_inquiry'
  },
  {
    keywords: ['parking', 'vehicle', 'car', 'motorcycle'],
    response: 'Student parking is available at the designated area. Please secure a parking permit from the Security Office.',
    intent: 'parking_inquiry'
  },
  {
    keywords: ['wifi', 'internet', 'connection', 'network'],
    response: 'Free WiFi is available throughout the campus. Connect to "ICAS-Student" network using your student credentials.',
    intent: 'wifi_inquiry'
  },
  {
    keywords: ['hello', 'hi', 'good morning', 'good afternoon', 'good evening'],
    response: 'Hello! I\'m the ICASeek assistant. How can I help you today? You can ask about tuition, schedules, grades, permits, or any school-related matter.',
    intent: 'greeting'
  },
  {
    keywords: ['help', 'assistance', 'support'],
    response: 'I\'m here to help! You can ask me about: tuition and fees, class schedules, grades, document requests, appointments, enrollment, library services, and more. What would you like to know?',
    intent: 'help_request'
  },
  {
    keywords: ['thank', 'thanks', 'appreciate'],
    response: 'You\'re welcome! Is there anything else I can help you with?',
    intent: 'gratitude'
  },
  {
    keywords: ['bye', 'goodbye', 'see you', 'farewell'],
    response: 'Goodbye! Have a great day and don\'t hesitate to ask if you need any assistance.',
    intent: 'farewell'
  }
];

// Initialize default responses in database
const initializeDefaultResponses = async () => {
  try {
    // Check if responses already exist
    const [existing] = await pool.execute('SELECT COUNT(*) as count FROM chatbot_responses');
    
    if (existing[0].count === 0) {
      // Insert default responses
      for (const response of defaultResponses) {
        await pool.execute(
          'INSERT INTO chatbot_responses (keyword, response, intent, priority) VALUES (?, ?, ?, ?)',
          [response.keywords.join(', '), response.response, response.intent, 1]
        );
      }
      console.log('✅ Default chatbot responses initialized');
    }
  } catch (error) {
    console.error('❌ Failed to initialize chatbot responses:', error.message);
  }
};

// Chat with chatbot
router.post('/chat', [
  body('message').trim().isLength({ min: 1, max: 500 }).withMessage('Message is required and must be less than 500 characters'),
  body('sessionId').optional().isUUID().withMessage('Invalid session ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { message, sessionId } = req.body;
    const userId = req.user ? req.user.id : null;
    const currentSessionId = sessionId || require('uuid').v4();

    // Initialize default responses if not exists
    await initializeDefaultResponses();

    // Find matching response
    const [responses] = await pool.execute(
      'SELECT * FROM chatbot_responses WHERE is_active = TRUE ORDER BY priority DESC'
    );

    let bestMatch = null;
    let bestScore = 0;
    const messageWords = message.toLowerCase().split(/\s+/);

    // Simple keyword matching algorithm
    for (const response of responses) {
      const keywords = response.keyword.toLowerCase().split(',').map(k => k.trim());
      let score = 0;

      for (const keyword of keywords) {
        if (messageWords.some(word => word.includes(keyword) || keyword.includes(word))) {
          score += 1;
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestMatch = response;
      }
    }

    let botResponse = 'I\'m sorry, I didn\'t understand your question. Could you please rephrase it or ask about tuition, schedules, grades, permits, appointments, or other school-related matters?';
    let intent = 'no_match';
    let confidence = 0;

    if (bestMatch && bestScore > 0) {
      botResponse = bestMatch.response;
      intent = bestMatch.intent;
      confidence = Math.min(bestScore / bestMatch.keyword.split(',').length, 1);
    }

    // Save conversation to database
    await pool.execute(
      'INSERT INTO chatbot_messages (user_id, session_id, message, response, intent, confidence) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, currentSessionId, message, botResponse, intent, confidence]
    );

    res.json({
      response: botResponse,
      sessionId: currentSessionId,
      intent,
      confidence,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Chatbot error:', error);
    res.status(500).json({ message: 'Chatbot service temporarily unavailable' });
  }
});

// Get chat history for a session
router.get('/history/:sessionId', authenticateToken, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.id;

    const [messages] = await pool.execute(
      'SELECT message, response, intent, confidence, created_at FROM chatbot_messages WHERE session_id = ? AND (user_id = ? OR user_id IS NULL) ORDER BY created_at ASC',
      [sessionId, userId]
    );

    res.json({ messages });
  } catch (error) {
    console.error('Chat history error:', error);
    res.status(500).json({ message: 'Failed to fetch chat history' });
  }
});

// Get chatbot statistics (admin only)
router.get('/stats', authenticateToken, auditLog('view', 'chatbot_stats'), async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    // Get total messages
    const [totalMessages] = await pool.execute('SELECT COUNT(*) as count FROM chatbot_messages');
    
    // Get messages by intent
    const [intentStats] = await pool.execute(
      'SELECT intent, COUNT(*) as count FROM chatbot_messages GROUP BY intent ORDER BY count DESC'
    );

    // Get daily message count for last 30 days
    const [dailyStats] = await pool.execute(`
      SELECT DATE(created_at) as date, COUNT(*) as count 
      FROM chatbot_messages 
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
      GROUP BY DATE(created_at) 
      ORDER BY date DESC
    `);

    // Get average confidence
    const [avgConfidence] = await pool.execute(
      'SELECT AVG(confidence) as avg_confidence FROM chatbot_messages WHERE confidence > 0'
    );

    res.json({
      totalMessages: totalMessages[0].count,
      intentStats,
      dailyStats,
      averageConfidence: avgConfidence[0].avg_confidence || 0
    });

  } catch (error) {
    console.error('Chatbot stats error:', error);
    res.status(500).json({ message: 'Failed to fetch chatbot statistics' });
  }
});

// Manage chatbot responses (admin only)
router.get('/responses', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const [responses] = await pool.execute(
      'SELECT * FROM chatbot_responses ORDER BY priority DESC, created_at ASC'
    );

    res.json({ responses });
  } catch (error) {
    console.error('Get responses error:', error);
    res.status(500).json({ message: 'Failed to fetch responses' });
  }
});

// Add new chatbot response (admin only)
router.post('/responses', [
  authenticateToken,
  body('keyword').trim().isLength({ min: 1 }).withMessage('Keyword is required'),
  body('response').trim().isLength({ min: 1 }).withMessage('Response is required'),
  body('intent').trim().isLength({ min: 1 }).withMessage('Intent is required'),
  body('priority').optional().isInt({ min: 1, max: 10 }).withMessage('Priority must be between 1 and 10')
], async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { keyword, response, intent, priority = 1 } = req.body;

    const [result] = await pool.execute(
      'INSERT INTO chatbot_responses (keyword, response, intent, priority) VALUES (?, ?, ?, ?)',
      [keyword, response, intent, priority]
    );

    res.status(201).json({
      message: 'Response added successfully',
      id: result.insertId
    });

  } catch (error) {
    console.error('Add response error:', error);
    res.status(500).json({ message: 'Failed to add response' });
  }
});

// Update chatbot response (admin only)
router.put('/responses/:id', [
  authenticateToken,
  body('keyword').optional().trim().isLength({ min: 1 }),
  body('response').optional().trim().isLength({ min: 1 }),
  body('intent').optional().trim().isLength({ min: 1 }),
  body('priority').optional().isInt({ min: 1, max: 10 }),
  body('isActive').optional().isBoolean()
], async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { id } = req.params;
    const updates = req.body;
    const updateFields = [];
    const updateValues = [];

    Object.keys(updates).forEach(key => {
      if (updates[key] !== undefined) {
        updateFields.push(`${key} = ?`);
        updateValues.push(updates[key]);
      }
    });

    if (updateFields.length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' });
    }

    updateValues.push(id);

    await pool.execute(
      `UPDATE chatbot_responses SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      updateValues
    );

    res.json({ message: 'Response updated successfully' });

  } catch (error) {
    console.error('Update response error:', error);
    res.status(500).json({ message: 'Failed to update response' });
  }
});

// Delete chatbot response (admin only)
router.delete('/responses/:id', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { id } = req.params;

    await pool.execute('DELETE FROM chatbot_responses WHERE id = ?', [id]);

    res.json({ message: 'Response deleted successfully' });

  } catch (error) {
    console.error('Delete response error:', error);
    res.status(500).json({ message: 'Failed to delete response' });
  }
});

module.exports = router;
