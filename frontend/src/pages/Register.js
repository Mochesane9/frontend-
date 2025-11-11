import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Register = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    userType: 'student',
    // Student fields
    fullName: '',
    phoneNumber: '',
    qualifications: '',
    careerInterests: '',
    // Institute fields
    instituteName: '',
    institutePhone: '',
    instituteAddress: '',
    instituteWebsite: '',
    instituteDescription: '',
    // Company fields
    companyName: '',
    companyPhone: '',
    companyAddress: '',
    companyWebsite: '',
    companyDescription: '',
    industry: 'Technology',
    companySize: 'Small Enterprise'
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register, createUserProfile } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation
    if (formData.password !== formData.confirmPassword) {
      return setError('Passwords do not match');
    }

    if (formData.password.length < 6) {
      return setError('Password must be at least 6 characters');
    }

    // Role-specific validation
    if (formData.userType === 'student' && !formData.fullName) {
      return setError('Full name is required for students');
    }

    if (formData.userType === 'institute' && !formData.instituteName) {
      return setError('Institute name is required');
    }

    if (formData.userType === 'company' && !formData.companyName) {
      return setError('Company name is required');
    }

    setLoading(true);

    try {
      // Register user with Firebase Auth
      const userCredential = await register(formData.email, formData.password, formData.userType);
      const user = userCredential.user;

      // Prepare additional data based on user type
      let additionalData = {};
      
      if (formData.userType === 'student') {
        additionalData = {
          fullName: formData.fullName,
          phoneNumber: formData.phoneNumber,
          qualifications: formData.qualifications,
          careerInterests: formData.careerInterests,
          status: 'active'
        };
      } else if (formData.userType === 'institute') {
        additionalData = {
          name: formData.instituteName,
          phone: formData.institutePhone,
          address: formData.instituteAddress,
          website: formData.instituteWebsite,
          description: formData.instituteDescription,
          type: 'Educational Institution',
          accreditation: 'Pending',
          status: 'pending' // Will be active after email verification
        };
      } else if (formData.userType === 'company') {
        additionalData = {
          name: formData.companyName,
          phone: formData.companyPhone,
          address: formData.companyAddress,
          website: formData.companyWebsite,
          description: formData.companyDescription,
          industry: formData.industry,
          size: formData.companySize,
          status: 'pending' // Requires admin approval
        };
      }

      // Create user profile in Firestore
      await createUserProfile(user, formData.userType, additionalData);

      // Show success message and redirect
      if (formData.userType === 'institute') {
        alert('Registration successful! Please check your email for verification before logging in.');
        navigate('/login');
      } else {
        alert('Registration successful! You can now login.');
        navigate('/login');
      }

    } catch (error) {
      setError(`Failed to create account: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Render role-specific form fields
  const renderRoleSpecificFields = () => {
    switch (formData.userType) {
      case 'student':
        return (
          <>
            <div className="mb-3">
              <label className="form-label">Full Name *</label>
              <input
                type="text"
                className="form-control"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                required
                placeholder="Enter your full name"
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Phone Number</label>
              <input
                type="tel"
                className="form-control"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleChange}
                placeholder="+266 1234 5678"
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Current Qualifications</label>
              <input
                type="text"
                className="form-control"
                name="qualifications"
                value={formData.qualifications}
                onChange={handleChange}
                placeholder="e.g., LGCSE, High School Diploma"
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Career Interests</label>
              <textarea
                className="form-control"
                name="careerInterests"
                value={formData.careerInterests}
                onChange={handleChange}
                rows="3"
                placeholder="Describe your career interests and goals..."
              />
            </div>
          </>
        );

      case 'institute':
        return (
          <>
            <div className="mb-3">
              <label className="form-label">Institute Name *</label>
              <input
                type="text"
                className="form-control"
                name="instituteName"
                value={formData.instituteName}
                onChange={handleChange}
                required
                placeholder="e.g., National University of Lesotho"
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Phone Number</label>
              <input
                type="tel"
                className="form-control"
                name="institutePhone"
                value={formData.institutePhone}
                onChange={handleChange}
                placeholder="+266 2234 5678"
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Address</label>
              <input
                type="text"
                className="form-control"
                name="instituteAddress"
                value={formData.instituteAddress}
                onChange={handleChange}
                placeholder="e.g., Roma, Maseru District"
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Website</label>
              <input
                type="url"
                className="form-control"
                name="instituteWebsite"
                value={formData.instituteWebsite}
                onChange={handleChange}
                placeholder="https://www.institution.ls"
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Description</label>
              <textarea
                className="form-control"
                name="instituteDescription"
                value={formData.instituteDescription}
                onChange={handleChange}
                rows="3"
                placeholder="Brief description of your institution..."
              />
            </div>
            <div className="alert alert-info">
              <small>
                <strong>Note:</strong> Institute accounts require email verification. 
                You will receive a verification link after registration.
              </small>
            </div>
          </>
        );

      case 'company':
        return (
          <>
            <div className="mb-3">
              <label className="form-label">Company Name *</label>
              <input
                type="text"
                className="form-control"
                name="companyName"
                value={formData.companyName}
                onChange={handleChange}
                required
                placeholder="e.g., Lesotho Telecom"
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Phone Number</label>
              <input
                type="tel"
                className="form-control"
                name="companyPhone"
                value={formData.companyPhone}
                onChange={handleChange}
                placeholder="+266 2234 5678"
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Address</label>
              <input
                type="text"
                className="form-control"
                name="companyAddress"
                value={formData.companyAddress}
                onChange={handleChange}
                placeholder="e.g., Maseru, Lesotho"
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Website</label>
              <input
                type="url"
                className="form-control"
                name="companyWebsite"
                value={formData.companyWebsite}
                onChange={handleChange}
                placeholder="https://www.company.ls"
              />
            </div>
            <div className="mb-3">
              <label className="form-label">Industry</label>
              <select
                className="form-control"
                name="industry"
                value={formData.industry}
                onChange={handleChange}
              >
                <option value="Technology">Technology</option>
                <option value="Telecommunications">Telecommunications</option>
                <option value="Banking & Finance">Banking & Finance</option>
                <option value="Mining">Mining</option>
                <option value="Manufacturing">Manufacturing</option>
                <option value="Business Consulting">Business Consulting</option>
                <option value="Healthcare">Healthcare</option>
                <option value="Education">Education</option>
                <option value="Retail">Retail</option>
                <option value="Hospitality">Hospitality</option>
              </select>
            </div>
            <div className="mb-3">
              <label className="form-label">Company Size</label>
              <select
                className="form-control"
                name="companySize"
                value={formData.companySize}
                onChange={handleChange}
              >
                <option value="Small Enterprise">Small Enterprise (1-50 employees)</option>
                <option value="Medium Enterprise">Medium Enterprise (51-200 employees)</option>
                <option value="Large Enterprise">Large Enterprise (201+ employees)</option>
              </select>
            </div>
            <div className="mb-3">
              <label className="form-label">Company Description</label>
              <textarea
                className="form-control"
                name="companyDescription"
                value={formData.companyDescription}
                onChange={handleChange}
                rows="3"
                placeholder="Brief description of your company's business..."
              />
            </div>
            <div className="alert alert-warning">
              <small>
                <strong>Note:</strong> Company accounts require admin approval before you can post jobs.
              </small>
            </div>
          </>
        );

      default:
        return null;
    }
  };

  return (
    <div className="container mt-5">
      <div className="row justify-content-center">
        <div className="col-md-8">
          <div className="card shadow">
            <div className="card-body">
              <h2 className="text-center mb-4">Create Your Account</h2>
              
              {error && (
                <div className="alert alert-danger">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                {/* User Type Selection */}
                <div className="mb-4">
                  <label className="form-label fw-bold">I want to register as:</label>
                  <select
                    className="form-control form-control-lg"
                    name="userType"
                    value={formData.userType}
                    onChange={handleChange}
                    required
                  >
                    <option value="student">Student</option>
                    <option value="institute">Educational Institute</option>
                    <option value="company">Company/Employer</option>
                  </select>
                </div>

                {/* Basic Information */}
                <div className="mb-3">
                  <label className="form-label">Email Address *</label>
                  <input
                    type="email"
                    className="form-control"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    placeholder="your.email@domain.ls"
                  />
                </div>

                {/* Role Specific Fields */}
                {renderRoleSpecificFields()}

                {/* Password Fields */}
                <div className="row">
                  <div className="col-md-6 mb-3">
                    <label className="form-label">Password *</label>
                    <input
                      type="password"
                      className="form-control"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      required
                      minLength="6"
                      placeholder="At least 6 characters"
                    />
                  </div>
                  <div className="col-md-6 mb-3">
                    <label className="form-label">Confirm Password *</label>
                    <input
                      type="password"
                      className="form-control"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      required
                      placeholder="Re-enter your password"
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  className="btn btn-primary w-100 py-2" 
                  disabled={loading}
                >
                  {loading ? 'Creating Account...' : `Register as ${formData.userType.charAt(0).toUpperCase() + formData.userType.slice(1)}`}
                </button>
              </form>

              <div className="text-center mt-3">
                <small className="text-muted">
                  Already have an account?{' '}
                  <a href="/login" className="text-decoration-none fw-bold">
                    Login here
                  </a>
                </small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;