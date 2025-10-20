# ICASeek - School Portal with Chatbot Integration

A comprehensive web-based school portal for Infotech College of Arts and Sciences (ICAS) - Antipolo Branch, featuring an integrated AI chatbot for streamlined student services and administrative tasks.

## 🎯 Goals

- Modernize manual, paper-based workflows
- Automate services like permits, appointments, and document requests
- Provide 24/7 student assistance via chatbot
- Reduce administrative workload and improve service delivery
- Ensure compliance with Data Privacy Act of 2012 and ISO/IEC 25010 quality standards

## 🚀 Features

### For Students
- Registration/login with ICAS-issued email
- Personalized dashboard (grades, announcements, schedules, requests)
- Digital document/permit requests
- Appointment booking with faculty/administrative offices
- Chatbot support for FAQs
- Real-time notifications and alerts

### For Teachers
- Dashboard for appointments, announcements, and student requests
- Manage and approve/reject permits
- Post announcements
- Generate/export reports

### For Administrators
- Admin dashboard with analytics and chatbot stats
- Manage user accounts (students, teachers)
- Approve/override permits and documents
- Configure chatbot triggers and responses
- Post announcements and manage appointment scheduling
- Auto-generate ICAS emails

### Chatbot
- Keyword-based, pre-defined responses for FAQs
- Trigger phrases to guide users to correct services
- Redirect to departments/forms when needed
- Limited to school-related queries

## 🧭 System Navigation Guide

### Getting Started

#### 1. **Accessing the System**
- Open your web browser and navigate to the ICASeek portal
- The system will redirect you to the login page if you're not authenticated

#### 2. **User Registration & Login**
- **New Users**: Click "Register" to create an account with your ICAS email
- **Existing Users**: Enter your credentials on the login page
- **Role Selection**: Choose your role (Student, Teacher, or Admin) during registration

### 🎓 Student Navigation

#### **Main Dashboard**
- **Location**: `/dashboard` (default landing page)
- **Features**:
  - Quick stats overview (permits, appointments, announcements)
  - Recent activity feed
  - Quick action buttons

#### **Key Sections for Students**:

1. **Profile Management** (`/profile`)
   - Update personal information
   - Change password
   - View account details

2. **Permit Requests** (`/permits`)
   - Submit new permit applications
   - Track permit status (Pending, Approved, Rejected)
   - View permit history
   - Download approved permits

3. **Appointments** (`/appointments`)
   - Schedule meetings with faculty/administrative staff
   - View upcoming appointments
   - Cancel or reschedule appointments
   - Filter by status (Scheduled, Completed, Cancelled)

4. **Announcements** (`/announcements`)
   - View school announcements
   - Filter by priority (High, Medium, Low)
   - Mark announcements as read/unread

5. **Chatbot Assistant** (`/chatbot`)
   - Get instant help with common questions
   - Quick help buttons for common tasks
   - Contact support directly

#### **Student-Specific Routes**:
- **Student Dashboard**: `/student/*` - Specialized student interface

### 👨‍🏫 Teacher Navigation

#### **Teacher Dashboard**
- **Location**: `/teacher/*` or main dashboard with teacher role
- **Features**:
  - Student management overview
  - Pending permit reviews
  - Appointment calendar
  - Quick action buttons

#### **Key Sections for Teachers**:

1. **Student Management**
   - View assigned students
   - Access student profiles
   - Review student requests

2. **Permit Management**
   - Review pending permit requests
   - Approve or reject permits
   - Add comments to decisions
   - View permit history

3. **Appointment Management**
   - View scheduled appointments
   - Manage availability
   - Reschedule meetings

4. **Announcements**
   - Create new announcements
   - Manage existing announcements
   - Set priority levels

### 👨‍💼 Administrator Navigation

#### **Admin Dashboard**
- **Location**: `/admin/*` or main dashboard with admin role
- **Features**:
  - System analytics and statistics
  - User management tools
  - System configuration
  - Comprehensive oversight

#### **Key Sections for Administrators**:

1. **User Management**
   - Create/edit user accounts
   - Manage user roles and permissions
   - View user activity logs
   - Handle account issues

2. **System Administration**
   - Configure system settings
   - Manage chatbot responses
   - System health monitoring
   - Database management

3. **Reports & Analytics**
   - Generate system reports
   - View usage statistics
   - Export data for analysis

### 🤖 Chatbot Navigation

#### **Accessing the Chatbot**
- **Direct Access**: Navigate to `/chatbot`
- **Widget Access**: Use the chatbot widget (if available on other pages)

#### **Chatbot Features**:
- **Quick Help Buttons**: Pre-defined common questions
- **Real-time Messaging**: Type your questions directly
- **Context Awareness**: Remembers conversation context
- **Escalation**: Redirect to human support when needed

### 🔍 Navigation Tips

#### **Common Navigation Patterns**:
1. **Breadcrumb Navigation**: Use the breadcrumb trail to understand your current location
2. **Sidebar Menu**: Main navigation is always accessible via the sidebar
3. **Quick Actions**: Look for action buttons on dashboard cards
4. **Search Functionality**: Use search bars where available

#### **Role-Based Access**:
- **Students**: Limited to student-specific features
- **Teachers**: Access to student management and permit approval
- **Admins**: Full system access and administrative functions

#### **Mobile Navigation**:
- **Responsive Design**: All features work on mobile devices
- **Touch-Friendly**: Optimized for touch interactions
- **Collapsible Menu**: Mobile-friendly navigation menu

### 🚨 Troubleshooting Navigation

#### **Common Issues**:
1. **"Page Not Found"**: Check your URL and ensure you're logged in
2. **Access Denied**: Verify your user role has permission for the requested page
3. **Session Expired**: Re-login if you've been inactive for 10+ minutes
4. **Loading Issues**: Refresh the page or clear browser cache

#### **Getting Help**:
1. **Chatbot**: Use the integrated chatbot for instant help
2. **Support Contact**: Use the "Contact Support" button in the chatbot
3. **Documentation**: Refer to this README for detailed guidance

## 🛠️ Technical Stack

- **Frontend**: React.js, TypeScript, Tailwind CSS
- **Backend**: Node.js, Express.js
- **Database**: MySQL
- **Tools**: Figma (UI/UX), Visual Studio Code, XAMPP, Git/GitHub

## 📋 Prerequisites

- Node.js (v16 or higher)
- MySQL (v8.0 or higher)
- XAMPP (for local development)

## 🚀 Installation

1. **Clone the repository**:
```bash
git clone <repository-url>
cd ICASeek
```

2. **Install dependencies**:
```bash
npm run install-all
```

3. **Set up the database**:
   - Start XAMPP and MySQL
   - Import the database schema from `database/icaseek.sql`
   - Verify database connection in `server/config/database.js`

4. **Configure environment variables**:
   - Copy `server/.env.example` to `server/.env`
   - Update database credentials and other settings:
     ```env
     DB_HOST=localhost
     DB_USER=your_username
     DB_PASSWORD=your_password
     DB_NAME=icaseek
     JWT_SECRET=your_jwt_secret
     NODE_ENV=development
     ```

5. **Start the development server**:
```bash
npm run dev
```

6. **Access the application**:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - Health Check: http://localhost:5000/api/health

## 📋 Quick Reference

### **Common URLs**
- **Login**: `/login`
- **Register**: `/register`
- **Dashboard**: `/dashboard`
- **Profile**: `/profile`
- **Permits**: `/permits`
- **Appointments**: `/appointments`
- **Announcements**: `/announcements`
- **Chatbot**: `/chatbot`

### **Role-Specific URLs**
- **Student Dashboard**: `/student/*`
- **Teacher Dashboard**: `/teacher/*`
- **Admin Dashboard**: `/admin/*`

### **Default User Roles**
- **Student**: Limited access to student features
- **Teacher**: Can manage students and approve permits
- **Admin**: Full system access and user management

### **Navigation Shortcuts**
- **Ctrl/Cmd + K**: Quick search (if implemented)
- **Sidebar**: Always accessible for main navigation
- **Breadcrumbs**: Shows current page location
- **Back Button**: Browser back button works with routing

## 🎨 Design System

The application uses a green-based color scheme:
- Primary Green: #22c55e
- Light Green: #86efac
- Yellow Green: #a3e635
- Accent colors for better UX

## 🔒 Security Features

- Strong password encryption & hashing
- Role-based access control
- Automatic session timeout (10 minutes)
- Secure communications with encryption
- Audit logs for all actions
- Daily database backups

## 📊 Database Schema

The system includes the following main entities:
- Users (with role-based access)
- Admin, Teachers, Students
- Courses, Enrollments, Grades
- Permits, Chatbot Messages

## 🧪 Testing

- Unit Testing
- Integration Testing
- System Testing
- User Acceptance Testing (UAT)
- Security Testing (SQL injection, DoS, password reset)
- Compatibility Testing (cross-browser/device)

## 📈 Quality Standards

Compliant with ISO/IEC 25010 quality attributes:
- Functionality
- Usability
- Security
- Reliability
- Maintainability

## 🚀 Deployment

1. Build the application:
```bash
npm run build
```

2. Deploy to your preferred hosting platform
3. Configure production environment variables
4. Set up SSL certificates for secure communication

## 📞 Support

For technical support or questions, please contact the ICAS IT Department.

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.
