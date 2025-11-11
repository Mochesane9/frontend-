import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userRole, setUserRole] = useState('student');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, userRole: actualUserRole } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Store the selected role in localStorage BEFORE login
      localStorage.setItem('userRole', userRole);
      
      await login(email, password);
      
      // Use the actual role from AuthContext after login
      console.log("Actual user role from context:", actualUserRole);
      
      // Redirect based on the actual role from context
      switch (actualUserRole) {
        case 'student':
          navigate('/student/dashboard');
          break;
        case 'institute':
          navigate('/institute/dashboard');
          break;
        case 'company':
          navigate('/company/dashboard');
          break;
        case 'admin':
          navigate('/admin/dashboard');
          break;
        case 'pending_verification':
          navigate('/email-verification');
          break;
        default:
          navigate('/student/dashboard');
      }
    } catch (error) {
      setError(`Login failed: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Quick login buttons for testing
  const quickLogin = (testEmail, testPassword, role = 'student') => {
    setEmail(testEmail);
    setPassword(testPassword);
    setUserRole(role);
    localStorage.setItem('userRole', role);
  };

  return (
    <div className="container mt-5">
      <div className="row justify-content-center">
        <div className="col-md-6">
          <div className="card shadow">
            <div className="card-body">
              <h2 className="text-center mb-4">Login</h2>
              
              {error && (
                <div className="alert alert-danger">
                  {error}
                </div>
              )}

              {/* User Role Selection */}
              <div className="mb-3">
                <label className="form-label">I am a:</label>
                <select 
                  className="form-select"
                  value={userRole}
                  onChange={(e) => setUserRole(e.target.value)}
                >
                  <option value="student">Student</option>
                  <option value="institute">Educational Institute</option>
                  <option value="company">Company/Employer</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>

              {/* Quick Login Buttons for Testing */}
              <div className="mb-3">
                <h6>Logins:</h6>
                <div className="d-grid gap-2">
                  <button 
                    type="button"
                    className="btn btn-outline-primary btn-sm"
                    onClick={() => quickLogin('nul@nul.ls', 'nul123', 'institute')}
                  >
                    Login as Institution 
                  </button>
                  <button 
                    type="button"
                    className="btn btn-outline-success btn-sm"
                    onClick={() => quickLogin('limkokwing@limkokwing.ls', 'limkokwing123', 'institute')}
                  >
                    Login as Institution
                  </button>
                  <button 
                    type="button"
                    className="btn btn-outline-info btn-sm"
                    onClick={() => quickLogin('student@test.ls', 'student123', 'student')}
                  >
                    Login as Student
                  </button>
                  <button 
                    type="button"
                    className="btn btn-outline-warning btn-sm"
                    onClick={() => quickLogin('company@test.ls', 'company123', 'company')}
                  >
                    Login as Company
                  </button>
                  <button 
                    type="button"
                    className="btn btn-outline-danger btn-sm"
                    onClick={() => quickLogin('superadmin@careerplatform.com', 'password123', 'admin')}
                  >
                    Login as Admin
                  </button>
                </div>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-control"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="Enter your email address"
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Password</label>
                  <input
                    type="password"
                    className="form-control"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Enter your password"
                  />
                </div>

                <button 
                  type="submit" 
                  className="btn btn-primary w-100" 
                  disabled={loading}
                >
                  {loading ? 'Logging in...' : `Login as ${userRole.charAt(0).toUpperCase() + userRole.slice(1)}`}
                </button>
              </form>

              <div className="text-center mt-3">
                <small className="text-muted">
                  Don't have an account?{' '}
                  <a href="/register" className="text-decoration-none">
                    Register here
                  </a>
                </small>
              </div>

              <div className="mt-4 p-3 bg-light rounded">
                <h6>About Different User Roles:</h6>
                <ul className="small text-muted mb-0">
                  <li><strong>Students:</strong> Apply to institutions, view admissions, upload transcripts, apply for jobs</li>
                  <li><strong>Institutes:</strong> Manage courses, view applications, publish admissions, update profiles</li>
                  <li><strong>Companies:</strong> Post jobs, view qualified applicants, manage hiring process</li>
                  <li><strong>Admins:</strong> System management, user oversight, platform monitoring</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;