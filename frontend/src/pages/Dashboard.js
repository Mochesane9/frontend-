import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleNavigation = (path) => {
    navigate(path);
  };

  const getUserTypeDisplay = (userType) => {
    const types = {
      student: 'Student',
      institute: 'Higher Learning Institution',
      company: 'Company/Employer',
      admin: 'System Administrator'
    };
    return types[userType] || userType;
  };

  const getDashboardCards = () => {
    const baseCards = [
      {
        title: 'Profile Management',
        description: 'Update your personal and account information',
        action: 'Manage Profile',
        path: `/${user.userType}/profile`
      }
    ];

    if (user.userType === 'student') {
      return [
        ...baseCards,
        {
          title: 'Course Applications',
          description: 'Apply for courses and track your applications',
          action: 'View Applications',
          path: '/student/applications'
        },
        {
          title: 'Browse Institutions',
          description: 'Discover higher learning institutions and their courses',
          action: 'Browse',
          path: '/student/institutions'
        },
        {
          title: 'Job Opportunities',
          description: 'Find employment opportunities matching your profile',
          action: 'View Jobs',
          path: '/student/jobs'
        },
        {
          title: 'Academic Documents',
          description: 'Upload and manage your transcripts and certificates',
          action: 'Manage Documents',
          path: '/student/documents'
        }
      ];
    }

    if (user.userType === 'institute') {
      return [
        ...baseCards,
        {
          title: 'Manage Courses',
          description: 'Add and manage your institution courses and faculties',
          action: 'Manage Courses',
          path: '/institute/courses'
        },
        {
          title: 'Student Applications',
          description: 'Review and manage student course applications',
          action: 'View Applications',
          path: '/institute/applications'
        },
        {
          title: 'Admission Management',
          description: 'Manage student admissions and waiting lists',
          action: 'Manage Admissions',
          path: '/institute/admissions'
        },
        {
          title: 'Institution Profile',
          description: 'Update your institution information and branding',
          action: 'Update Profile',
          path: '/institute/profile'
        }
      ];
    }

    if (user.userType === 'company') {
      return [
        ...baseCards,
        {
          title: 'Post Job Opportunities',
          description: 'Create new job postings for qualified graduates',
          action: 'Post Job',
          path: '/company/jobs/post'
        },
        {
          title: 'Manage Job Listings',
          description: 'View and manage your active job postings',
          action: 'View Jobs',
          path: '/company/jobs'
        },
        {
          title: 'Applicant Management',
          description: 'Review qualified applicants and their profiles',
          action: 'View Applicants',
          path: '/company/applicants'
        },
        {
          title: 'Company Profile',
          description: 'Update your company information and requirements',
          action: 'Update Profile',
          path: '/company/profile'
        }
      ];
    }

    if (user.userType === 'admin') {
      return [
        ...baseCards,
        {
          title: 'System Statistics',
          description: 'View platform usage and performance metrics',
          action: 'View Stats',
          path: '/admin/statistics'
        },
        {
          title: 'Institution Management',
          description: 'Manage higher learning institution accounts',
          action: 'Manage Institutions',
          path: '/admin/institutions'
        },
        {
          title: 'Company Management',
          description: 'Approve and manage company accounts',
          action: 'Manage Companies',
          path: '/admin/companies'
        },
        {
          title: 'System Reports',
          description: 'Generate and view system reports and analytics',
          action: 'View Reports',
          path: '/admin/reports'
        }
      ];
    }

    return baseCards;
  };

  return (
    <div className="min-vh-100 bg-light">
      {/* Header */}
      <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow">
        <div className="container">
          <span className="navbar-brand fw-bold">Career Guidance Platform</span>
          <div className="navbar-nav ms-auto">
            <div className="nav-item dropdown">
              <button 
                className="btn btn-outline-light dropdown-toggle"
                data-bs-toggle="dropdown"
              >
                {user.email}
              </button>
              <ul className="dropdown-menu">
                <li>
                  <span className="dropdown-item-text small">
                    <strong>Role:</strong> {getUserTypeDisplay(user.userType)}
                  </span>
                </li>
                <li><hr className="dropdown-divider" /></li>
                <li>
                  <button className="dropdown-item" onClick={logout}>
                    Logout
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="container py-5">
        {/* Welcome Section */}
        <div className="row mb-5">
          <div className="col-12">
            <div className="card border-0 shadow-sm">
              <div className="card-body p-4">
                <h1 className="h3 mb-2 text-primary">
                  Welcome to Your Dashboard
                </h1>
                <p className="text-muted mb-0">
                  {getUserTypeDisplay(user.userType)} Portal - Career Guidance and Employment Integration Platform
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="row mb-4">
          <div className="col-12">
            <div className="card border-0 bg-primary text-white shadow">
              <div className="card-body">
                <h5 className="card-title mb-3">Platform Overview</h5>
                <div className="row text-center">
                  <div className="col-md-3 mb-3">
                    <div className="border rounded p-3 bg-white bg-opacity-10">
                      <h4 className="mb-1">50+</h4>
                      <small>Institutions</small>
                    </div>
                  </div>
                  <div className="col-md-3 mb-3">
                    <div className="border rounded p-3 bg-white bg-opacity-10">
                      <h4 className="mb-1">200+</h4>
                      <small>Courses Available</small>
                    </div>
                  </div>
                  <div className="col-md-3 mb-3">
                    <div className="border rounded p-3 bg-white bg-opacity-10">
                      <h4 className="mb-1">1000+</h4>
                      <small>Students Registered</small>
                    </div>
                  </div>
                  <div className="col-md-3 mb-3">
                    <div className="border rounded p-3 bg-white bg-opacity-10">
                      <h4 className="mb-1">75+</h4>
                      <small>Partner Companies</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Feature Cards */}
        <div className="row">
          {getDashboardCards().map((card, index) => (
            <div key={index} className="col-lg-6 col-xl-4 mb-4">
              <div className="card h-100 border-0 shadow-sm hover-shadow transition-all">
                <div className="card-body d-flex flex-column">
                  <h5 className="card-title text-primary">{card.title}</h5>
                  <p className="card-text text-muted flex-grow-1">
                    {card.description}
                  </p>
                  <button
                    className="btn btn-outline-primary mt-auto"
                    onClick={() => handleNavigation(card.path)}
                  >
                    {card.action}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* System Status */}
        <div className="row mt-5">
          <div className="col-12">
            <div className="card border-0 shadow-sm">
              <div className="card-body">
                <h5 className="card-title mb-3">System Status</h5>
                <div className="row">
                  <div className="col-md-6">
                    <div className="d-flex align-items-center mb-2">
                      <div className="bg-success rounded-circle me-2" style={{width: '10px', height: '10px'}}></div>
                      <span className="small">Backend API: Operational</span>
                    </div>
                    <div className="d-flex align-items-center mb-2">
                      <div className="bg-success rounded-circle me-2" style={{width: '10px', height: '10px'}}></div>
                      <span className="small">Database: Connected</span>
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="d-flex align-items-center mb-2">
                      <div className="bg-success rounded-circle me-2" style={{width: '10px', height: '10px'}}></div>
                      <span className="small">Authentication: Active</span>
                    </div>
                    <div className="d-flex align-items-center mb-2">
                      <div className="bg-success rounded-circle me-2" style={{width: '10px', height: '10px'}}></div>
                      <span className="small">All Systems: Normal</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;