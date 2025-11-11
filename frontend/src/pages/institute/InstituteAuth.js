import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../config/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';

const InstituteAuth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    address: '',
    website: '',
    description: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const { login, register } = useAuth();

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
      if (isLogin) {
        // Institute Login
        await login(formData.email, formData.password, 'institute');
        setMessage('Login successful!');
      } else {
        // Institute Registration
        if (formData.password !== formData.confirmPassword) {
          throw new Error('Passwords do not match');
        }

        if (formData.password.length < 6) {
          throw new Error('Password must be at least 6 characters');
        }

        // Register institute in Firebase Auth
        const userCredential = await register(formData.email, formData.password, 'institute');
        const user = userCredential.user;

        // Create institute profile in Firestore
        await setDoc(doc(db, 'institutions', user.uid), {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          address: formData.address,
          website: formData.website,
          description: formData.description,
          status: 'active',
          createdAt: new Date(),
          updatedAt: new Date()
        });

        setMessage('Institute registered successfully! Please login.');
        setIsLogin(true);
      }
    } catch (error) {
      console.error('Auth error:', error);
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-vh-100 bg-light d-flex align-items-center">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-6">
            <div className="card shadow-sm border-0">
              <div className="card-header bg-primary text-white text-center py-3">
                <h3 className="mb-0">
                  {isLogin ? 'Institute Login' : 'Institute Registration'}
                </h3>
                <p className="mb-0 mt-2">
                  {isLogin 
                    ? 'Access your institute dashboard' 
                    : 'Register your institute to start managing courses and applications'
                  }
                </p>
              </div>
              <div className="card-body p-4">
                {message && (
                  <div className={`alert ${message.includes('Error') ? 'alert-danger' : 'alert-success'} alert-dismissible fade show`}>
                    {message}
                    <button type="button" className="btn-close" onClick={() => setMessage('')}></button>
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  {!isLogin && (
                    <>
                      <div className="mb-3">
                        <label className="form-label">Institute Name *</label>
                        <input
                          type="text"
                          className="form-control"
                          name="name"
                          value={formData.name}
                          onChange={handleChange}
                          required
                          placeholder="Enter institute name"
                        />
                      </div>

                      <div className="mb-3">
                        <label className="form-label">Phone Number</label>
                        <input
                          type="tel"
                          className="form-control"
                          name="phone"
                          value={formData.phone}
                          onChange={handleChange}
                          placeholder="Enter phone number"
                        />
                      </div>

                      <div className="mb-3">
                        <label className="form-label">Address</label>
                        <input
                          type="text"
                          className="form-control"
                          name="address"
                          value={formData.address}
                          onChange={handleChange}
                          placeholder="Enter institute address"
                        />
                      </div>

                      <div className="mb-3">
                        <label className="form-label">Website</label>
                        <input
                          type="url"
                          className="form-control"
                          name="website"
                          value={formData.website}
                          onChange={handleChange}
                          placeholder="https://example.com"
                        />
                      </div>

                      <div className="mb-3">
                        <label className="form-label">Description</label>
                        <textarea
                          className="form-control"
                          name="description"
                          rows="3"
                          value={formData.description}
                          onChange={handleChange}
                          placeholder="Brief description of your institute"
                        ></textarea>
                      </div>
                    </>
                  )}

                  <div className="mb-3">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className="form-control"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      placeholder="Enter institute email"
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
                      placeholder="Enter password"
                    />
                  </div>

                  {!isLogin && (
                    <div className="mb-3">
                      <label className="form-label">Confirm Password *</label>
                      <input
                        type="password"
                        className="form-control"
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        required
                        placeholder="Confirm your password"
                      />
                    </div>
                  )}

                  <div className="d-grid">
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                          {isLogin ? 'Logging in...' : 'Registering...'}
                        </>
                      ) : (
                        isLogin ? 'Login' : 'Register Institute'
                      )}
                    </button>
                  </div>
                </form>

                <div className="text-center mt-3">
                  <button
                    className="btn btn-link"
                    onClick={() => {
                      setIsLogin(!isLogin);
                      setMessage('');
                      setFormData({
                        name: '',
                        email: '',
                        password: '',
                        confirmPassword: '',
                        phone: '',
                        address: '',
                        website: '',
                        description: ''
                      });
                    }}
                  >
                    {isLogin 
                      ? "Don't have an institute account? Register here" 
                      : 'Already have an account? Login here'
                    }
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InstituteAuth;