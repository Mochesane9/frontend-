import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const EmailVerification = () => {
  const { currentUser, resendVerification, userRole } = useAuth();
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!currentUser) {
      navigate('/login');
    }
  }, [currentUser, navigate]);

  const handleResendVerification = async () => {
    try {
      await resendVerification();
      setMessage('Verification email sent! Check your inbox.');
    } catch (error) {
      setMessage('Error sending verification email: ' + error.message);
    }
  };

  const handleCheckVerification = async () => {
    await currentUser.reload();
    if (currentUser.emailVerified) {
      navigate('/institute/dashboard');
    } else {
      setMessage('Email not verified yet. Please check your inbox.');
    }
  };

  return (
    <div className="container mt-5">
      <div className="row justify-content-center">
        <div className="col-md-6">
          <div className="card shadow">
            <div className="card-body">
              <h2 className="text-center mb-4">Email Verification Required</h2>
              
              {message && (
                <div className="alert alert-info">
                  {message}
                </div>
              )}

              <div className="alert alert-warning">
                <p>
                  <strong>Important:</strong> Please verify your email address to access the institute dashboard.
                </p>
                <p>
                  We've sent a verification link to: <strong>{currentUser?.email}</strong>
                </p>
                <p className="mb-0">
                  Click the verification link in the email, then return here and click "I've Verified My Email".
                </p>
              </div>

              <div className="d-grid gap-2">
                <button 
                  className="btn btn-primary"
                  onClick={handleCheckVerification}
                >
                  I've Verified My Email
                </button>
                
                <button 
                  className="btn btn-outline-secondary"
                  onClick={handleResendVerification}
                >
                  Resend Verification Email
                </button>
              </div>

              <div className="mt-4 p-3 bg-light rounded">
                <h6>Testing Note:</h6>
                <p className="small text-muted mb-0">
                  For testing purposes, you can check the Firebase Console → Authentication → Users 
                  and manually verify the email by clicking the "More" menu next to the user.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailVerification;