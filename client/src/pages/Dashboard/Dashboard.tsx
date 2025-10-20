import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import StudentDashboard from '../Student/StudentDashboard';
import TeacherDashboard from '../Teacher/TeacherDashboard';
import AdminDashboard from '../Admin/AdminDashboard';

const Dashboard: React.FC = () => {
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="loading-spinner h-8 w-8"></div>
      </div>
    );
  }

  // Render role-specific dashboard
  switch (user.role) {
    case 'student':
      return <StudentDashboard />;
    case 'teacher':
      return <TeacherDashboard />;
    case 'admin':
      return <AdminDashboard />;
    default:
      return (
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Welcome to ICASeek
          </h2>
          <p className="text-gray-600">
            Your role is not properly configured. Please contact the administrator.
          </p>
        </div>
      );
  }
};

export default Dashboard;
