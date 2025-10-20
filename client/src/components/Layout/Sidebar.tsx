import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  Home,
  User,
  FileText,
  Calendar,
  Megaphone,
  MessageCircle,
  Users,
  Settings,
  BarChart3,
  GraduationCap,
  BookOpen,
  X,
  LogOut,
} from 'lucide-react';


interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getNavigationItems = () => {
    const baseItems = [
      { name: 'Dashboard', href: '/dashboard', icon: Home },
      { name: 'Profile', href: '/profile', icon: User },
      { name: 'Permits', href: '/permits', icon: FileText },
      { name: 'Appointments', href: '/appointments', icon: Calendar },
      { name: 'Announcements', href: '/announcements', icon: Megaphone },
      { name: 'Chatbot', href: '/chatbot', icon: MessageCircle },
    ];

    if (user?.role === 'student') {
      return [
        ...baseItems,
        { name: 'My Grades', href: '/student/grades', icon: BookOpen },
        { name: 'My Schedule', href: '/student/schedule', icon: Calendar },
      ];
    }

    if (user?.role === 'teacher') {
      return [
        ...baseItems,
        { name: 'My Students', href: '/teacher/students', icon: Users },
        { name: 'My Appointments', href: '/teacher/appointments', icon: Calendar },
        { name: 'Permit Requests', href: '/teacher/permits', icon: FileText },
        { name: 'Create Announcement', href: '/teacher/announcements', icon: Megaphone },
      ];
    }

    if (user?.role === 'admin') {
      return [
        ...baseItems,
        { name: 'User Management', href: '/admin/users', icon: Users },
        { name: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
        { name: 'System Settings', href: '/admin/settings', icon: Settings },
        { name: 'Chatbot Management', href: '/admin/chatbot', icon: MessageCircle },
      ];
    }

    return baseItems;
  };

  const navigationItems = getNavigationItems();

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-20 bg-black bg-opacity-30 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-gray-200 shadow-sm 
          flex flex-col h-full transform transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0 lg:static lg:inset-0
        `}
        aria-label="Sidebar"
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <GraduationCap className="h-8 w-8 text-primary-600" />
            <div>
              <span className="text-lg font-bold text-primary-700 block">ICASeek</span>
              <span className="text-xs text-gray-500">School Portal</span>
            </div>
          </div>
          <button
            className="lg:hidden p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
            onClick={onClose}
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* User Info */}
        <div className="flex flex-col items-center py-6 border-b border-gray-200">
          <div className="h-16 w-16 bg-primary-100 rounded-full flex items-center justify-center mb-2">
            <span className="text-2xl font-bold text-primary-700">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </span>
          </div>
          <p className="text-lg font-semibold text-gray-900">
            {user?.firstName} {user?.lastName}
          </p>
          <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
          {navigationItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.href}
              className={({ isActive }) =>
                `group flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-colors
                ${isActive ? 'bg-primary-100 text-primary-700' : 'text-gray-700 hover:bg-gray-100'}`
              }
              onClick={onClose}
            >
              <item.icon className="mr-3 h-5 w-5 text-primary-500 group-hover:text-primary-600" />
              {item.name}
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div className="px-4 py-4 border-t border-gray-200">
          <button
            onClick={handleLogout}
            className="flex items-center w-full px-4 py-2 text-sm font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
          >
            <LogOut className="mr-3 h-5 w-5" />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
