import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, userRole, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
      window.location.reload();
    } catch (error) {
      console.error('Logout failed:', error);
      navigate('/');
      window.location.reload();
    }
  };

  // Role-specific navigation links
  const getRoleSpecificLinks = () => {
    switch (userRole) {
      case 'student':
        return (
          <>
            <Link 
              className={`nav-link ${location.pathname === '/student/dashboard' ? 'active fw-bold' : ''}`}
              to="/student/dashboard"
            >
              Student Dashboard
            </Link>
            <Link 
              className={`nav-link ${location.pathname === '/student/applications' ? 'active fw-bold' : ''}`}
              to="/student/applications"
            >
              My Applications
            </Link>
            <Link 
              className={`nav-link ${location.pathname === '/student/jobs' ? 'active fw-bold' : ''}`}
              to="/student/jobs"
            >
              Job Opportunities
            </Link>
          </>
        );
      
      case 'institute':
        return (
          <>
            <Link 
              className={`nav-link ${location.pathname === '/institute/dashboard' ? 'active fw-bold' : ''}`}
              to="/institute/dashboard"
            >
              Institute Dashboard
            </Link>
            <Link 
              className={`nav-link ${location.pathname === '/institute/applications' ? 'active fw-bold' : ''}`}
              to="/institute/applications"
            >
              Student Applications
            </Link>
            <Link 
              className={`nav-link ${location.pathname === '/institute/courses' ? 'active fw-bold' : ''}`}
              to="/institute/courses"
            >
              Manage Courses
            </Link>
          </>
        );
      
      case 'company':
        return (
          <>
            <Link 
              className={`nav-link ${location.pathname === '/company/dashboard' ? 'active fw-bold' : ''}`}
              to="/company/dashboard"
            >
              Company Dashboard
            </Link>
            <Link 
              className={`nav-link ${location.pathname === '/company/jobs' ? 'active fw-bold' : ''}`}
              to="/company/jobs"
            >
              Job Postings
            </Link>
            <Link 
              className={`nav-link ${location.pathname === '/company/applicants' ? 'active fw-bold' : ''}`}
              to="/company/applicants"
            >
              Applicants
            </Link>
          </>
        );
      
      case 'admin':
        return (
          <>
            <Link 
              className={`nav-link ${location.pathname === '/admin/dashboard' ? 'active fw-bold' : ''}`}
              to="/admin/dashboard"
            >
              Admin Dashboard
            </Link>
            <Link 
              className={`nav-link ${location.pathname === '/admin/institutions' ? 'active fw-bold' : ''}`}
              to="/admin/institutions"
            >
              Institutions
            </Link>
            <Link 
              className={`nav-link ${location.pathname === '/admin/companies' ? 'active fw-bold' : ''}`}
              to="/admin/companies"
            >
              Companies
            </Link>
            <Link 
              className={`nav-link ${location.pathname === '/admin/users' ? 'active fw-bold' : ''}`}
              to="/admin/users"
            >
              Users
            </Link>
          </>
        );
      
      default:
        return null;
    }
  };

  // Get display name for current user role
  const getRoleDisplayName = () => {
    const roleNames = {
      student: 'Student',
      institute: 'Institute',
      company: 'Company',
      admin: 'Administrator',
      pending_verification: 'Pending Verification'
    };
    return roleNames[userRole] || 'User';
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow">
      <div className="container">
        <Link className="navbar-brand fw-bold" to="/">
          Career Guidance Lesotho
        </Link>

      
        {/* User Info and Logout */}
        <div className="navbar-nav ms-auto">
          {user ? (
            <div className="d-flex align-items-center gap-3">
              {/* User Info */}
              <div className="text-light text-end">
                <div className="small fw-bold">{getRoleDisplayName()}</div>
                <div className="small" style={{ fontSize: '0.75rem', opacity: 0.9 }}>
                  {user.email}
                </div>
              </div>
              
              {/* Logout Button */}
              <button 
                className="btn btn-outline-light btn-sm" 
                onClick={handleLogout}
                title="Logout"
              >
                <i className="fas fa-sign-out-alt me-1"></i>
                Logout
              </button>
            </div>
          ) : (
            <div className="d-flex gap-2">
              <Link className="btn btn-outline-light btn-sm" to="/login">
                <i className="fas fa-sign-in-alt me-1"></i>
                Login
              </Link>
              <Link className="btn btn-light btn-sm" to="/register">
                <i className="fas fa-user-plus me-1"></i>
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;