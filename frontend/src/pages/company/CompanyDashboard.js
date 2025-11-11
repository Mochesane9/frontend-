import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { db, storage } from '../../services/firebase';
import { collection, getDocs, query, where, doc, getDoc, setDoc, updateDoc, addDoc, deleteDoc, orderBy } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

const CompanyDashboard = () => {
  const { currentUser, logout } = useAuth();
  const [activeSection, setActiveSection] = useState('overview');
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [companyProfile, setCompanyProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [stats, setStats] = useState({
    activeJobs: 0,
    totalApplicants: 0,
    interviewStage: 0,
    hiredThisMonth: 0
  });

  useEffect(() => {
    if (currentUser) {
      loadCompanyData();
    }
  }, [currentUser]);

  const createCompanyProfile = async () => {
    if (!currentUser) {
      throw new Error('User not authenticated');
    }

    try {
      const profileDoc = await getDoc(doc(db, 'companies', currentUser.uid));
      if (!profileDoc.exists()) {
        await setDoc(doc(db, 'companies', currentUser.uid), {
          name: currentUser.email.split('@')[0] + ' Company',
          description: 'Professional organization',
          phone: '',
          address: '',
          website: '',
          industry: 'Technology',
          size: 'Small Enterprise',
          contactPerson: '',
          contactPosition: '',
          contactEmail: currentUser.email,
          createdAt: new Date(),
          updatedAt: new Date(),
          status: 'approved'
        });
      }
    } catch (error) {
      console.error('Error creating company profile:', error);
      throw error;
    }
  };

  const loadCompanyData = async () => {
    if (!currentUser) {
      showMessage('User authentication required. Please login again.', 'error');
      return;
    }
    
    setLoading(true);
    try {
      await createCompanyProfile();

      const profileDoc = await getDoc(doc(db, 'companies', currentUser.uid));
      if (profileDoc.exists()) {
        const profileData = profileDoc.data();
        setCompanyProfile(profileData);
      }

      const jobsSnapshot = await getDocs(collection(db, 'jobPostings'));
      const jobsData = jobsSnapshot.docs
        .map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate?.() || new Date()
        }))
        .filter(job => job.companyId === currentUser.uid)
        .sort((a, b) => b.createdAt - a.createdAt);

      setJobs(jobsData);
      await loadJobApplications(jobsData);

    } catch (error) {
      console.error('Error loading company data:', error);
      showMessage('Failed to load data: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadJobApplications = async (jobsData) => {
    try {
      const jobIds = jobsData.map(job => job.id);
      let allApplications = [];

      if (jobIds.length > 0) {
        const applicationsSnapshot = await getDocs(collection(db, 'applications'));
        
        for (const appDoc of applicationsSnapshot.docs) {
          const application = appDoc.data();
          if (jobIds.includes(application.jobId)) {
            const applicationId = appDoc.id;

            let studentData = {};
            if (application.studentId) {
              const studentDoc = await getDoc(doc(db, 'students', application.studentId));
              if (studentDoc.exists()) {
                studentData = studentDoc.data();
              }
            }

            allApplications.push({
              id: applicationId,
              candidate: studentData.fullName || 'Unknown Candidate',
              studentEmail: application.studentEmail || 'No email',
              position: application.jobTitle || 'Unknown Position',
              status: application.status || 'pending',
              date: application.appliedAt ? new Date(application.appliedAt.toDate()).toLocaleDateString() : 'N/A',
              matchScore: application.matchScore || '85% Match',
              ...application,
              studentEducation: studentData.education,
              studentExperience: studentData.experience,
              studentGPA: studentData.gpa,
              studentSkills: studentData.skills,
              studentCertificates: studentData.certificates
            });
          }
        }
        
        allApplications.sort((a, b) => new Date(b.appliedAt?.toDate?.() || 0) - new Date(a.appliedAt?.toDate?.() || 0));
      }
      
      setApplications(allApplications);
      calculateStats(jobsData, allApplications);
    } catch (error) {
      console.error('Error loading job applications:', error);
    }
  };

  const calculateStats = (jobsData, applicationsData) => {
    const activeJobs = jobsData.filter(job => job.status === 'active' || job.status === 'approved').length;
    const totalApplicants = applicationsData.length;
    const interviewStage = applicationsData.filter(app => app.status === 'interview').length;
    const hiredThisMonth = applicationsData.filter(app => app.status === 'hired').length;

    setStats({
      activeJobs,
      totalApplicants,
      interviewStage,
      hiredThisMonth
    });
  };

  const showMessage = (msg, type = 'success') => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 5000);
  };

  const handleUpdateApplicationStatus = async (applicationId, status) => {
    try {
      await updateDoc(doc(db, 'applications', applicationId), {
        status: status,
        updatedAt: new Date()
      });
      showMessage(`Application ${status} successfully!`);
      loadCompanyData();
    } catch (error) {
      showMessage('Failed to update application: ' + error.message, 'error');
    }
  };

  const CandidateSearch = () => {
    const [candidates, setCandidates] = useState([]);
    const [filteredCandidates, setFilteredCandidates] = useState([]);
    const [searchLoading, setSearchLoading] = useState(false);
    const [searchFilters, setSearchFilters] = useState({
      education: '',
      skills: '',
      experience: '',
      fieldOfStudy: '',
      minGPA: ''
    });

    useEffect(() => {
      loadCandidates();
    }, []);

    const loadCandidates = async () => {
      setSearchLoading(true);
      try {
        const studentsSnapshot = await getDocs(collection(db, 'students'));
        const candidatesData = studentsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setCandidates(candidatesData);
        setFilteredCandidates(candidatesData);
      } catch (error) {
        console.error('Error loading candidates:', error);
      } finally {
        setSearchLoading(false);
      }
    };

    const handleSearch = () => {
      let filtered = candidates;

      if (searchFilters.education) {
        filtered = filtered.filter(candidate => 
          candidate.education?.level?.toLowerCase().includes(searchFilters.education.toLowerCase())
        );
      }

      if (searchFilters.skills) {
        const skillsArray = searchFilters.skills.split(',').map(skill => skill.trim().toLowerCase());
        filtered = filtered.filter(candidate =>
          candidate.skills?.some(skill => 
            skillsArray.some(searchSkill => skill.toLowerCase().includes(searchSkill))
          )
        );
      }

      if (searchFilters.experience) {
        filtered = filtered.filter(candidate => 
          parseInt(candidate.experience) >= parseInt(searchFilters.experience)
        );
      }

      if (searchFilters.fieldOfStudy) {
        filtered = filtered.filter(candidate =>
          candidate.education?.field?.toLowerCase().includes(searchFilters.fieldOfStudy.toLowerCase())
        );
      }

      if (searchFilters.minGPA) {
        filtered = filtered.filter(candidate =>
          parseFloat(candidate.gpa) >= parseFloat(searchFilters.minGPA)
        );
      }

      setFilteredCandidates(filtered);
    };

    const resetFilters = () => {
      setSearchFilters({
        education: '',
        skills: '',
        experience: '',
        fieldOfStudy: '',
        minGPA: ''
      });
      setFilteredCandidates(candidates);
    };

    return (
      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white border-0">
          <h5 className="mb-0">Candidate Search</h5>
          <p className="text-muted mb-0">Find qualified candidates based on skills and qualifications</p>
        </div>
        <div className="card-body">
          <div className="row mb-4">
            <div className="col-md-3">
              <label className="form-label">Education Level</label>
              <input
                type="text"
                className="form-control"
                placeholder="Bachelor's, Diploma, etc."
                value={searchFilters.education}
                onChange={(e) => setSearchFilters({...searchFilters, education: e.target.value})}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label">Skills</label>
              <input
                type="text"
                className="form-control"
                placeholder="JavaScript, React, Node.js"
                value={searchFilters.skills}
                onChange={(e) => setSearchFilters({...searchFilters, skills: e.target.value})}
              />
            </div>
            <div className="col-md-2">
              <label className="form-label">Experience (years)</label>
              <input
                type="number"
                className="form-control"
                placeholder="2"
                value={searchFilters.experience}
                onChange={(e) => setSearchFilters({...searchFilters, experience: e.target.value})}
              />
            </div>
            <div className="col-md-2">
              <label className="form-label">Min GPA</label>
              <input
                type="number"
                step="0.1"
                className="form-control"
                placeholder="3.0"
                value={searchFilters.minGPA}
                onChange={(e) => setSearchFilters({...searchFilters, minGPA: e.target.value})}
              />
            </div>
            <div className="col-md-2 d-flex align-items-end">
              <div className="d-grid gap-2 w-100">
                <button className="btn btn-primary" onClick={handleSearch}>
                  Search
                </button>
                <button className="btn btn-outline-secondary" onClick={resetFilters}>
                  Reset
                </button>
              </div>
            </div>
          </div>

          {searchLoading ? (
            <div className="text-center py-4">
              <div className="spinner-border text-primary"></div>
              <p className="mt-2">Loading candidates...</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover">
                <thead className="table-light">
                  <tr>
                    <th>Candidate Name</th>
                    <th>Education</th>
                    <th>Field of Study</th>
                    <th>Skills</th>
                    <th>Experience</th>
                    <th>GPA</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCandidates.map(candidate => (
                    <tr key={candidate.id}>
                      <td>
                        <div className="fw-bold">{candidate.fullName || 'Unknown'}</div>
                        <small className="text-muted">{candidate.email}</small>
                      </td>
                      <td>{candidate.education?.level || 'Not specified'}</td>
                      <td>{candidate.education?.field || 'Not specified'}</td>
                      <td>
                        <div className="d-flex flex-wrap gap-1">
                          {candidate.skills?.slice(0, 3).map((skill, index) => (
                            <span key={index} className="badge bg-primary">{skill}</span>
                          ))}
                          {candidate.skills?.length > 3 && (
                            <span className="badge bg-secondary">+{candidate.skills.length - 3} more</span>
                          )}
                        </div>
                      </td>
                      <td>{candidate.experience || '0'} years</td>
                      <td>
                        <span className={`badge ${
                          candidate.gpa >= 3.5 ? 'bg-success' : 
                          candidate.gpa >= 3.0 ? 'bg-warning' : 'bg-danger'
                        }`}>
                          {candidate.gpa || 'N/A'}
                        </span>
                      </td>
                      <td>
                        <button className="btn btn-sm btn-outline-primary">View Profile</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredCandidates.length === 0 && (
                <div className="text-center py-4 text-muted">
                  <p>No candidates found matching your criteria</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  const HiringReports = () => {
    const [reports, setReports] = useState({});
    const [reportsLoading, setReportsLoading] = useState(false);

    useEffect(() => {
      generateReports();
    }, []);

    const generateReports = async () => {
      setReportsLoading(true);
      try {
        const companyId = currentUser?.uid;

        const jobsSnapshot = await getDocs(collection(db, 'jobPostings'));
        const jobsData = jobsSnapshot.docs
          .map(doc => ({ id: doc.id, ...doc.data() }))
          .filter(job => job.companyId === companyId);

        const jobIds = jobsData.map(job => job.id);
        let allApplications = [];

        if (jobIds.length > 0) {
          const applicationsSnapshot = await getDocs(collection(db, 'applications'));
          allApplications = applicationsSnapshot.docs
            .map(doc => ({ id: doc.id, ...doc.data() }))
            .filter(app => jobIds.includes(app.jobId));
        }

        const totalJobs = jobsData.length;
        const activeJobs = jobsData.filter(job => job.status === 'active' || job.status === 'approved').length;
        const totalApplicants = allApplications.length;
        
        const statusBreakdown = {
          pending: allApplications.filter(app => app.status === 'pending').length,
          interview: allApplications.filter(app => app.status === 'interview').length,
          hired: allApplications.filter(app => app.status === 'hired').length,
          rejected: allApplications.filter(app => app.status === 'rejected').length
        };

        const hireRate = totalApplicants > 0 ? (statusBreakdown.hired / totalApplicants * 100).toFixed(1) : 0;

        const jobPerformance = jobsData.map(job => {
          const jobApplications = allApplications.filter(app => app.jobId === job.id);
          return {
            title: job.title,
            applicants: jobApplications.length,
            hired: jobApplications.filter(app => app.status === 'hired').length,
            hireRate: jobApplications.length > 0 ? 
              (jobApplications.filter(app => app.status === 'hired').length / jobApplications.length * 100).toFixed(1) : 0
          };
        }).sort((a, b) => b.applicants - a.applicants);

        setReports({
          totalJobs,
          activeJobs,
          totalApplicants,
          statusBreakdown,
          hireRate,
          jobPerformance: jobPerformance.slice(0, 5),
          generatedAt: new Date().toLocaleString()
        });

      } catch (error) {
        console.error('Error generating reports:', error);
      } finally {
        setReportsLoading(false);
      }
    };

    if (reportsLoading) {
      return (
        <div className="card border-0 shadow-sm">
          <div className="card-body text-center py-5">
            <div className="spinner-border text-primary mb-3"></div>
            <p>Generating hiring reports...</p>
          </div>
        </div>
      );
    }

    return (
      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white border-0 d-flex justify-content-between align-items-center">
          <div>
            <h5 className="mb-0">Hiring Reports & Analytics</h5>
            <small className="text-muted">Generated on: {reports.generatedAt}</small>
          </div>
        </div>
        <div className="card-body">
          <div className="row mb-4">
            <div className="col-md-3 mb-3">
              <div className="card bg-primary text-white">
                <div className="card-body text-center">
                  <h3>{reports.totalJobs || 0}</h3>
                  <small>Total Jobs Posted</small>
                </div>
              </div>
            </div>
            <div className="col-md-3 mb-3">
              <div className="card bg-success text-white">
                <div className="card-body text-center">
                  <h3>{reports.activeJobs || 0}</h3>
                  <small>Active Jobs</small>
                </div>
              </div>
            </div>
            <div className="col-md-3 mb-3">
              <div className="card bg-info text-white">
                <div className="card-body text-center">
                  <h3>{reports.totalApplicants || 0}</h3>
                  <small>Total Applicants</small>
                </div>
              </div>
            </div>
            <div className="col-md-3 mb-3">
              <div className="card bg-warning text-dark">
                <div className="card-body text-center">
                  <h3>{reports.hireRate || 0}%</h3>
                  <small>Overall Hire Rate</small>
                </div>
              </div>
            </div>
          </div>

          <div className="row mb-4">
            <div className="col-md-6">
              <h6>Application Status Breakdown</h6>
              <div className="table-responsive">
                <table className="table table-sm">
                  <thead>
                    <tr>
                      <th>Status</th>
                      <th>Count</th>
                      <th>Percentage</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Pending Review</td>
                      <td>{reports.statusBreakdown?.pending || 0}</td>
                      <td>{reports.totalApplicants ? ((reports.statusBreakdown?.pending / reports.totalApplicants) * 100).toFixed(1) : 0}%</td>
                    </tr>
                    <tr>
                      <td>Interview Stage</td>
                      <td>{reports.statusBreakdown?.interview || 0}</td>
                      <td>{reports.totalApplicants ? ((reports.statusBreakdown?.interview / reports.totalApplicants) * 100).toFixed(1) : 0}%</td>
                    </tr>
                    <tr>
                      <td>Hired</td>
                      <td>{reports.statusBreakdown?.hired || 0}</td>
                      <td>{reports.totalApplicants ? ((reports.statusBreakdown?.hired / reports.totalApplicants) * 100).toFixed(1) : 0}%</td>
                    </tr>
                    <tr>
                      <td>Rejected</td>
                      <td>{reports.statusBreakdown?.rejected || 0}</td>
                      <td>{reports.totalApplicants ? ((reports.statusBreakdown?.rejected / reports.totalApplicants) * 100).toFixed(1) : 0}%</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="col-md-6">
              <h6>Top Performing Jobs</h6>
              {reports.jobPerformance?.length > 0 ? (
                <div className="table-responsive">
                  <table className="table table-sm">
                    <thead>
                      <tr>
                        <th>Job Title</th>
                        <th>Applicants</th>
                        <th>Hired</th>
                        <th>Hire Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reports.jobPerformance.map((job, index) => (
                        <tr key={index}>
                          <td>{job.title}</td>
                          <td>{job.applicants}</td>
                          <td>{job.hired}</td>
                          <td>
                            <span className={`badge ${
                              job.hireRate >= 50 ? 'bg-success' :
                              job.hireRate >= 25 ? 'bg-warning' : 'bg-danger'
                            }`}>
                              {job.hireRate}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-muted">No job performance data available</p>
              )}
            </div>
          </div>

          <div className="d-flex gap-2">
            <button className="btn btn-primary" onClick={generateReports}>
              Refresh Reports
            </button>
          </div>
        </div>
      </div>
    );
  };

  const CompanyProfile = () => {
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [profileForm, setProfileForm] = useState({
      name: '',
      description: '',
      phone: '',
      address: '',
      website: '',
      industry: '',
      size: '',
      contactPerson: '',
      contactPosition: ''
    });

    useEffect(() => {
      if (companyProfile) {
        setProfileForm({
          name: companyProfile.name || '',
          description: companyProfile.description || '',
          phone: companyProfile.phone || '',
          address: companyProfile.address || '',
          website: companyProfile.website || '',
          industry: companyProfile.industry || 'Technology',
          size: companyProfile.size || 'Small Enterprise',
          contactPerson: companyProfile.contactPerson || '',
          contactPosition: companyProfile.contactPosition || ''
        });
      }
    }, [companyProfile]);

    const handleUpdateProfile = async (e) => {
      e.preventDefault();
      setSaving(true);
      try {
        await updateDoc(doc(db, 'companies', currentUser.uid), {
          ...profileForm,
          updatedAt: new Date()
        });
        showMessage('Profile updated successfully!');
        setEditing(false);
        loadCompanyData();
      } catch (error) {
        showMessage('Failed to update profile: ' + error.message, 'error');
      } finally {
        setSaving(false);
      }
    };

    return (
      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white border-0 d-flex justify-content-between align-items-center">
          <div>
            <h5 className="mb-0">Company Profile</h5>
            <small className="text-muted">Manage your company information</small>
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
          <form onSubmit={handleUpdateProfile}>
            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label">Company Name *</label>
                <input
                  type="text"
                  className="form-control"
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({...profileForm, name: e.target.value})}
                  disabled={!editing}
                  required
                />
              </div>

              <div className="col-md-6 mb-3">
                <label className="form-label">Industry *</label>
                <select
                  className="form-control"
                  value={profileForm.industry}
                  onChange={(e) => setProfileForm({...profileForm, industry: e.target.value})}
                  disabled={!editing}
                  required
                >
                  <option value="Technology">Technology</option>
                  <option value="Finance">Finance</option>
                  <option value="Healthcare">Healthcare</option>
                  <option value="Education">Education</option>
                  <option value="Manufacturing">Manufacturing</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="col-md-6 mb-3">
                <label className="form-label">Company Size</label>
                <select
                  className="form-control"
                  value={profileForm.size}
                  onChange={(e) => setProfileForm({...profileForm, size: e.target.value})}
                  disabled={!editing}
                >
                  <option value="Small Enterprise">Small Enterprise</option>
                  <option value="Medium Enterprise">Medium Enterprise</option>
                  <option value="Large Enterprise">Large Enterprise</option>
                  <option value="Multinational">Multinational</option>
                </select>
              </div>

              <div className="col-md-6 mb-3">
                <label className="form-label">Phone Number *</label>
                <input
                  type="tel"
                  className="form-control"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({...profileForm, phone: e.target.value})}
                  disabled={!editing}
                  required
                />
              </div>

              <div className="col-12 mb-3">
                <label className="form-label">Address *</label>
                <input
                  type="text"
                  className="form-control"
                  value={profileForm.address}
                  onChange={(e) => setProfileForm({...profileForm, address: e.target.value})}
                  disabled={!editing}
                  required
                />
              </div>

              <div className="col-12 mb-3">
                <label className="form-label">Company Description</label>
                <textarea
                  className="form-control"
                  rows="4"
                  value={profileForm.description}
                  onChange={(e) => setProfileForm({...profileForm, description: e.target.value})}
                  disabled={!editing}
                />
              </div>

              <div className="col-md-6 mb-3">
                <label className="form-label">Website</label>
                <input
                  type="url"
                  className="form-control"
                  value={profileForm.website}
                  onChange={(e) => setProfileForm({...profileForm, website: e.target.value})}
                  disabled={!editing}
                />
              </div>

              <div className="col-md-6 mb-3">
                <label className="form-label">Contact Person</label>
                <input
                  type="text"
                  className="form-control"
                  value={profileForm.contactPerson}
                  onChange={(e) => setProfileForm({...profileForm, contactPerson: e.target.value})}
                  disabled={!editing}
                />
              </div>
            </div>

            {editing && (
              <div className="d-flex gap-2">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setEditing(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    );
  };

  const JobApplications = () => {
    const [selectedApplication, setSelectedApplication] = useState(null);

    const getStatusBadge = (status) => {
      const statusConfig = {
        'pending': { class: 'bg-warning', text: 'Under Review' },
        'interview': { class: 'bg-info', text: 'Interview' },
        'hired': { class: 'bg-success', text: 'Hired' },
        'rejected': { class: 'bg-danger', text: 'Rejected' }
      };
      
      const config = statusConfig[status] || statusConfig.pending;
      return <span className={`badge ${config.class}`}>{config.text}</span>;
    };

    return (
      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white border-0">
          <h5 className="mb-0">Job Applications</h5>
          <small className="text-muted">Review applications from students</small>
        </div>
        <div className="card-body">
          <div className="table-responsive">
            <table className="table table-hover">
              <thead className="table-light">
                <tr>
                  <th>Applicant</th>
                  <th>Position</th>
                  <th>Education</th>
                  <th>Experience</th>
                  <th>Applied Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map(application => (
                  <tr key={application.id}>
                    <td>
                      <div className="fw-bold">{application.candidate}</div>
                      <small className="text-muted">{application.studentEmail}</small>
                    </td>
                    <td>{application.position}</td>
                    <td>
                      {application.studentEducation?.level} 
                      {application.studentEducation?.field && ` in ${application.studentEducation.field}`}
                    </td>
                    <td>{application.studentExperience || 0} years</td>
                    <td>{application.date}</td>
                    <td>{getStatusBadge(application.status)}</td>
                    <td>
                      <button 
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => setSelectedApplication(application)}
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {applications.length === 0 && (
              <div className="text-center py-4 text-muted">
                <p>No applications received yet</p>
                <small>Applications will appear here once students start applying to your jobs</small>
              </div>
            )}
          </div>
        </div>

        {selectedApplication && (
          <div className="modal fade show d-block" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
            <div className="modal-dialog modal-lg">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title">
                    Application Review - {selectedApplication.candidate}
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setSelectedApplication(null)}
                  ></button>
                </div>
                <div className="modal-body">
                  <div className="row mb-4">
                    <div className="col-md-6">
                      <h6>Applicant Information</h6>
                      <p><strong>Name:</strong> {selectedApplication.candidate}</p>
                      <p><strong>Email:</strong> {selectedApplication.studentEmail}</p>
                      <p><strong>Education:</strong> {selectedApplication.studentEducation?.level} in {selectedApplication.studentEducation?.field}</p>
                      <p><strong>GPA:</strong> {selectedApplication.studentGPA || 'Not specified'}</p>
                      <p><strong>Experience:</strong> {selectedApplication.studentExperience || 0} years</p>
                    </div>
                    <div className="col-md-6">
                      <h6>Position Details</h6>
                      <p><strong>Job Title:</strong> {selectedApplication.position}</p>
                      <p><strong>Applied:</strong> {selectedApplication.date}</p>
                      <p><strong>Current Status:</strong> {getStatusBadge(selectedApplication.status)}</p>
                    </div>
                  </div>

                  {selectedApplication.studentSkills && selectedApplication.studentSkills.length > 0 && (
                    <div className="mb-3">
                      <h6>Skills</h6>
                      <div className="d-flex flex-wrap gap-1">
                        {selectedApplication.studentSkills.map((skill, index) => (
                          <span key={index} className="badge bg-primary">{skill}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedApplication.coverLetter && (
                    <div className="mb-3">
                      <h6>Cover Letter</h6>
                      <div className="border p-3 bg-light rounded">
                        {selectedApplication.coverLetter}
                      </div>
                    </div>
                  )}
                </div>
                <div className="modal-footer">
                  <div className="d-flex gap-2">
                    <button
                      className="btn btn-success"
                      onClick={() => handleUpdateApplicationStatus(selectedApplication.id, 'interview')}
                    >
                      Schedule Interview
                    </button>
                    <button
                      className="btn btn-primary"
                      onClick={() => handleUpdateApplicationStatus(selectedApplication.id, 'hired')}
                    >
                      Hire Candidate
                    </button>
                    <button
                      className="btn btn-danger"
                      onClick={() => handleUpdateApplicationStatus(selectedApplication.id, 'rejected')}
                    >
                      Reject Application
                    </button>
                    <button
                      className="btn btn-outline-secondary"
                      onClick={() => setSelectedApplication(null)}
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const JobPosting = () => {
    const [showForm, setShowForm] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [newJob, setNewJob] = useState({
      title: '',
      description: '',
      department: '',
      type: 'full-time',
      location: '',
      salary: '',
      requirements: '',
      qualifications: '',
      skills: '',
      applicationDeadline: '',
      vacancies: 1
    });

    const handleSubmit = async (e) => {
      e.preventDefault();
      setSubmitting(true);
      try {
        const jobData = {
          ...newJob,
          companyId: currentUser.uid,
          companyName: companyProfile?.name || 'Our Company',
          status: 'pending',
          createdAt: new Date(),
          updatedAt: new Date(),
          applicationsCount: 0,
          views: 0,
          isActive: false,
          approved: false,
          approvedAt: null,
          approvedBy: null
        };

        await addDoc(collection(db, 'jobPostings'), jobData);

        showMessage('Job posted successfully! Waiting for admin approval.');
        setShowForm(false);
        setNewJob({
          title: '',
          description: '',
          department: '',
          type: 'full-time',
          location: '',
          salary: '',
          requirements: '',
          qualifications: '',
          skills: '',
          applicationDeadline: '',
          vacancies: 1
        });
        loadCompanyData();
      } catch (error) {
        showMessage('Failed to post job: ' + error.message, 'error');
      } finally {
        setSubmitting(false);
      }
    };

    const handleDeleteJob = async (jobId) => {
      if (!window.confirm('Are you sure you want to delete this job posting?')) {
        return;
      }

      try {
        await deleteDoc(doc(db, 'jobPostings', jobId));
        showMessage('Job posting deleted successfully');
        loadCompanyData();
      } catch (error) {
        showMessage('Failed to delete job: ' + error.message, 'error');
      }
    };

    const handleCloseJob = async (jobId) => {
      try {
        await updateDoc(doc(db, 'jobPostings', jobId), {
          status: 'closed',
          updatedAt: new Date()
        });
        showMessage('Job closed successfully!');
        loadCompanyData();
      } catch (error) {
        showMessage('Failed to close job: ' + error.message, 'error');
      }
    };

    const getStatusBadge = (status) => {
      const statusConfig = {
        'pending': { class: 'bg-warning', text: 'Pending Approval' },
        'approved': { class: 'bg-success', text: 'Active' },
        'rejected': { class: 'bg-danger', text: 'Rejected' },
        'closed': { class: 'bg-secondary', text: 'Closed' }
      };
      
      const config = statusConfig[status] || statusConfig.pending;
      return <span className={`badge ${config.class}`}>{config.text}</span>;
    };

    return (
      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white border-0 d-flex justify-content-between align-items-center">
          <h5 className="mb-0">Job Posting Management</h5>
          <button 
            className="btn btn-primary"
            onClick={() => setShowForm(true)}
          >
            Post New Job
          </button>
        </div>

        <div className="card-body">
          {showForm && (
            <div className="card mb-4 border-primary">
              <div className="card-header bg-primary text-white">
                <h6 className="mb-0">Post New Job Vacancy</h6>
              </div>
              <div className="card-body">
                <form onSubmit={handleSubmit}>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Job Title *</label>
                      <input
                        type="text"
                        className="form-control"
                        value={newJob.title}
                        onChange={(e) => setNewJob({...newJob, title: e.target.value})}
                        placeholder="Software Developer"
                        required
                      />
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label">Department *</label>
                      <input
                        type="text"
                        className="form-control"
                        value={newJob.department}
                        onChange={(e) => setNewJob({...newJob, department: e.target.value})}
                        placeholder="IT"
                        required
                      />
                    </div>

                    <div className="col-12 mb-3">
                      <label className="form-label">Job Description *</label>
                      <textarea
                        className="form-control"
                        rows="4"
                        value={newJob.description}
                        onChange={(e) => setNewJob({...newJob, description: e.target.value})}
                        placeholder="Detailed job description..."
                        required
                      />
                    </div>

                    <div className="col-md-4 mb-3">
                      <label className="form-label">Job Type</label>
                      <select
                        className="form-control"
                        value={newJob.type}
                        onChange={(e) => setNewJob({...newJob, type: e.target.value})}
                      >
                        <option value="full-time">Full Time</option>
                        <option value="part-time">Part Time</option>
                        <option value="contract">Contract</option>
                        <option value="internship">Internship</option>
                        <option value="remote">Remote</option>
                      </select>
                    </div>

                    <div className="col-md-4 mb-3">
                      <label className="form-label">Location</label>
                      <input
                        type="text"
                        className="form-control"
                        value={newJob.location}
                        onChange={(e) => setNewJob({...newJob, location: e.target.value})}
                        placeholder="Maseru"
                      />
                    </div>

                    <div className="col-md-4 mb-3">
                      <label className="form-label">Salary Range</label>
                      <input
                        type="text"
                        className="form-control"
                        value={newJob.salary}
                        onChange={(e) => setNewJob({...newJob, salary: e.target.value})}
                        placeholder="M5000-M8000"
                      />
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label">Application Deadline</label>
                      <input
                        type="date"
                        className="form-control"
                        value={newJob.applicationDeadline}
                        onChange={(e) => setNewJob({...newJob, applicationDeadline: e.target.value})}
                        min={new Date().toISOString().split('T')[0]}
                      />
                    </div>

                    <div className="col-md-6 mb-3">
                      <label className="form-label">Number of Vacancies</label>
                      <input
                        type="number"
                        className="form-control"
                        value={newJob.vacancies}
                        onChange={(e) => setNewJob({...newJob, vacancies: parseInt(e.target.value)})}
                        min="1"
                      />
                    </div>

                    <div className="col-12 mb-3">
                      <label className="form-label">Required Skills</label>
                      <input
                        type="text"
                        className="form-control"
                        value={newJob.skills}
                        onChange={(e) => setNewJob({...newJob, skills: e.target.value})}
                        placeholder="JavaScript, React, Node.js"
                      />
                    </div>

                    <div className="col-12 mb-3">
                      <label className="form-label">Qualifications</label>
                      <textarea
                        className="form-control"
                        rows="3"
                        value={newJob.qualifications}
                        onChange={(e) => setNewJob({...newJob, qualifications: e.target.value})}
                        placeholder="Educational and professional qualifications required..."
                      />
                    </div>

                    <div className="col-12 mb-3">
                      <label className="form-label">Requirements</label>
                      <textarea
                        className="form-control"
                        rows="3"
                        value={newJob.requirements}
                        onChange={(e) => setNewJob({...newJob, requirements: e.target.value})}
                        placeholder="Specific requirements for this position..."
                      />
                    </div>
                  </div>

                  <div className="d-flex gap-2">
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={submitting}
                    >
                      {submitting ? 'Posting...' : 'Post Job for Approval'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowForm(false)}
                      disabled={submitting}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          <div className="table-responsive">
            <table className="table table-hover">
              <thead className="table-light">
                <tr>
                  <th>Job Title</th>
                  <th>Department</th>
                  <th>Type</th>
                  <th>Applicants</th>
                  <th>Status</th>
                  <th>Posted Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map(job => (
                  <tr key={job.id}>
                    <td>
                      <div className="fw-bold">{job.title}</div>
                      <small className="text-muted">{job.location}</small>
                    </td>
                    <td>{job.department}</td>
                    <td>
                      <span className="badge bg-info text-capitalize">
                        {job.type}
                      </span>
                    </td>
                    <td>
                      <span className="fw-bold">{job.applicationsCount || 0}</span>
                    </td>
                    <td>
                      {getStatusBadge(job.status)}
                    </td>
                    <td>
                      {job.createdAt?.toDate?.().toLocaleDateString() || 'N/A'}
                    </td>
                    <td>
                      <div className="btn-group btn-group-sm">
                        <button className="btn btn-outline-primary">
                          View
                        </button>
                        <button 
                          className="btn btn-outline-danger"
                          onClick={() => handleDeleteJob(job.id)}
                          disabled={job.status === 'approved'}
                        >
                          Delete
                        </button>
                        {job.status === 'active' && (
                          <button 
                            className="btn btn-outline-warning"
                            onClick={() => handleCloseJob(job.id)}
                          >
                            Close
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {jobs.length === 0 && (
              <div className="text-center py-4 text-muted">
                <p>No job postings found</p>
                <button 
                  className="btn btn-primary"
                  onClick={() => setShowForm(true)}
                >
                  Post Your First Job
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderOverview = () => (
    <div className="row mt-4">
      {message && (
        <div className="col-12 mb-4">
          <div className={`alert ${message.includes('Failed') ? 'alert-danger' : 'alert-success'} alert-dismissible fade show`}>
            {message}
            <button type="button" className="btn-close" onClick={() => setMessage('')}></button>
          </div>
        </div>
      )}

      <div className="col-md-3 mb-4">
        <div className="card border-0 bg-primary text-white shadow-sm">
          <div className="card-body text-center">
            <h3 className="mb-0">{stats.activeJobs}</h3>
            <small>Active Job Postings</small>
          </div>
        </div>
      </div>
      <div className="col-md-3 mb-4">
        <div className="card border-0 bg-success text-white shadow-sm">
          <div className="card-body text-center">
            <h3 className="mb-0">{stats.totalApplicants}</h3>
            <small>Total Applicants</small>
          </div>
        </div>
      </div>
      <div className="col-md-3 mb-4">
        <div className="card border-0 bg-warning text-dark shadow-sm">
          <div className="card-body text-center">
            <h3 className="mb-0">{stats.interviewStage}</h3>
            <small>Interview Stage</small>
          </div>
        </div>
      </div>
      <div className="col-md-3 mb-4">
        <div className="card border-0 bg-info text-white shadow-sm">
          <div className="card-body text-center">
            <h3 className="mb-0">{stats.hiredThisMonth}</h3>
            <small>Hired This Month</small>
          </div>
        </div>
      </div>

      <div className="col-lg-8 mb-4">
        <div className="card border-0 shadow-sm h-100">
          <div className="card-header bg-white border-0 d-flex justify-content-between align-items-center">
            <h5 className="mb-0">Recent Applications</h5>
            <button 
              className="btn btn-sm btn-outline-primary"
              onClick={() => setActiveSection('applicants')}
            >
              View All
            </button>
          </div>
          <div className="card-body">
            <div className="table-responsive">
              <table className="table table-hover">
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Position</th>
                    <th>Applied</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.slice(0, 5).map(app => (
                    <tr key={app.id}>
                      <td>
                        <div className="fw-bold">{app.candidate}</div>
                        <small className="text-muted">{app.studentEmail}</small>
                      </td>
                      <td>{app.position}</td>
                      <td>{app.date}</td>
                      <td>
                        <span className={`badge ${
                          app.status === 'hired' ? 'bg-success' :
                          app.status === 'rejected' ? 'bg-danger' :
                          app.status === 'interview' ? 'bg-warning' : 'bg-secondary'
                        }`}>
                          {app.status}
                        </span>
                      </td>
                      <td>
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => setActiveSection('applicants')}
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                  {applications.length === 0 && (
                    <tr>
                      <td colSpan="5" className="text-center text-muted py-3">
                        No applications received yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <div className="col-lg-4 mb-4">
        <div className="card border-0 shadow-sm h-100">
          <div className="card-header bg-white border-0">
            <h5 className="mb-0">Quick Actions</h5>
          </div>
          <div className="card-body">
            <div className="d-grid gap-2">
              <button 
                className="btn btn-outline-primary text-start p-3" 
                onClick={() => setActiveSection('jobs')}
              >
                <div className="fw-bold">Post New Job</div>
                <small className="text-muted">Create new job opportunity</small>
              </button>
              <button 
                className="btn btn-outline-success text-start p-3" 
                onClick={() => setActiveSection('jobs')}
              >
                <div className="fw-bold">Manage Job Listings</div>
                <small className="text-muted">View and edit active jobs</small>
              </button>
              <button 
                className="btn btn-outline-info text-start p-3" 
                onClick={() => setActiveSection('candidates')}
              >
                <div className="fw-bold">Candidate Search</div>
                <small className="text-muted">Find qualified candidates</small>
              </button>
              <button 
                className="btn btn-outline-warning text-start p-3" 
                onClick={() => setActiveSection('profile')}
              >
                <div className="fw-bold">Company Profile</div>
                <small className="text-muted">Update company information</small>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="col-12">
        <div className="card border-0 shadow-sm">
          <div className="card-header bg-white border-0">
            <h5 className="mb-0">Active Job Postings</h5>
          </div>
          <div className="card-body">
            <div className="row">
              {jobs.filter(job => job.status === 'active' || job.status === 'approved').slice(0, 3).map(job => (
                <div key={job.id} className="col-md-4 mb-3">
                  <div className="card border">
                    <div className="card-body">
                      <h6 className="card-title">{job.title}</h6>
                      <p className="card-text small text-muted mb-1">Department: {job.department}</p>
                      <p className="card-text small text-muted mb-2">
                        Applicants: {job.applicationsCount || 0}
                      </p>
                      <div className="d-flex justify-content-between align-items-center">
                        <span className={`badge ${
                          job.status === 'approved' ? 'bg-success' : 
                          job.status === 'active' ? 'bg-primary' : 'bg-secondary'
                        }`}>
                          {job.status}
                        </span>
                        <button 
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => setActiveSection('applicants')}
                        >
                          View Applicants
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {jobs.filter(job => job.status === 'active' || job.status === 'approved').length === 0 && (
                <div className="col-12 text-center py-4">
                  <p className="text-muted">No active job postings</p>
                  <button 
                    className="btn btn-primary" 
                    onClick={() => setActiveSection('jobs')}
                  >
                    Post Your First Job
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-vh-100 bg-light">
      <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow">
        <div className="container-fluid">
          <span className="navbar-brand fw-bold">Company Portal</span>
          <div className="navbar-nav ms-auto">
            <button 
              className={`nav-link btn btn-link text-white me-2 ${activeSection === 'overview' ? 'active fw-bold' : ''}`}
              onClick={() => setActiveSection('overview')}
            >
              Dashboard
            </button>
            <button 
              className={`nav-link btn btn-link text-white me-2 ${activeSection === 'jobs' ? 'active fw-bold' : ''}`}
              onClick={() => setActiveSection('jobs')}
            >
              Job Postings
            </button>
            <button 
              className={`nav-link btn btn-link text-white me-2 ${activeSection === 'applicants' ? 'active fw-bold' : ''}`}
              onClick={() => setActiveSection('applicants')}
            >
              Applicant Management
            </button>
            <button 
              className={`nav-link btn btn-link text-white me-2 ${activeSection === 'candidates' ? 'active fw-bold' : ''}`}
              onClick={() => setActiveSection('candidates')}
            >
              Candidate Search
            </button>
            <button 
              className={`nav-link btn btn-link text-white me-2 ${activeSection === 'reports' ? 'active fw-bold' : ''}`}
              onClick={() => setActiveSection('reports')}
            >
              Hiring Reports
            </button>
            <button 
              className={`nav-link btn btn-link text-white me-2 ${activeSection === 'profile' ? 'active fw-bold' : ''}`}
              onClick={() => setActiveSection('profile')}
            >
              Company Profile
            </button>
            <div className="nav-item dropdown">
              <button className="btn btn-outline-light dropdown-toggle" data-bs-toggle="dropdown">
                {currentUser ? currentUser.email : 'Company User'}
              </button>
              <ul className="dropdown-menu">
                <li><button className="dropdown-item" onClick={logout}>Logout</button></li>
              </ul>
            </div>
          </div>
        </div>
      </nav>

      <div className="container-fluid p-4">
        {message && (
          <div className="mb-4">
            <div className={`alert ${message.includes('Failed') ? 'alert-danger' : 'alert-success'} alert-dismissible fade show`}>
              {message}
              <button type="button" className="btn-close" onClick={() => setMessage('')}></button>
            </div>
          </div>
        )}

        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h2 className="h4 text-primary mb-1">
              {activeSection === 'overview' && 'Company Dashboard'}
              {activeSection === 'jobs' && 'Job Posting Management'}
              {activeSection === 'applicants' && 'Applicant Management'}
              {activeSection === 'candidates' && 'Candidate Search'}
              {activeSection === 'reports' && 'Hiring Reports & Analytics'}
              {activeSection === 'profile' && 'Company Profile'}
            </h2>
            <p className="text-muted mb-0">
              Employer Recruitment and Talent Management Portal
            </p>
          </div>
          <div className="text-muted small">
            Company: {companyProfile?.name || 'Loading...'}
          </div>
        </div>

        {loading && activeSection === 'overview' && (
          <div className="text-center py-4">
            <div className="spinner-border text-primary"></div>
            <p className="mt-2">Loading company data...</p>
          </div>
        )}

        {!loading && activeSection === 'overview' && renderOverview()}
        {activeSection === 'jobs' && <JobPosting />}
        {activeSection === 'applicants' && <JobApplications />}
        {activeSection === 'candidates' && <CandidateSearch />}
        {activeSection === 'reports' && <HiringReports />}
        {activeSection === 'profile' && <CompanyProfile />}
      </div>

      <footer className="bg-dark text-white py-5 mt-5">
        <div className="container-fluid">
          <div className="row">
            <div className="col-lg-4 mb-4">
              <h5 className="fw-bold mb-3">Career Guidance Lesotho</h5>
              <p className="text-light">Connecting talented students with leading employers in Lesotho. Building the future workforce through meaningful career opportunities.</p>
              <div className="d-flex gap-3 mt-3">
                <a href="#" className="text-white"><i className="bi bi-facebook"></i></a>
                <a href="#" className="text-white"><i className="bi bi-twitter"></i></a>
                <a href="#" className="text-white"><i className="bi bi-linkedin"></i></a>
                <a href="#" className="text-white"><i className="bi bi-instagram"></i></a>
              </div>
            </div>
            
            <div className="col-lg-2 mb-4">
              <h6 className="fw-bold mb-3">Quick Links</h6>
              <ul className="list-unstyled">
                <li className="mb-2"><a href="#" className="text-light text-decoration-none">Home</a></li>
                <li className="mb-2"><a href="#" className="text-light text-decoration-none">About Us</a></li>
                <li className="mb-2"><a href="#" className="text-light text-decoration-none">Services</a></li>
                <li className="mb-2"><a href="#" className="text-light text-decoration-none">Contact</a></li>
              </ul>
            </div>
            
            <div className="col-lg-3 mb-4">
              <h6 className="fw-bold mb-3">Employer Resources</h6>
              <ul className="list-unstyled">
                <li className="mb-2"><a href="#" className="text-light text-decoration-none">Post a Job</a></li>
                <li className="mb-2"><a href="#" className="text-light text-decoration-none">Browse Candidates</a></li>
                <li className="mb-2"><a href="#" className="text-light text-decoration-none">Hiring Tips</a></li>
                <li className="mb-2"><a href="#" className="text-light text-decoration-none">Employer Guidelines</a></li>
              </ul>
            </div>
            
            <div className="col-lg-3 mb-4">
              <h6 className="fw-bold mb-3">Contact Info</h6>
              <ul className="list-unstyled text-light">
                <li className="mb-2">
                  <i className="bi bi-geo-alt me-2"></i>
                  Maseru, Lesotho
                </li>
                <li className="mb-2">
                  <i className="bi bi-envelope me-2"></i>
                  info-careerguidance.co.ls
                </li>
                <li className="mb-2">
                  <i className="bi bi-telephone me-2"></i>
                  +266 1234 5678
                </li>
                <li className="mb-2">
                  <i className="bi bi-clock me-2"></i>
                  Mon - Fri: 8:00 AM - 5:00 PM
                </li>
              </ul>
            </div>
          </div>
          
          <hr className="my-4 bg-light" />
          
          <div className="row align-items-center">
            <div className="col-md-6">
              <p className="mb-0">&copy; 2025 Career Guidance Lesotho. All rights reserved.</p>
            </div>
           
          </div>
        </div>
      </footer>
    </div>
  );
};

export default CompanyDashboard;