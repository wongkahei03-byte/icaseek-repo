import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { GraduationCap, Eye, EyeOff, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const Register: React.FC = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    middleName: '',
    role: 'student' as 'student' | 'teacher' | 'admin',
    studentId: '',
    employeeId: '',
    phone: '',
    address: '',
    dateOfBirth: '',
    gender: 'male' as 'male' | 'female' | 'other',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
    validateField(name, formData[name as keyof typeof formData]);
  };

  const validateField = (name: string, value: string) => {
    let error = '';
    
    switch (name) {
      case 'firstName':
        if (!value.trim()) error = 'First name is required';
        else if (value.trim().length < 2) error = 'First name must be at least 2 characters';
        break;
      case 'lastName':
        if (!value.trim()) error = 'Last name is required';
        else if (value.trim().length < 2) error = 'Last name must be at least 2 characters';
        break;
      case 'email':
        if (!value.trim()) error = 'Email is required';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) error = 'Please enter a valid email address';
        else if ((formData.role === 'student' || formData.role === 'teacher') && !value.endsWith('@icas.edu.ph')) {
          error = 'Students and teachers must use ICAS email addresses (@icas.edu.ph)';
        }
        break;
      case 'password':
        if (!value) error = 'Password is required';
        else if (value.length < 8) error = 'Password must be at least 8 characters long';
        else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(value)) {
          error = 'Password must contain at least one uppercase letter, one lowercase letter, and one number';
        }
        break;
      case 'confirmPassword':
        if (!value) error = 'Please confirm your password';
        else if (value !== formData.password) error = 'Passwords do not match';
        break;
      case 'studentId':
        if (formData.role === 'student' && !value.trim()) error = 'Student ID is required';
        break;
      case 'employeeId':
        if ((formData.role === 'teacher' || formData.role === 'admin') && !value.trim()) error = 'Employee ID is required';
        break;
    }
    
    setErrors(prev => ({ ...prev, [name]: error }));
    return !error;
  };

  const validateForm = () => {
    const fieldsToValidate = ['firstName', 'lastName', 'email', 'password', 'confirmPassword'];
    if (formData.role === 'student') fieldsToValidate.push('studentId');
    if (formData.role === 'teacher' || formData.role === 'admin') fieldsToValidate.push('employeeId');
    
    let isValid = true;
    fieldsToValidate.forEach(field => {
      if (!validateField(field, formData[field as keyof typeof formData])) {
        isValid = false;
      }
    });
    
    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});

    // Validate all fields
    if (!validateForm()) {
      setIsLoading(false);
      toast.error('Please fix the errors below');
      return;
    }

    try {
      // Prepare data for API (remove confirmPassword)
      const { confirmPassword, ...registrationData } = formData;
      
      await register(registrationData);
      toast.success('Registration successful! Please login with your credentials.');
      navigate('/login');
    } catch (error: any) {
      console.error('Registration error:', error);
      // Error is handled in the auth context, but we can add additional handling here
      if (error.response?.data?.errors) {
        const apiErrors = error.response.data.errors;
        const fieldErrors: Record<string, string> = {};
        apiErrors.forEach((err: any) => {
          fieldErrors[err.field] = err.message;
        });
        setErrors(fieldErrors);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const renderInput = (
    name: string,
    label: string,
    type: string = 'text',
    placeholder: string = '',
    required: boolean = false,
    autoComplete?: string
  ) => {
    const hasError = touched[name] && errors[name];
    const isValid = touched[name] && !errors[name] && formData[name as keyof typeof formData];
    
    return (
      <div>
        <label htmlFor={name} className="block text-sm font-medium text-gray-700">
          {label} {required && '*'}
        </label>
        <div className="mt-1 relative">
          <input
            id={name}
            name={name}
            type={type}
            value={formData[name as keyof typeof formData]}
            onChange={handleChange}
            onBlur={handleBlur}
            autoComplete={autoComplete}
            required={required}
            className={`input-field pr-10 ${
              hasError 
                ? 'border-red-300 focus:border-red-500 focus:ring-red-500' 
                : isValid 
                ? 'border-green-300 focus:border-green-500 focus:ring-green-500'
                : ''
            }`}
            placeholder={placeholder}
          />
          {hasError && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
              <AlertCircle className="h-5 w-5 text-red-400" />
            </div>
          )}
          {isValid && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
              <CheckCircle className="h-5 w-5 text-green-400" />
            </div>
          )}
        </div>
        {hasError && (
          <p className="mt-1 text-sm text-red-600 flex items-center">
            <AlertCircle className="h-4 w-4 mr-1" />
            {errors[name]}
          </p>
        )}
      </div>
    );
  };

  const renderPasswordInput = (name: string, label: string, placeholder: string) => {
    const hasError = touched[name] && errors[name];
    const isValid = touched[name] && !errors[name] && formData[name as keyof typeof formData];
    const isPasswordField = name === 'password';
    const currentShowPassword = isPasswordField ? showPassword : showConfirmPassword;
    const currentSetShowPassword = isPasswordField ? setShowPassword : setShowConfirmPassword;
    
    return (
      <div>
        <label htmlFor={name} className="block text-sm font-medium text-gray-700">
          {label} *
        </label>
        <div className="mt-1 relative">
          <input
            id={name}
            name={name}
            type={currentShowPassword ? 'text' : 'password'}
            value={formData[name as keyof typeof formData]}
            onChange={handleChange}
            onBlur={handleBlur}
            autoComplete="new-password"
            required
            className={`input-field pr-20 ${
              hasError 
                ? 'border-red-300 focus:border-red-500 focus:ring-red-500' 
                : isValid 
                ? 'border-green-300 focus:border-green-500 focus:ring-green-500'
                : ''
            }`}
            placeholder={placeholder}
          />
          <div className="absolute inset-y-0 right-0 flex items-center">
            {hasError && (
              <AlertCircle className="h-5 w-5 text-red-400 mr-2" />
            )}
            {isValid && (
              <CheckCircle className="h-5 w-5 text-green-400 mr-2" />
            )}
            <button
              type="button"
              className="pr-3 flex items-center"
              onClick={() => currentSetShowPassword(!currentShowPassword)}
            >
              {currentShowPassword ? (
                <EyeOff className="h-5 w-5 text-gray-400" />
              ) : (
                <Eye className="h-5 w-5 text-gray-400" />
              )}
            </button>
          </div>
        </div>
        {hasError && (
          <p className="mt-1 text-sm text-red-600 flex items-center">
            <AlertCircle className="h-4 w-4 mr-1" />
            {errors[name]}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-accent-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl w-full space-y-8">
        {/* Logo and Header */}
        <div className="text-center">
          <div className="mx-auto h-16 w-16 bg-primary-500 rounded-full flex items-center justify-center">
            <GraduationCap className="h-8 w-8 text-white" />
          </div>
          <h2 className="mt-6 text-3xl font-bold text-gray-900">
            Join ICASeek
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Create your account to access the school portal
          </p>
        </div>

        {/* Registration Form */}
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* First Name */}
            {renderInput('firstName', 'First Name', 'text', 'Enter your first name', true)}

            {/* Last Name */}
            {renderInput('lastName', 'Last Name', 'text', 'Enter your last name', true)}

            {/* Middle Name */}
            {renderInput('middleName', 'Middle Name', 'text', 'Enter your middle name')}

            {/* Role */}
            <div>
              <label htmlFor="role" className="block text-sm font-medium text-gray-700">
                Role *
              </label>
              <select
                id="role"
                name="role"
                required
                value={formData.role}
                onChange={handleChange}
                className="input-field mt-1"
              >
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
                <option value="admin">Administrator</option>
              </select>
            </div>

            {/* Email */}
            <div className="md:col-span-2">
              {renderInput('email', 'Email Address', 'email', 'Enter your ICAS email', true, 'email')}
            </div>

            {/* Student ID / Employee ID */}
            {formData.role === 'student' && (
              renderInput('studentId', 'Student ID', 'text', 'Enter your student ID', true)
            )}

            {(formData.role === 'teacher' || formData.role === 'admin') && (
              renderInput('employeeId', 'Employee ID', 'text', 'Enter your employee ID', true)
            )}

            {/* Phone */}
            {renderInput('phone', 'Phone Number', 'tel', 'Enter your phone number')}

            {/* Date of Birth */}
            {renderInput('dateOfBirth', 'Date of Birth', 'date')}

            {/* Gender */}
            <div>
              <label htmlFor="gender" className="block text-sm font-medium text-gray-700">
                Gender
              </label>
              <select
                id="gender"
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="input-field mt-1"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>

            {/* Address */}
            <div className="md:col-span-2">
              <label htmlFor="address" className="block text-sm font-medium text-gray-700">
                Address
              </label>
              <textarea
                id="address"
                name="address"
                rows={3}
                value={formData.address}
                onChange={handleChange}
                onBlur={handleBlur}
                className="input-field mt-1"
                placeholder="Enter your address"
              />
            </div>

            {/* Password */}
            {renderPasswordInput('password', 'Password', 'Enter your password')}

            {/* Confirm Password */}
            {renderPasswordInput('confirmPassword', 'Confirm Password', 'Confirm your password')}
          </div>

          {/* Submit Button */}
          <div>
            <button
              type="submit"
              disabled={isLoading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                'Create Account'
              )}
            </button>
          </div>

          {/* Login Link */}
          <div className="text-center">
            <p className="text-sm text-gray-600">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-medium text-primary-600 hover:text-primary-500"
              >
                Sign in here
              </Link>
            </p>
          </div>
        </form>

        {/* Additional Info */}
        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800">
                Registration Requirements
              </h3>
              <div className="mt-2 text-sm text-blue-700">
                <ul className="list-disc list-inside space-y-1">
                  <li>Students and teachers must use ICAS email addresses (@icas.edu.ph)</li>
                  <li>Password must be at least 8 characters long</li>
                  <li>All required fields must be completed</li>
                  <li>Your account will be verified before activation</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
