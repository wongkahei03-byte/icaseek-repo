import React from 'react';
import { useQuery } from 'react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { studentEndpoints, announcementEndpoints } from '../../services/api';
import { 
  BookOpen, 
  Calendar, 
  FileText, 
  Clock, 
  TrendingUp,
  Bell,
  CheckCircle,
  AlertCircle,
  Eye,
  User,
  MapPin
} from 'lucide-react';

const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Fetch dashboard data
  const { data: dashboardData, isLoading: dashboardLoading } = useQuery(
    'studentDashboard',
    studentEndpoints.getDashboard
  );

  // Fetch recent grades
  const { data: gradesData, isLoading: gradesLoading } = useQuery(
    'studentGrades',
    () => studentEndpoints.getGrades({ limit: 5 })
  );

  // Fetch schedule
  const { data: scheduleData, isLoading: scheduleLoading } = useQuery(
    'studentSchedule',
    studentEndpoints.getSchedule
  );

  // Fetch recent announcements
  const { data: announcementsData, isLoading: announcementsLoading } = useQuery(
    'studentAnnouncements',
    () => announcementEndpoints.getAnnouncements({ limit: 3 })
  );

  const stats = dashboardData?.data?.stats || {
    currentGPA: 'N/A',
    totalCredits: 0,
    enrolledCourses: 0,
    pendingPermits: 0,
    upcomingAppointments: 0,
    unreadAnnouncements: 0,
  };

  const recentGrades = gradesData?.data?.grades || [];
  const upcomingSchedule = scheduleData?.data?.schedule || [];
  const recentAnnouncements = announcementsData?.data?.announcements || [];

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'high':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timeString: string) => {
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getGradeColor = (grade: number) => {
    if (grade >= 3.7) return 'text-green-600';
    if (grade >= 3.0) return 'text-blue-600';
    if (grade >= 2.0) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-primary-500 to-primary-600 rounded-lg p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">
          Welcome back, {user?.firstName}!
        </h1>
        <p className="text-primary-100">
          Here's what's happening with your academic journey at ICAS.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <TrendingUp className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Current GPA</p>
              <p className="text-2xl font-bold text-gray-900">
                {dashboardLoading ? '...' : stats.currentGPA}
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <BookOpen className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Enrolled Courses</p>
              <p className="text-2xl font-bold text-gray-900">
                {dashboardLoading ? '...' : stats.enrolledCourses}
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <FileText className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending Permits</p>
              <p className="text-2xl font-bold text-gray-900">
                {dashboardLoading ? '...' : stats.pendingPermits}
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Calendar className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Appointments</p>
              <p className="text-2xl font-bold text-gray-900">
                {dashboardLoading ? '...' : stats.upcomingAppointments}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Grades */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
              <CheckCircle className="h-5 w-5 mr-2 text-green-500" />
              Recent Grades
            </h3>
          </div>
          <div className="space-y-3">
            {gradesLoading ? (
              <div className="flex justify-center py-8">
                <div className="loading-spinner h-8 w-8"></div>
              </div>
            ) : recentGrades.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500">No grades available yet</p>
              </div>
            ) : (
              recentGrades.map((grade: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">{grade.course_name}</p>
                    <p className="text-sm text-gray-600">{grade.credits} credits</p>
                  </div>
                  <div className="text-right">
                    {grade.grade ? (
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        grade.grade >= 3.7 ? 'bg-green-100 text-green-800' :
                        grade.grade >= 3.0 ? 'bg-blue-100 text-blue-800' :
                        grade.grade >= 2.0 ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {grade.grade.toFixed(2)}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        Pending
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Today's Schedule */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
              <Clock className="h-5 w-5 mr-2 text-blue-500" />
              Today's Schedule
            </h3>
          </div>
          <div className="space-y-3">
            {scheduleLoading ? (
              <div className="flex justify-center py-8">
                <div className="loading-spinner h-8 w-8"></div>
              </div>
            ) : upcomingSchedule.length === 0 ? (
              <div className="text-center py-8">
                <Clock className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500">No classes scheduled for today</p>
              </div>
            ) : (
              upcomingSchedule.map((schedule: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">{schedule.course_name}</p>
                    <p className="text-sm text-gray-600">{schedule.room || 'TBA'} • {schedule.instructor}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">{schedule.time}</p>
                    <p className="text-xs text-gray-500">{schedule.day}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Announcements */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center">
            <Bell className="h-5 w-5 mr-2 text-orange-500" />
            Recent Announcements
          </h3>
        </div>
        <div className="space-y-3">
          {announcementsLoading ? (
            <div className="flex justify-center py-8">
              <div className="loading-spinner h-8 w-8"></div>
            </div>
          ) : recentAnnouncements.length === 0 ? (
            <div className="text-center py-8">
              <Bell className="h-12 w-12 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">No announcements available</p>
            </div>
          ) : (
            recentAnnouncements.map((announcement: any, index: number) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center">
                  <div className={`p-1 rounded-full mr-3 ${
                    announcement.priority === 'high' ? 'bg-red-100' :
                    announcement.priority === 'medium' ? 'bg-yellow-100' :
                    'bg-green-100'
                  }`}>
                    <AlertCircle className={`h-4 w-4 ${
                      announcement.priority === 'high' ? 'text-red-600' :
                      announcement.priority === 'medium' ? 'text-yellow-600' :
                      'text-green-600'
                    }`} />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{announcement.title}</p>
                    <p className="text-sm text-gray-600">{formatDate(announcement.created_at)}</p>
                  </div>
                </div>
                <span className={`badge ${
                  announcement.priority === 'high' ? 'badge-danger' :
                  announcement.priority === 'medium' ? 'badge-warning' :
                  'badge-success'
                }`}>
                  {announcement.priority}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-semibold text-gray-900">Quick Actions</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button 
            className="btn-primary flex items-center justify-center p-4"
            onClick={() => navigate('/permits')}
          >
            <FileText className="h-5 w-5 mr-2" />
            Request Permit
          </button>
          <button 
            className="btn-secondary flex items-center justify-center p-4"
            onClick={() => navigate('/appointments')}
          >
            <Calendar className="h-5 w-5 mr-2" />
            Book Appointment
          </button>
          <button 
            className="btn-secondary flex items-center justify-center p-4"
            onClick={() => navigate('/grades')}
          >
            <BookOpen className="h-5 w-5 mr-2" />
            View All Grades
          </button>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
