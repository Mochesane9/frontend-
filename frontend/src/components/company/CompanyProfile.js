import React, { useState, useEffect } from 'react';
import { db, storage } from '../../services/firebase';
import { doc, getDoc, updateDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

const CompanyProfile = () => {
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({});
  const [formErrors, setFormErrors] = useState({});
  const [stats, setStats] = useState({});
  const [logoFile, setLogoFile] = useState(null);

  useEffect(() => {
    loadCompanyProfile();
  }, []);

  const loadCompanyProfile = async () => {
    try {
      const currentUser = JSON.parse(localStorage.getItem('currentUser'));
      const companyId = currentUser?.uid;

      if (!companyId) {
        throw new Error('Company not authenticated');
      }

      // Load company data
      const companyDoc = await getDoc(doc(db, 'companies', companyId));
      if (companyDoc.exists()) {
        const companyData = { id: companyDoc.id, ...companyDoc.data() };
        setCompany(companyData);
        setFormData(companyData);
        
        // Load company statistics
        await loadCompanyStats(companyId);
      }
    } catch (error) {
      console.error('Error loading company profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCompanyStats = async (companyId) => {
    try {
      // Get job postings count
      const jobsQuery = query(collection(db, 'jobPostings'), where('companyId', '==', companyId));
      const jobsSnapshot = await getDocs(jobsQuery);
      const totalJobs = jobsSnapshot.size;

      // Get active jobs
      const activeJobsQuery = query(
        collection(db, 'jobPostings'), 
        where('companyId', '==', companyId),
        where('status', '==', 'active')
      );
      const activeJobsSnapshot = await getDocs(activeJobsQuery);
      const activeJobs = activeJobsSnapshot.size;

      // Get total applications
      const jobIds = jobsSnapshot.docs.map(doc => doc.id);
      let totalApplications = 0;
      let hiredCandidates = 0;

      if (jobIds.length > 0) {
        const applicationsQuery = query(
          collection(db, 'applications'), 
          where('jobId', 'in', jobIds)
        );
        const applicationsSnapshot = await getDocs(applicationsQuery);
        totalApplications = applicationsSnapshot.size;
        
        // Count hired candidates
        hiredCandidates = applicationsSnapshot.docs.filter(
          doc => doc.data().status === 'hired'
        ).length;
      }

      // Get partnerships with institutions
      const partnershipsQuery = query(
        collection(db, 'partnerships'),
        where('companyId', '==', companyId),
        where('status', '==', 'approved')
      );
      const partnershipsSnapshot = await getDocs(partnershipsQuery);
      const partnerInstitutions = partnershipsSnapshot.size;

      setStats({
        totalJobs,
        activeJobs,
        totalApplications,
        hiredCandidates,
        partnerInstitutions
      });
    } catch (error) {
      console.error('Error loading company stats:', error);
    }
  };

  const validateForm = () => {
    const errors = {};

    if (!formData.companyName?.trim()) {
      errors.companyName = 'Company name is required';
    }

    if (!formData.industry?.trim()) {
      errors.industry = 'Industry is required';
    }

    if (!formData.email?.trim()) {
      errors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = 'Email is invalid';
    }

    if (!formData.phone?.trim()) {
      errors.phone = 'Phone number is required';
    }

    if (!formData.address?.trim()) {
      errors.address = 'Address is required';
    }

    if (!formData.description?.trim()) {
      errors.description = 'Company description is required';
    } else if (formData.description.length < 50) {
      errors.description = 'Description must be at least 50 characters long';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Clear error when user starts typing
    if (formErrors[field]) {
      setFormErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert('Logo file size must be less than 2MB');
        return;
      }
      if (!file.type.startsWith('image/')) {
        alert('Please upload an image file');
        return;
      }
      setLogoFile(file);
    }
  };

  const uploadLogo = async (companyId) => {
    if (!logoFile) return null;

    try {
      const logoRef = ref(storage, `company-logos/${companyId}/${logoFile.name}`);
      const snapshot = await uploadBytes(logoRef, logoFile);
      const downloadURL = await getDownloadURL(snapshot.ref);
      return downloadURL;
    } catch (error) {
      console.error('Error uploading logo:', error);
      return null;
    }
  };

  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    setSaving(true);
    try {
      const currentUser = JSON.parse(localStorage.getItem('currentUser'));
      const companyId = currentUser?.uid;

      let logoURL = formData.logo;
      if (logoFile) {
        logoURL = await uploadLogo(companyId);
      }

      const updateData = {
        ...formData,
        logo: logoURL,
        updatedAt: new Date()
      };

      await updateDoc(doc(db, 'companies', companyId), updateData);
      
      setCompany(updateData);
      setEditing(false);
      setLogoFile(null);
      
      alert('Profile updated successfully');
    } catch (error) {
      console.error('Error updating company profile:', error);
      alert('Error updating profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData(company);
    setFormErrors({});
    setLogoFile(null);
    setEditing(false);
  };

  if (loading) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body text-center py-5">
          <div className="spinner-border text-primary mb-3"></div>
          <p>Loading company profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white border-0 d-flex justify-content-between align-items-center">
        <div>
          <h5 className="mb-0">Company Profile</h5>
          <small className="text-muted">Manage your company information and view statistics</small>
        </div>
        {!editing && (
          <button 
            className="btn btn-primary"
            onClick={() => setEditing(true)}
          >
            Edit Profile
          </button>
        )}
      </div>

      <div className="card-body">
        {/* Statistics Overview */}
        <div className="row mb-4">
          <div className="col-md-2 mb-3">
            <div className="card bg-primary text-white text-center">
              <div className="card-body p-3">
                <h5>{stats.totalJobs || 0}</h5>
                <small>Total Jobs</small>
              </div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="card bg-success text-white text-center">
              <div className="card-body p-3">
                <h5>{stats.activeJobs || 0}</h5>
                <small>Active Jobs</small>
              </div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="card bg-info text-white text-center">
              <div className="card-body p-3">
                <h5>{stats.totalApplications || 0}</h5>
                <small>Applications</small>
              </div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="card bg-warning text-white text-center">
              <div className="card-body p-3">
                <h5>{stats.hiredCandidates || 0}</h5>
                <small>Hired</small>
              </div>
            </div>
          </div>
          <div className="col-md-2 mb-3">
            <div className="card bg-secondary text-white text-center">
              <div className="card-body p-3">
                <h5>{stats.partnerInstitutions || 0}</h5>
                <small>Partners</small>
              </div>
            </div>
          </div>
        </div>

        {/* Profile Form */}
        <div className="row">
          <div className="col-md-4">
            {/* Logo Section */}
            <div className="card mb-4">
              <div className="card-body text-center">
                {company?.logo ? (
                  <img 
                    src={company.logo} 
                    alt="Company Logo" 
                    className="rounded-circle mb-3"
                    style={{ width: '150px', height: '150px', objectFit: 'cover' }}
                  />
                ) : (
                  <div 
                    className="rounded-circle bg-light d-flex align-items-center justify-content-center mb-3 mx-auto"
                    style={{ width: '150px', height: '150px' }}
                  >
                    <span className="text-muted">No Logo</span>
                  </div>
                )}
                
                {editing && (
                  <div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="form-control"
                    />
                    <small className="text-muted">Max 2MB, JPG/PNG recommended</small>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="card">
              <div className="card-header">
                <h6 className="mb-0">Quick Actions</h6>
              </div>
              <div className="card-body">
                <div className="d-grid gap-2">
                  <button className="btn btn-outline-primary">
                    View Partnership Requests
                  </button>
                  <button className="btn btn-outline-success">
                    Manage Institution Partners
                  </button>
                  <button className="btn btn-outline-info">
                    Contact System Admin
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="col-md-8">
            <div className="card">
              <div className="card-body">
                <form>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Company Name *</label>
                      <input
                        type="text"
                        className={`form-control ${formErrors.companyName ? 'is-invalid' : ''}`}
                        value={formData.companyName || ''}
                        onChange={(e) => handleInputChange('companyName', e.target.value)}
                        disabled={!editing}
                      />
                      {formErrors.companyName && (
                        <div className="invalid-feedback">{formErrors.companyName}</div>
                      )}
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label">Industry *</label>
                      <select
                        className={`form-control ${formErrors.industry ? 'is-invalid' : ''}`}
                        value={formData.industry || ''}
                        onChange={(e) => handleInputChange('industry', e.target.value)}
                        disabled={!editing}
                      >
                        <option value="">Select Industry</option>
                        <option value="Technology">Technology</option>
                        <option value="Finance">Finance</option>
                        <option value="Healthcare">Healthcare</option>
                        <option value="Education">Education</option>
                        <option value="Manufacturing">Manufacturing</option>
                        <option value="Retail">Retail</option>
                        <option value="Other">Other</option>
                      </select>
                      {formErrors.industry && (
                        <div className="invalid-feedback">{formErrors.industry}</div>
                      )}
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Email Address *</label>
                      <input
                        type="email"
                        className={`form-control ${formErrors.email ? 'is-invalid' : ''}`}
                        value={formData.email || ''}
                        onChange={(e) => handleInputChange('email', e.target.value)}
                        disabled={!editing}
                      />
                      {formErrors.email && (
                        <div className="invalid-feedback">{formErrors.email}</div>
                      )}
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label">Phone Number *</label>
                      <input
                        type="tel"
                        className={`form-control ${formErrors.phone ? 'is-invalid' : ''}`}
                        value={formData.phone || ''}
                        onChange={(e) => handleInputChange('phone', e.target.value)}
                        disabled={!editing}
                      />
                      {formErrors.phone && (
                        <div className="invalid-feedback">{formErrors.phone}</div>
                      )}
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Company Address *</label>
                    <textarea
                      className={`form-control ${formErrors.address ? 'is-invalid' : ''}`}
                      rows="2"
                      value={formData.address || ''}
                      onChange={(e) => handleInputChange('address', e.target.value)}
                      disabled={!editing}
                    />
                    {formErrors.address && (
                      <div className="invalid-feedback">{formErrors.address}</div>
                    )}
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Website</label>
                    <input
                      type="url"
                      className="form-control"
                      value={formData.website || ''}
                      onChange={(e) => handleInputChange('website', e.target.value)}
                      disabled={!editing}
                      placeholder="https://example.com"
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label">Company Description *</label>
                    <textarea
                      className={`form-control ${formErrors.description ? 'is-invalid' : ''}`}
                      rows="4"
                      value={formData.description || ''}
                      onChange={(e) => handleInputChange('description', e.target.value)}
                      disabled={!editing}
                      placeholder="Describe your company, culture, and what makes you unique..."
                    />
                    {formErrors.description && (
                      <div className="invalid-feedback">{formErrors.description}</div>
                    )}
                    <small className="text-muted">
                      {formData.description?.length || 0} characters (minimum 50 required)
                    </small>
                  </div>

                  {/* Action Buttons */}
                  {editing && (
                    <div className="d-flex gap-2">
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={handleSave}
                        disabled={saving}
                      >
                        {saving ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2"></span>
                            Saving...
                          </>
                        ) : (
                          'Save Changes'
                        )}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={handleCancel}
                        disabled={saving}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompanyProfile;