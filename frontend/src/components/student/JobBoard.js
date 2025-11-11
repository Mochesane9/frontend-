import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, getDocs, query, where, orderBy, doc, getDoc, addDoc } from 'firebase/firestore';

const JobBoard = () => {
  const [jobs, setJobs] = useState([]);
  const [filteredJobs, setFilteredJobs] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [showApplication, setShowApplication] = useState(false);
  const [filters, setFilters] = useState({
    department: '',
    type: '',
    location: '',
    search: '',
    company: ''
  });

  useEffect(() => {
    loadApprovedJobs();
    loadCompanies();
  }, []);

  useEffect(() => {
    filterJobs();
  }, [jobs, filters]);

  const loadApprovedJobs = async () => {
    setLoading(true);
    try {
      // Load all jobs and filter for approved ones client-side to avoid index issues
      const jobsSnapshot = await getDocs(collection(db, 'jobPostings'));
      const currentDate = new Date();
      
      const jobsData = jobsSnapshot.docs
        .map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate?.() || new Date(),
          applicationDeadline: doc.data().applicationDeadline ? new Date(doc.data().applicationDeadline) : null
        }))
        .filter(job => 
          (job.status === 'approved' || job.status === 'active') && // Only approved jobs
          job.isActive !== false && // Ensure job is active
          (!job.applicationDeadline || job.applicationDeadline > currentDate) // Deadline not passed
        )
        .sort((a, b) => b.createdAt - a.createdAt); // Sort by date client-side

      setJobs(jobsData);
    } catch (error) {
      console.error('Error loading jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCompanies = async () => {
    try {
      const companiesSnapshot = await getDocs(collection(db, 'companies'));
      const companiesData = companiesSnapshot.docs
        .map(doc => ({
          id: doc.id,
          ...doc.data()
        }))
        .filter(company => company.status === 'approved'); // Only approved companies

      setCompanies(companiesData);
    } catch (error) {
      console.error('Error loading companies:', error);
    }
  };

  const filterJobs = () => {
    let filtered = jobs;

    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      filtered = filtered.filter(job =>
        job.title?.toLowerCase().includes(searchTerm) ||
        job.companyName?.toLowerCase().includes(searchTerm) ||
        job.description?.toLowerCase().includes(searchTerm) ||
        job.department?.toLowerCase().includes(searchTerm)
      );
    }

    if (filters.department) {
      filtered = filtered.filter(job =>
        job.department?.toLowerCase().includes(filters.department.toLowerCase())
      );
    }

    if (filters.type) {
      filtered = filtered.filter(job => job.type === filters.type);
    }

    if (filters.location) {
      filtered = filtered.filter(job =>
        job.location?.toLowerCase().includes(filters.location.toLowerCase())
      );
    }

    if (filters.company) {
      filtered = filtered.filter(job => job.companyName === filters.company);
    }

    setFilteredJobs(filtered);
  };

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const resetFilters = () => {
    setFilters({
      department: '',
      type: '',
      location: '',
      search: '',
      company: ''
    });
  };

  const handleViewJob = (job) => {
    setSelectedJob(job);
  };

  const handleApply = (job) => {
    setSelectedJob(job);
    setShowApplication(true);
  };

  const isDeadlineApproaching = (deadline) => {
    if (!deadline) return false;
    const now = new Date();
    const timeDiff = deadline.getTime() - now.getTime();
    const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
    return daysDiff <= 3;
  };

  const getDepartments = () => {
    const departments = [...new Set(jobs.map(job => job.department))];
    return departments.filter(dept => dept);
  };

  const getJobTypes = () => {
    return [...new Set(jobs.map(job => job.type))];
  };

  const getLocations = () => {
    const locations = [...new Set(jobs.map(job => job.location))];
    return locations.filter(location => location);
  };

  const getCompanyNames = () => {
    return [...new Set(jobs.map(job => job.companyName))];
  };

  // Safe function to split skills
  const getJobSkills = (job) => {
    if (!job.skills) return [];
    if (typeof job.skills === 'string') {
      return job.skills.split(',').map(skill => skill.trim()).filter(skill => skill);
    }
    if (Array.isArray(job.skills)) {
      return job.skills;
    }
    return [];
  };

  // Safe function to render job properties that might be objects
  const renderJobProperty = (property) => {
    if (typeof property === 'object' && property !== null) {
      // If it's an object with deadline and positions, render them properly
      if (property.deadline && property.positions) {
        return (
          <div>
            <div><strong>Deadline:</strong> {new Date(property.deadline).toLocaleDateString()}</div>
            <div><strong>Positions:</strong> {property.positions}</div>
          </div>
        );
      }
      // For other objects, stringify them safely
      return JSON.stringify(property);
    }
    return property;
  };

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white border-0">
        <h5 className="mb-0">Job Opportunities</h5>
        <small className="text-muted">
          Browse and apply for approved job positions from partner companies
        </small>
      </div>

      <div className="card-body">
        {/* Search and Filters */}
        <div className="row mb-4">
          <div className="col-md-3 mb-2">
            <label className="form-label">Search Jobs</label>
            <input
              type="text"
              className="form-control"
              placeholder="Search by title, company, or keywords..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
          <div className="col-md-2 mb-2">
            <label className="form-label">Department</label>
            <select
              className="form-control"
              value={filters.department}
              onChange={(e) => handleFilterChange('department', e.target.value)}
            >
              <option value="">All Departments</option>
              {getDepartments().map((dept, index) => (
                <option key={`dept-${index}`} value={dept}>{dept}</option>
              ))}
            </select>
          </div>
          <div className="col-md-2 mb-2">
            <label className="form-label">Job Type</label>
            <select
              className="form-control"
              value={filters.type}
              onChange={(e) => handleFilterChange('type', e.target.value)}
            >
              <option value="">All Types</option>
              {getJobTypes().map((type, index) => (
                <option key={`type-${index}`} value={type}>
                  {type?.split('-').map(word => 
                    word.charAt(0).toUpperCase() + word.slice(1)
                  ).join(' ')}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-2 mb-2">
            <label className="form-label">Location</label>
            <select
              className="form-control"
              value={filters.location}
              onChange={(e) => handleFilterChange('location', e.target.value)}
            >
              <option value="">All Locations</option>
              {getLocations().map((location, index) => (
                <option key={`loc-${index}`} value={location}>{location}</option>
              ))}
            </select>
          </div>
          <div className="col-md-2 mb-2">
            <label className="form-label">Company</label>
            <select
              className="form-control"
              value={filters.company}
              onChange={(e) => handleFilterChange('company', e.target.value)}
            >
              <option value="">All Companies</option>
              {getCompanyNames().map((company, index) => (
                <option key={`comp-${index}`} value={company}>{company}</option>
              ))}
            </select>
          </div>
          <div className="col-md-1 mb-2 d-flex align-items-end">
            <button className="btn btn-outline-secondary w-100" onClick={resetFilters}>
              Clear
            </button>
          </div>
        </div>

        {/* Results Summary */}
        {!loading && (
          <div className="alert alert-info mb-3">
            Found {filteredJobs.length} job(s) matching your criteria
          </div>
        )}

        {/* Jobs List */}
        {loading ? (
          <div className="text-center py-4">
            <div className="spinner-border text-primary"></div>
            <p className="mt-2">Loading available jobs...</p>
          </div>
        ) : (
          <div className="row">
            {filteredJobs.map(job => (
              <div key={job.id} className="col-md-6 mb-3">
                <div className="card h-100">
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <h6 className="card-title text-primary mb-0">{job.title}</h6>
                      <div>
                        {isDeadlineApproaching(job.applicationDeadline) && (
                          <span className="badge bg-warning me-1">Deadline Soon</span>
                        )}
                        <span className="badge bg-success">Approved</span>
                      </div>
                    </div>
                    
                    <p className="card-text mb-1">
                      <strong>Company:</strong> {job.companyName}
                    </p>
                    <p className="card-text mb-1">
                      <strong>Department:</strong> {job.department}
                    </p>
                    <p className="card-text mb-1">
                      <strong>Type:</strong> 
                      <span className="badge bg-info ms-1 text-capitalize">
                        {job.type}
                      </span>
                    </p>
                    <p className="card-text mb-1">
                      <strong>Location:</strong> {job.location}
                    </p>
                    {job.salary && (
                      <p className="card-text mb-2">
                        <strong>Salary:</strong> {renderJobProperty(job.salary)}
                      </p>
                    )}
                    <p className="card-text mb-2">
                      <strong>Deadline:</strong> 
                      <span className={isDeadlineApproaching(job.applicationDeadline) ? 'text-warning fw-bold' : ''}>
                        {' '}{job.applicationDeadline ? job.applicationDeadline.toLocaleDateString() : 'Not specified'}
                      </span>
                    </p>

                    <p className="card-text small text-muted mb-3">
                      {job.description && job.description.length > 150 
                        ? `${job.description.substring(0, 150)}...` 
                        : job.description || 'No description available'
                      }
                    </p>

                    <div className="d-flex gap-2">
                      <button
                        className="btn btn-outline-primary btn-sm"
                        onClick={() => handleViewJob(job)}
                      >
                        View Details
                      </button>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => handleApply(job)}
                      >
                        Apply Now
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && filteredJobs.length === 0 && jobs.length > 0 && (
          <div className="text-center py-4 text-muted">
            <p>No jobs found matching your current filters</p>
            <button className="btn btn-primary" onClick={resetFilters}>
              Show All Jobs
            </button>
          </div>
        )}

        {!loading && jobs.length === 0 && (
          <div className="text-center py-4 text-muted">
            <p>No job opportunities available at the moment</p>
            <small>Check back later for new job postings from partner companies</small>
          </div>
        )}
      </div>

      {/* Job Detail Modal */}
      {selectedJob && !showApplication && (
        <div className="modal fade show d-block" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">{selectedJob.title}</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setSelectedJob(null)}
                ></button>
              </div>
              <div className="modal-body">
                <div className="row mb-3">
                  <div className="col-md-6">
                    <p><strong>Company:</strong> {selectedJob.companyName}</p>
                    <p><strong>Department:</strong> {selectedJob.department}</p>
                    <p><strong>Location:</strong> {selectedJob.location}</p>
                  </div>
                  <div className="col-md-6">
                    <p><strong>Job Type:</strong> 
                      <span className="badge bg-info ms-1 text-capitalize">
                        {selectedJob.type}
                      </span>
                    </p>
                    <p><strong>Vacancies:</strong> {renderJobProperty(selectedJob.vacancies)}</p>
                    <p><strong>Application Deadline:</strong> 
                      <span className={isDeadlineApproaching(selectedJob.applicationDeadline) ? 'text-warning fw-bold' : ''}>
                        {' '}{selectedJob.applicationDeadline ? selectedJob.applicationDeadline.toLocaleDateString() : 'Not specified'}
                      </span>
                    </p>
                  </div>
                </div>

                {selectedJob.salary && (
                  <div className="mb-3">
                    <h6>Salary</h6>
                    <p>{renderJobProperty(selectedJob.salary)}</p>
                  </div>
                )}

                <div className="mb-3">
                  <h6>Job Description</h6>
                  <p>{selectedJob.description || 'No description available'}</p>
                </div>

                {selectedJob.requirements && (
                  <div className="mb-3">
                    <h6>Requirements</h6>
                    <p>{renderJobProperty(selectedJob.requirements)}</p>
                  </div>
                )}

                {selectedJob.qualifications && (
                  <div className="mb-3">
                    <h6>Qualifications</h6>
                    <p>{renderJobProperty(selectedJob.qualifications)}</p>
                  </div>
                )}

                {selectedJob.skills && (
                  <div className="mb-3">
                    <h6>Required Skills</h6>
                    <div className="d-flex flex-wrap gap-1">
                      {getJobSkills(selectedJob).map((skill, index) => (
                        <span key={`skill-${index}`} className="badge bg-primary">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setSelectedJob(null)}
                >
                  Close
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setShowApplication(true)}
                >
                  Apply for this Position
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Application Form Modal */}
      {showApplication && selectedJob && (
        <JobApplication
          job={selectedJob}
          onClose={() => {
            setShowApplication(false);
            setSelectedJob(null);
          }}
          onSuccess={() => {
            setShowApplication(false);
            setSelectedJob(null);
            loadApprovedJobs(); // Refresh to show application status
          }}
        />
      )}
    </div>
  );
};

// JobApplication Component - FIXED AUTHENTICATION VERSION
const JobApplication = ({ job, onClose, onSuccess }) => {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    coverLetter: '',
    additionalInfo: ''
  });
  const [formErrors, setFormErrors] = useState({});
  const [hasApplied, setHasApplied] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    loadStudentData();
    checkExistingApplication();
  }, [job]);

  const loadStudentData = async () => {
    try {
      setLoading(true);
      setLoadError('');
      
      // Get current user from multiple possible storage locations
      let currentUser = null;
      
      // Check localStorage first
      try {
        const localUser = localStorage.getItem('currentUser');
        if (localUser) {
          currentUser = JSON.parse(localUser);
        }
      } catch (e) {
        console.log('Error reading from localStorage:', e);
      }
      
      // If not in localStorage, check sessionStorage
      if (!currentUser) {
        try {
          const sessionUser = sessionStorage.getItem('currentUser');
          if (sessionUser) {
            currentUser = JSON.parse(sessionUser);
          }
        } catch (e) {
          console.log('Error reading from sessionStorage:', e);
        }
      }

      // If still no user, check for Firebase auth in window
      if (!currentUser && window.firebaseAuthUser) {
        currentUser = window.firebaseAuthUser;
      }

      if (!currentUser) {
        setLoadError('Please log in to apply for jobs. Make sure you are logged in as a student.');
        setLoading(false);
        return;
      }

      const studentId = currentUser.uid || currentUser.userId;

      if (!studentId) {
        setLoadError('Student authentication required. Please login again.');
        setLoading(false);
        return;
      }

      console.log('Loading student data for ID:', studentId);

      const studentDoc = await getDoc(doc(db, 'students', studentId));
      if (studentDoc.exists()) {
        const studentData = studentDoc.data();
        console.log('Student data loaded:', studentData);
        setStudent({ 
          id: studentDoc.id, 
          fullName: studentData.fullName || 'Not provided',
          email: studentData.email || currentUser.email,
          education: studentData.education || {},
          skills: studentData.skills || [],
          experience: studentData.experience || 0,
          gpa: studentData.gpa || null,
          certificates: studentData.certificates || [],
          ...studentData 
        });
        setLoadError(''); // Clear any previous errors
      } else {
        console.log('Student profile not found in database');
        setLoadError('Student profile not found. Please complete your profile in the Profile section first.');
        
        // Create a basic student object with available data
        setStudent({
          id: studentId,
          fullName: 'Not provided - Please update profile',
          email: currentUser.email || 'Not provided',
          education: {},
          skills: [],
          experience: 0,
          gpa: null,
          certificates: []
        });
      }
    } catch (error) {
      console.error('Error loading student data:', error);
      setLoadError('Error loading student data: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const checkExistingApplication = async () => {
    try {
      let currentUser = null;
      
      // Check multiple storage locations
      try {
        const localUser = localStorage.getItem('currentUser');
        if (localUser) {
          currentUser = JSON.parse(localUser);
        }
      } catch (e) {
        console.log('Error reading from localStorage:', e);
      }
      
      if (!currentUser) {
        try {
          const sessionUser = sessionStorage.getItem('currentUser');
          if (sessionUser) {
            currentUser = JSON.parse(sessionUser);
          }
        } catch (e) {
          console.log('Error reading from sessionStorage:', e);
        }
      }

      if (!currentUser && window.firebaseAuthUser) {
        currentUser = window.firebaseAuthUser;
      }

      const studentId = currentUser?.uid || currentUser?.userId;

      if (!studentId) return;

      const applicationsQuery = query(
        collection(db, 'applications'),
        where('jobId', '==', job.id),
        where('studentId', '==', studentId)
      );
      
      const applicationsSnapshot = await getDocs(applicationsQuery);
      setHasApplied(!applicationsSnapshot.empty);
    } catch (error) {
      console.error('Error checking existing application:', error);
    }
  };

  const validateForm = () => {
    const errors = {};

    if (!formData.coverLetter.trim()) {
      errors.coverLetter = 'Cover letter is required';
    } else if (formData.coverLetter.length < 50) {
      errors.coverLetter = 'Cover letter must be at least 50 characters';
    }

    // Check if student has completed basic profile
    if (student && (!student.fullName || student.fullName === 'Not provided - Please update profile')) {
      errors.profile = 'Please complete your profile with your full name before applying';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      if (formErrors.profile) {
        alert(formErrors.profile);
      }
      return;
    }

    if (!student) {
      alert('Error: Student data not loaded. Please refresh and try again.');
      return;
    }

    if (hasApplied) {
      alert('You have already applied for this position.');
      return;
    }

    // Final check for profile completion
    if (!student.fullName || student.fullName === 'Not provided - Please update profile') {
      alert('Please complete your profile with your full name before applying for jobs.');
      return;
    }

    setSubmitting(true);
    try {
      const applicationData = {
        jobId: job.id,
        jobTitle: job.title,
        companyId: job.companyId,
        companyName: job.companyName,
        studentId: student.id,
        studentName: student.fullName,
        studentEmail: student.email,
        studentEducation: student.education,
        studentSkills: student.skills || [],
        studentExperience: student.experience || 0,
        studentGPA: student.gpa || null,
        studentCertificates: student.certificates || [],
        coverLetter: formData.coverLetter,
        additionalInfo: formData.additionalInfo,
        status: 'pending',
        appliedAt: new Date(),
        updatedAt: new Date()
      };

      await addDoc(collection(db, 'applications'), applicationData);

      alert('Application submitted successfully! The company will review your application.');
      onSuccess();
      
    } catch (error) {
      console.error('Error submitting application:', error);
      alert('Error submitting application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    if (formErrors[field]) {
      setFormErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const handleCompleteProfile = () => {
    onClose();
    // Redirect to profile page
    window.location.href = '/student/profile';
  };

  const handleLoginRedirect = () => {
    onClose();
    // Redirect to login page
    window.location.href = '/login';
  };

  if (loading) {
    return (
      <div className="modal fade show d-block" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
        <div className="modal-dialog">
          <div className="modal-content">
            <div className="modal-body text-center py-4">
              <div className="spinner-border text-primary"></div>
              <p className="mt-2">Loading application form...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loadError && !student) {
    return (
      <div className="modal fade show d-block" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
        <div className="modal-dialog">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Application Error</h5>
              <button type="button" className="btn-close" onClick={onClose}></button>
            </div>
            <div className="modal-body">
              <div className="alert alert-danger">
                <p>{loadError}</p>
              </div>
              <p>Please log in and complete your student profile before applying for jobs.</p>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-primary" onClick={onClose}>
                Close
              </button>
              <button type="button" className="btn btn-success" onClick={handleLoginRedirect}>
                Go to Login
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (hasApplied) {
    return (
      <div className="modal fade show d-block" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
        <div className="modal-dialog">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Already Applied</h5>
              <button type="button" className="btn-close" onClick={onClose}></button>
            </div>
            <div className="modal-body">
              <div className="alert alert-info">
                <p>You have already applied for this position:</p>
                <p><strong>{job.title}</strong> at <strong>{job.companyName}</strong></p>
              </div>
              <p>You can check your application status in your dashboard.</p>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-primary" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal fade show d-block" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">Apply for {job.title}</h5>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>
          
          <div className="modal-body">
            {/* Profile Completion Warning */}
            {student && (!student.fullName || student.fullName === 'Not provided - Please update profile') && (
              <div className="alert alert-warning">
                <strong>Profile Incomplete:</strong> Please complete your profile with your full name before applying.
                <div className="mt-2">
                  <button 
                    type="button" 
                    className="btn btn-sm btn-warning"
                    onClick={handleCompleteProfile}
                  >
                    Complete Profile Now
                  </button>
                </div>
              </div>
            )}

            <div className="card mb-4">
              <div className="card-body">
                <h6>Position Details</h6>
                <p><strong>Company:</strong> {job.companyName}</p>
                <p><strong>Department:</strong> {job.department}</p>
                <p><strong>Location:</strong> {job.location}</p>
                <p><strong>Type:</strong> 
                  <span className="badge bg-info ms-1 text-capitalize">
                    {job.type}
                  </span>
                </p>
              </div>
            </div>

            {student && (
              <div className="card mb-4">
                <div className="card-body">
                  <h6>Your Information</h6>
                  <div className="row">
                    <div className="col-md-6">
                      <p><strong>Name:</strong> 
                        <span className={!student.fullName || student.fullName === 'Not provided - Please update profile' ? 'text-danger' : 'text-success'}>
                          {' '}{student.fullName}
                        </span>
                      </p>
                      <p><strong>Email:</strong> {student.email}</p>
                      {student.education && student.education.level && (
                        <p><strong>Education:</strong> {student.education.level} in {student.education.field}</p>
                      )}
                    </div>
                    <div className="col-md-6">
                      {student.gpa && <p><strong>GPA:</strong> {student.gpa}</p>}
                      {student.experience > 0 && <p><strong>Experience:</strong> {student.experience} years</p>}
                      {student.skills && student.skills.length > 0 && (
                        <p>
                          <strong>Skills:</strong>{' '}
                          {student.skills.slice(0, 3).map((skill, index) => (
                            <span key={`student-skill-${index}`} className="badge bg-primary me-1">{skill}</span>
                          ))}
                          {student.skills.length > 3 && (
                            <span className="badge bg-secondary">+{student.skills.length - 3} more</span>
                          )}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label">
                  Cover Letter *
                  <small className="text-muted ms-1">(Explain why you are a good fit for this position)</small>
                </label>
                <textarea
                  className={`form-control ${formErrors.coverLetter ? 'is-invalid' : ''}`}
                  rows="6"
                  value={formData.coverLetter}
                  onChange={(e) => handleInputChange('coverLetter', e.target.value)}
                  placeholder="Describe your interest in this position, relevant skills and experience, and why you believe you would be a good fit for this role and company..."
                  disabled={!student || !student.fullName || student.fullName === 'Not provided - Please update profile'}
                />
                {formErrors.coverLetter && (
                  <div className="invalid-feedback">{formErrors.coverLetter}</div>
                )}
                <small className="text-muted">
                  {formData.coverLetter.length} characters (minimum 50 required)
                </small>
              </div>

              <div className="mb-3">
                <label className="form-label">
                  Additional Information
                  <small className="text-muted ms-1">(Optional)</small>
                </label>
                <textarea
                  className="form-control"
                  rows="3"
                  value={formData.additionalInfo}
                  onChange={(e) => handleInputChange('additionalInfo', e.target.value)}
                  placeholder="Any additional information you would like to share with the employer..."
                  disabled={!student || !student.fullName || student.fullName === 'Not provided - Please update profile'}
                />
              </div>

              <div className="alert alert-info">
                <small>
                  <strong>Note:</strong> Your profile information (education, skills, experience, and certificates) 
                  will be shared with the employer as part of your application. 
                  Make sure your profile is up to date before applying.
                </small>
              </div>

              <div className="d-flex gap-2">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting || !student || !student.fullName || student.fullName === 'Not provided - Please update profile'}
                >
                  {submitting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Submitting Application...
                    </>
                  ) : (
                    'Submit Application'
                  )}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={onClose}
                  disabled={submitting}
                >
                  Cancel
                </button>
                {(!student || !student.fullName || student.fullName === 'Not provided - Please update profile') && (
                  <button
                    type="button"
                    className="btn btn-warning"
                    onClick={handleCompleteProfile}
                  >
                    Complete Profile First
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobBoard;