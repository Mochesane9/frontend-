import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const InstituteLogin = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const { login, resendVerification } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const userCredential = await login(formData.email, formData.password, 'institute');
      const user = userCredential.user;

      setMessage('Login successful! Redirecting to institute dashboard...');
      
      // Redirect to institute dashboard
      setTimeout(() => {
        navigate('/institute/dashboard');
      }, 2000);

    } catch (error) {
      console.error('Login error:', error);
      
      let errorMessage = 'Login failed. Please check your credentials.';
      
      if (error.code === 'auth/invalid-credential') {
        errorMessage = 'Invalid email or password. Please try again.';
      } else if (error.code === 'auth/user-not-found') {
        errorMessage = 'No institute account found with this email. Please register first.';
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'Incorrect password. Please try again.';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many failed login attempts. Please try again later.';
      } else if (error.code === 'auth/user-disabled') {
        errorMessage = 'This account has been disabled. Please contact support.';
      } else if (error.message === 'EMAIL_NOT_VERIFIED') {
        errorMessage = 'Please verify your email address before logging in. Check your email for the verification link.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address format. Please check your email.';
      } else if (error.code === 'auth/network-request-failed') {
        errorMessage = 'Network error. Please check your internet connection and try again.';
      }
      
      setMessage(`Error: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    try {
      setLoading(true);
      await resendVerification();
      setMessage('Verification email sent! Please check your inbox and spam folder.');
    } catch (error) {
      setMessage('Error: Failed to send verification email. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-vh-100 bg-light d-flex align-items-center">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-5">
            <div className="card shadow-sm border-0">
              <div className="card-header bg-primary text-white text-center py-3">
                <h3 className="mb-0">Institute Login</h3>
                <p className="mb-0 mt-2">Access your institute dashboard</p>
              </div>
              <div className="card-body p-4">
                {message && (
                  <div className={`alert ${
                    message.includes('Error') ? 'alert-danger' : 
                    message.includes('verify') || message.includes('Verification') ? 'alert-warning' : 
                    'alert-success'
                  } alert-dismissible fade show`}>
                    <div className="d-flex align-items-center">
                      <div className="flex-grow-1">
                        {message}
                        {message.includes('verify') && !message.includes('sent') && (
                          <div className="mt-2">
                            <button 
                              className="btn btn-warning btn-sm"
                              onClick={handleResendVerification}
                              disabled={loading}
                            >
                              {loading ? 'Sending...' : 'Resend Verification Email'}
                            </button>
                          </div>
                        )}
                      </div>
                      <button 
                        type="button" 
                        className="btn-close" 
                        onClick={() => setMessage('')}
                      ></button>
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  <div className="mb-3">
                    <label className="form-label">Email Address *</label>
                    <input
                      type="email"
                      className="form-control"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      placeholder="Enter your institute email"
                      disabled={loading}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Password *</label>
                    <input
                      type="password"
                      className="form-control"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      required
                      placeholder="Enter your password"
                      disabled={loading}
                    />
                  </div>

                  <div className="d-grid">
                    <button
                      type="submit"
                      className="btn btn-primary py-2"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                          Logging in...
                        </>
                      ) : (
                        'Login to Institute Dashboard'
                      )}
                    </button>
                  </div>
                </form>

                <div className="text-center mt-4">
                  <p className="text-muted mb-2">
                    Don't have an institute account?
                  </p>
                  <Link 
                    to="/institute/register" 
                    className="btn btn-outline-primary"
                    onClick={(e) => loading && e.preventDefault()}
                  >
                    Register Your Institute
                  </Link>
                </div>

                <div className="text-center mt-3">
                  <Link 
                    to="/" 
                    className="text-muted text-decoration-none"
                    onClick={(e) => loading && e.preventDefault()}
                  >
                    ← Back to Home
                  </Link>
                </div>

                {/* Help Section */}
                <div className="mt-4 p-3 bg-light rounded">
                  <h6 className="text-muted mb-2">Login Issues?</h6>
                  <ul className="list-unstyled small text-muted mb-0">
                    <li>• Ensure your email is verified before logging in</li>
                    <li>• Check your spam folder for verification emails</li>
                    <li>• Use the correct email and password combination</li>
                    <li>• Contact support if you continue having issues</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InstituteLogin;