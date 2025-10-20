import toast from 'react-hot-toast';

export interface ApiError {
  message: string;
  status?: number;
  code?: string;
  details?: any;
}

export const handleApiError = (error: any): ApiError => {
  let apiError: ApiError = {
    message: 'An unexpected error occurred',
  };

  if (error.response) {
    // Server responded with error status
    const { status, data } = error.response;
    apiError.status = status;
    apiError.message = data?.message || data?.error || `Server error (${status})`;
    apiError.details = data;
  } else if (error.request) {
    // Request was made but no response received
    apiError.message = 'Network error. Please check your connection.';
    apiError.code = 'NETWORK_ERROR';
  } else {
    // Something else happened
    apiError.message = error.message || 'An unexpected error occurred';
    apiError.code = 'UNKNOWN_ERROR';
  }

  return apiError;
};

export const showErrorToast = (error: any, customMessage?: string) => {
  const apiError = handleApiError(error);
  const message = customMessage || apiError.message;
  
  toast.error(message, {
    duration: 5000,
    position: 'top-right',
  });
};

export const showSuccessToast = (message: string) => {
  toast.success(message, {
    duration: 3000,
    position: 'top-right',
  });
};

export const showInfoToast = (message: string) => {
  toast(message, {
    duration: 4000,
    position: 'top-right',
    icon: 'ℹ️',
  });
};

export const showWarningToast = (message: string) => {
  toast(message, {
    duration: 4000,
    position: 'top-right',
    icon: '⚠️',
  });
};

// Validation error handler
export const handleValidationError = (error: any) => {
  if (error.response?.data?.errors) {
    const errors = error.response.data.errors;
    const firstError = errors[Object.keys(errors)[0]];
    return Array.isArray(firstError) ? firstError[0] : firstError;
  }
  return error.response?.data?.message || 'Validation failed';
};

// Network error handler
export const isNetworkError = (error: any): boolean => {
  return !error.response && error.request;
};

// Authentication error handler
export const isAuthError = (error: any): boolean => {
  return error.response?.status === 401;
};

// Permission error handler
export const isPermissionError = (error: any): boolean => {
  return error.response?.status === 403;
};

// Server error handler
export const isServerError = (error: any): boolean => {
  return error.response?.status >= 500;
};

// Retry logic for failed requests
export const shouldRetry = (error: any, retryCount: number): boolean => {
  if (retryCount >= 3) return false;
  if (isAuthError(error)) return false;
  if (isPermissionError(error)) return false;
  if (isNetworkError(error)) return true;
  if (isServerError(error)) return true;
  return false;
};

// Error logging
export const logError = (error: any, context?: string) => {
  const timestamp = new Date().toISOString();
  const errorInfo = {
    timestamp,
    context,
    error: error.message,
    stack: error.stack,
    url: window.location.href,
    userAgent: navigator.userAgent,
  };

  console.error('Application Error:', errorInfo);
  
  // In production, you might want to send this to an error tracking service
  if (process.env.NODE_ENV === 'production') {
    // Example: send to error tracking service
    // errorTrackingService.captureException(error, { extra: errorInfo });
  }
};

// Global error handler for unhandled promise rejections
export const setupGlobalErrorHandling = () => {
  window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
    logError(event.reason, 'Unhandled Promise Rejection');
    
    // Prevent the default browser behavior
    event.preventDefault();
  });

  window.addEventListener('error', (event) => {
    console.error('Global error:', event.error);
    logError(event.error, 'Global Error');
  });
};

export default {
  handleApiError,
  showErrorToast,
  showSuccessToast,
  showInfoToast,
  showWarningToast,
  handleValidationError,
  isNetworkError,
  isAuthError,
  isPermissionError,
  isServerError,
  shouldRetry,
  logError,
  setupGlobalErrorHandling,
};
