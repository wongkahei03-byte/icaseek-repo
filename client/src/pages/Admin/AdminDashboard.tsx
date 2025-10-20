import React from 'react';
import { useQuery } from 'react-query';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { adminEndpoints } from '../../services/api';
import { 
  Users, 
  FileText, 
  Calendar, 
  Bell,
  UserPlus,
  TrendingUp,
  Activity,
  Settings,
  Eye,
  CheckCircle,
  AlertCircle,
  Clock
} from 'lucide-react';

const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Fetch dashboard data
  const { data: dashboardData, isLoading: dashboardLoading } = useQuery(
    'adminDashboard',
    adminEndpoints.getDashboard
  );

  // Fetch analytics data
  const { data: analyticsData, isLoading: analyticsLoading } = useQuery(
    'adminAnalytics',
    adminEndpoints.getAnalytics
  );

  const userStats = dashboardData?.data?.userStats || [];
  const permitStats = dashboardData?.data?.permitStats || [];
  const appointmentStats = dashboardData?.data?.appointmentStats || [];
  const recentActivity = dashboardData?.data?.recentActivity || [];

  // Calculate totals
  const totalUsers = userStats.reduce((sum: number, stat: any) => sum + stat.count, 0);
  const activeUsers = userStats.reduce((sum: number, stat: any) => sum + stat.active_count, 0);
  const pendingPermits = permitStats.find((stat: any) => stat.status === 'pending')?.count || 0;
  const pendingAppointments = appointmentStats.find((stat: any) => stat.status === 'pending')?.count || 0;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'user_registration':
        return <UserPlus className="h-4 w-4 text-blue-500" />;
      case 'permit_request':
        return <FileText className="h-4 w-4 text-green-500" />;
      case 'appointment_booking':
        return <Calendar className="h-4 w-4 text-purple-500" />;
      default:
        return <Activity className="h-4 w-4 text-gray-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="mt-2 text-gray-600">
            Welcome back, {user?.firstName} {user?.lastName}
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 bg-blue-100 rounded-lg">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Users</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {dashboardLoading ? '...' : totalUsers}
                </p>
                <p className="text-xs text-green-600">
                  {dashboardLoading ? '' : `${activeUsers} active`}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 bg-green-100 rounded-lg">
                <FileText className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Pending Permits</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {dashboardLoading ? '...' : pendingPermits}
                </p>
                <p className="text-xs text-gray-500">
                  {dashboardLoading ? '' : `${permitStats.reduce((sum: any, stat: any) => sum + stat.count, 0)} total`}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 bg-yellow-100 rounded-lg">
                <Calendar className="h-6 w-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Pending Appointments</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {dashboardLoading ? '...' : pendingAppointments}
                </p>
                <p className="text-xs text-gray-500">
                  {dashboardLoading ? '' : `${appointmentStats.reduce((sum: any, stat: any) => sum + stat.count, 0)} total`}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-3 bg-purple-100 rounded-lg">
                <Bell className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">System Health</p>
                <p className="text-2xl font-semibold text-green-600">Good</p>
                <p className="text-xs text-green-600">All systems operational</p>
              </div>
            </div>
          </div>
        </div>

        {/* User Statistics */}
        <div className="mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">User Statistics</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {userStats.map((stat: any) => (
                <div key={stat.role} className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-center mb-2">
                    {stat.role === 'student' && <Users className="h-5 w-5 text-blue-500" />}
                    {stat.role === 'teacher' && <Users className="h-5 w-5 text-green-500" />}
                    {stat.role === 'admin' && <Users className="h-5 w-5 text-purple-500" />}
                  </div>
                  <p className="text-2xl font-semibold text-gray-900">{stat.count}</p>
                  <p className="text-sm text-gray-600 capitalize">{stat.role}s</p>
                  <p className="text-xs text-green-600">{stat.active_count} active</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <button 
                onClick={() => navigate('/admin/users')}
                className="flex items-center justify-center p-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Users className="h-5 w-5 mr-2" />
                Manage Users
              </button>
              <button 
                onClick={() => navigate('/permits')}
                className="flex items-center justify-center p-4 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <FileText className="h-5 w-5 mr-2" />
                Review Permits
              </button>
              <button 
                onClick={() => navigate('/announcements')}
                className="flex items-center justify-center p-4 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                <Bell className="h-5 w-5 mr-2" />
                Create Announcement
              </button>
              <button 
                onClick={() => navigate('/admin/settings')}
                className="flex items-center justify-center p-4 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors"
              >
                <Settings className="h-5 w-5 mr-2" />
                System Settings
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Activity */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Recent Activity</h3>
            </div>
            <div className="p-6">
              {dashboardLoading ? (
                <div className="flex justify-center py-8">
                  <div className="loading-spinner h-8 w-8"></div>
                </div>
              ) : recentActivity.length === 0 ? (
                <div className="text-center py-8">
                  <Activity className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500">No recent activity</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentActivity.map((activity: any, index: number) => (
                    <div key={index} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                      <div className="flex-shrink-0">
                        {getActivityIcon(activity.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-900">{activity.description}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {formatDate(activity.timestamp)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* System Overview */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">System Overview</h3>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="h-5 w-5 text-green-500" />
                    <span className="text-sm font-medium text-gray-900">Database</span>
                  </div>
                  <span className="text-sm text-green-600">Connected</span>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="h-5 w-5 text-green-500" />
                    <span className="text-sm font-medium text-gray-900">API Services</span>
                  </div>
                  <span className="text-sm text-green-600">Running</span>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="h-5 w-5 text-green-500" />
                    <span className="text-sm font-medium text-gray-900">Chatbot</span>
                  </div>
                  <span className="text-sm text-green-600">Active</span>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="h-5 w-5 text-blue-500" />
                    <span className="text-sm font-medium text-gray-900">Performance</span>
                  </div>
                  <span className="text-sm text-blue-600">Excellent</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;

