-- ICASeek Database Schema
-- Infotech College of Arts and Sciences - School Portal Database

-- Create database
CREATE DATABASE IF NOT EXISTS icaseek;
USE icaseek;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  middle_name VARCHAR(100),
  role ENUM('student', 'teacher', 'admin') NOT NULL,
  student_id VARCHAR(20) UNIQUE,
  employee_id VARCHAR(20) UNIQUE,
  phone VARCHAR(20),
  address TEXT,
  date_of_birth DATE,
  gender ENUM('male', 'female', 'other'),
  profile_picture VARCHAR(255),
  is_active BOOLEAN DEFAULT TRUE,
  email_verified BOOLEAN DEFAULT FALSE,
  last_login TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_role (role),
  INDEX idx_student_id (student_id),
  INDEX idx_employee_id (employee_id)
);

-- Courses table
CREATE TABLE IF NOT EXISTS courses (
  id INT PRIMARY KEY AUTO_INCREMENT,
  course_code VARCHAR(20) UNIQUE NOT NULL,
  course_name VARCHAR(255) NOT NULL,
  description TEXT,
  credits INT NOT NULL,
  department VARCHAR(100),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Enrollments table
CREATE TABLE IF NOT EXISTS enrollments (
  id INT PRIMARY KEY AUTO_INCREMENT,
  student_id INT NOT NULL,
  course_id INT NOT NULL,
  teacher_id INT,
  semester VARCHAR(20) NOT NULL,
  academic_year VARCHAR(20) NOT NULL,
  status ENUM('enrolled', 'dropped', 'completed') DEFAULT 'enrolled',
  grade DECIMAL(3,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE KEY unique_enrollment (student_id, course_id, semester, academic_year)
);

-- Permits table
CREATE TABLE IF NOT EXISTS permits (
  id INT PRIMARY KEY AUTO_INCREMENT,
  student_id INT NOT NULL,
  permit_type ENUM('exam_permit', 'clearance', 'enrollment_form', 'transcript', 'certificate') NOT NULL,
  purpose TEXT,
  status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  processed_at TIMESTAMP NULL,
  processed_by INT NULL,
  notes TEXT,
  file_path VARCHAR(255),
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (processed_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_student_id (student_id),
  INDEX idx_status (status),
  INDEX idx_permit_type (permit_type)
);

-- Appointments table
CREATE TABLE IF NOT EXISTS appointments (
  id INT PRIMARY KEY AUTO_INCREMENT,
  student_id INT NOT NULL,
  teacher_id INT NOT NULL,
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  purpose TEXT NOT NULL,
  status ENUM('pending', 'approved', 'rejected', 'completed', 'cancelled') DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_student_id (student_id),
  INDEX idx_teacher_id (teacher_id),
  INDEX idx_appointment_date (appointment_date),
  INDEX idx_status (status)
);

-- Announcements table
CREATE TABLE IF NOT EXISTS announcements (
  id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  author_id INT NOT NULL,
  target_audience ENUM('all', 'students', 'teachers', 'admin') DEFAULT 'all',
  priority ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium',
  is_active BOOLEAN DEFAULT TRUE,
  published_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_target_audience (target_audience),
  INDEX idx_priority (priority),
  INDEX idx_published_at (published_at)
);

-- Chatbot messages table
CREATE TABLE IF NOT EXISTS chatbot_messages (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NULL,
  session_id VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  response TEXT NOT NULL,
  intent VARCHAR(100),
  confidence DECIMAL(3,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_user_id (user_id),
  INDEX idx_session_id (session_id),
  INDEX idx_created_at (created_at)
);

-- Chatbot responses table
CREATE TABLE IF NOT EXISTS chatbot_responses (
  id INT PRIMARY KEY AUTO_INCREMENT,
  keyword VARCHAR(255) NOT NULL,
  response TEXT NOT NULL,
  intent VARCHAR(100) NOT NULL,
  priority INT DEFAULT 1,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_keyword (keyword),
  INDEX idx_intent (intent),
  INDEX idx_priority (priority)
);

-- Audit logs table
CREATE TABLE IF NOT EXISTS audit_logs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NULL,
  action VARCHAR(100) NOT NULL,
  resource VARCHAR(100) NOT NULL,
  resource_id INT NULL,
  details JSON,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_user_id (user_id),
  INDEX idx_action (action),
  INDEX idx_resource (resource),
  INDEX idx_created_at (created_at)
);

-- Insert sample courses
INSERT INTO courses (course_code, course_name, description, credits, department) VALUES
('CS101', 'Data Structures', 'Introduction to data structures and algorithms', 3, 'Computer Science'),
('CS102', 'Database Systems', 'Database design and management', 3, 'Computer Science'),
('CS103', 'Web Development', 'Frontend and backend web development', 3, 'Computer Science'),
('CS104', 'Software Engineering', 'Software development methodologies', 3, 'Computer Science'),
('MATH101', 'Calculus I', 'Differential and integral calculus', 4, 'Mathematics'),
('ENG101', 'English Composition', 'Academic writing and communication', 3, 'English'),
('PHYS101', 'Physics I', 'Mechanics and thermodynamics', 4, 'Physics'),
('CHEM101', 'Chemistry I', 'General chemistry principles', 4, 'Chemistry');

-- Insert default admin user (password: admin123)
INSERT INTO users (email, password, first_name, last_name, role, employee_id, is_active) VALUES
('admin@icas.edu.ph', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8Kz8Kz2', 'System', 'Administrator', 'admin', 'ADMIN001', TRUE);

-- Insert sample teacher
INSERT INTO users (email, password, first_name, last_name, role, employee_id, is_active) VALUES
('teacher@icas.edu.ph', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8Kz8Kz2', 'John', 'Smith', 'teacher', 'TCH001', TRUE);

-- Insert sample student
INSERT INTO users (email, password, first_name, last_name, role, student_id, is_active) VALUES
('student@icas.edu.ph', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J/8Kz8Kz2', 'Jane', 'Doe', 'student', 'STU001', TRUE);

-- Insert sample enrollments
INSERT INTO enrollments (student_id, course_id, teacher_id, semester, academic_year, status, grade) VALUES
(3, 1, 2, '1st Semester', '2024-2025', 'enrolled', 3.75),
(3, 2, 2, '1st Semester', '2024-2025', 'enrolled', 3.50),
(3, 3, 2, '1st Semester', '2024-2025', 'enrolled', 3.25);

-- Insert sample announcements
INSERT INTO announcements (title, content, author_id, target_audience, priority) VALUES
('Welcome to ICASeek', 'Welcome to the new ICASeek school portal. This system will help streamline your academic experience.', 1, 'all', 'high'),
('Midterm Exam Schedule', 'Midterm examinations will be held from March 15-20, 2024. Please check your individual schedules.', 1, 'students', 'urgent'),
('Library Extended Hours', 'The library will have extended hours during exam week. Open until 10 PM Monday to Friday.', 2, 'students', 'medium');

-- Insert default chatbot responses
INSERT INTO chatbot_responses (keyword, response, intent, priority) VALUES
('tuition, fee, payment, cost', 'For tuition and fee inquiries, please visit the Registrar\'s Office or check your student portal. You can also contact the Finance Office at (02) 123-4567.', 'tuition_inquiry', 1),
('schedule, class, time, timetable', 'Your class schedule is available in your student dashboard. For schedule changes or conflicts, please contact the Registrar\'s Office.', 'schedule_inquiry', 1),
('grade, grades, result, score, mark', 'Your grades are posted in your student portal. If you have concerns about your grades, please contact your instructor or the Registrar\'s Office.', 'grade_inquiry', 1),
('permit, exam permit, clearance, document', 'You can request permits and documents through the "Document Requests" section in your dashboard. Processing time is 3-5 business days.', 'document_request', 1),
('appointment, meeting, consultation', 'You can book appointments with faculty or administrative staff through the "Appointments" section in your dashboard.', 'appointment_booking', 1),
('enrollment, enroll, registration, register', 'For enrollment inquiries, please visit the Registrar\'s Office or check the enrollment schedule posted in announcements.', 'enrollment_inquiry', 1),
('library, book, borrow, research', 'The library is open Monday to Friday, 8:00 AM to 6:00 PM. You can access online resources through the library portal.', 'library_inquiry', 1),
('canteen, food, lunch, snack', 'The school canteen is open Monday to Friday, 7:00 AM to 5:00 PM. Various food options are available at affordable prices.', 'canteen_inquiry', 1),
('parking, vehicle, car, motorcycle', 'Student parking is available at the designated area. Please secure a parking permit from the Security Office.', 'parking_inquiry', 1),
('wifi, internet, connection, network', 'Free WiFi is available throughout the campus. Connect to "ICAS-Student" network using your student credentials.', 'wifi_inquiry', 1),
('hello, hi, good morning, good afternoon, good evening', 'Hello! I\'m the ICASeek assistant. How can I help you today? You can ask about tuition, schedules, grades, permits, or any school-related matter.', 'greeting', 1),
('help, assistance, support', 'I\'m here to help! You can ask me about: tuition and fees, class schedules, grades, document requests, appointments, enrollment, library services, and more. What would you like to know?', 'help_request', 1),
('thank, thanks, appreciate', 'You\'re welcome! Is there anything else I can help you with?', 'gratitude', 1),
('bye, goodbye, see you, farewell', 'Goodbye! Have a great day and don\'t hesitate to ask if you need any assistance.', 'farewell', 1);

-- Create indexes for better performance
CREATE INDEX idx_users_role_active ON users(role, is_active);
CREATE INDEX idx_enrollments_student_semester ON enrollments(student_id, semester, academic_year);
CREATE INDEX idx_permits_student_status ON permits(student_id, status);
CREATE INDEX idx_appointments_teacher_date ON appointments(teacher_id, appointment_date);
CREATE INDEX idx_announcements_active_priority ON announcements(is_active, priority, published_at);
CREATE INDEX idx_chatbot_messages_session_created ON chatbot_messages(session_id, created_at);
CREATE INDEX idx_audit_logs_user_created ON audit_logs(user_id, created_at);
