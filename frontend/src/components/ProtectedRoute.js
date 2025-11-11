import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, requiredRole }) => {
  const { currentUser, userRole } = useAuth();

  // Check if user is authenticated
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  // If specific role is required, check if it matches
  if (requiredRole && userRole !== requiredRole) {
    // Redirect to the appropriate dashboard based on actual role
    switch (userRole) {
      case 'student':
        return <Navigate to="/student/dashboard" replace />;
      case 'institute':
        return <Navigate to="/institute/dashboard" replace />;
      case 'company':
        return <Navigate to="/company/dashboard" replace />;
      case 'admin':
        return <Navigate to="/admin/dashboard" replace />;
      default:
        return <Navigate to="/login" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;