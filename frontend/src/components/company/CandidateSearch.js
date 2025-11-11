import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, query, where, getDocs, doc, getDoc, updateDoc, orderBy } from 'firebase/firestore';

const CandidateSearch = () => {
  const [jobApplications, setJobApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [showApplicationModal, setShowApplicationModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');

  // Get current company ID
  const getCurrentCompanyId = () => {
    try {
      const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
      return currentUser?.uid || null;
    } catch (error) {
      console.error('Error getting company ID:', error);
      return null;
    }
  };

  useEffect(() => {
    loadJobApplications();
  }, []);

  const loadJobApplications = async () => {
    setLoading(true);
    try {
      const companyId = getCurrentCompanyId();
      if (!companyId) {
        throw new Error('Please log in as a company.');
      }

      console.log('Loading job applications for company:', companyId);

      // Query job applications for this company
      const applicationsQuery = query(
        collection(db, 'jobApplications'),
        where('companyId', '==', companyId),
        orderBy('appliedAt', 'desc')
      );

      const applicationsSnapshot = await getDocs(applicationsQuery);
      const applicationsData = [];

      for (const appDoc of applicationsSnapshot.docs) {
        const application = appDoc.data();
        const applicationId = appDoc.id;

        // Skip if no student or job ID
        if (!application.studentId || !application.jobId) {
          continue;
        }

        // Get student details
        let studentData = {};
        try {
          const studentDoc = await getDoc(doc(db, 'students', application.studentId));
          if (studentDoc.exists()) {
            studentData = studentDoc.data();
          }
        } catch (error) {
          console.error('Error loading student:', error);
        }

        // Get job details
        let jobData = {};
        try {
          const jobDoc = await getDoc(doc(db, 'jobs', application.jobId));
          if (jobDoc.exists()) {
            jobData = jobDoc.data();
          }
        } catch (error) {
          console.error('Error loading job:', error);
        }

        // Get student's academic transcripts
        let transcripts = [];
        try {
          const transcriptsQuery = query(
            collection(db, 'transcripts'),
            where('studentId', '==', application.studentId)
          );
          const transcriptsSnapshot = await getDocs(transcriptsQuery);
          transcripts = transcriptsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
          console.error('Error loading transcripts:', error);
        }

        // Get student's certificates
        let certificates = [];
        try {
          const certificatesQuery = query(
            collection(db, 'certificates'),
            where('studentId', '==', application.studentId)
          );
          const certificatesSnapshot = await getDocs(certificatesQuery);
          certificates = certificatesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
          console.error('Error loading certificates:', error);
        }

        // Calculate qualification score
        const qualificationScore = calculateQualificationScore(studentData, transcripts, certificates, jobData);

        applicationsData.push({
          id: applicationId,
          studentId: application.studentId,
          jobId: application.jobId,
          studentName: studentData.fullName || studentData.name || 'Unknown Student',
          studentEmail: studentData.email || 'No email',
          studentPhone: studentData.phone || 'No phone',
          jobTitle: jobData.title || 'Unknown Job',
          appliedAt: application.appliedAt || application.createdAt || new Date(),
          status: application.status || 'pending',
          coverLetter: application.coverLetter || '',
          resumeUrl: application.resumeUrl || '',
          qualificationScore: qualificationScore,
          isQualified: qualificationScore >= 70, // 70% threshold for qualified
          transcripts: transcripts,
          certificates: certificates,
          workExperience: studentData.workExperience || [],
          skills: studentData.skills || [],
          ...application
        });
      }

      console.log('Job applications loaded:', applicationsData);
      setJobApplications(applicationsData);

    } catch (error) {
      console.error('Error loading job applications:', error);
      setError('Failed to load job applications: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const calculateQualificationScore = (studentData, transcripts, certificates, jobData) => {
    let score = 0;
    const maxScore = 100;

    // Academic performance (40%)
    if (transcripts.length > 0) {
      const latestTranscript = transcripts[transcripts.length - 1];
      const gpa = latestTranscript.gpa || 0;
      score += (gpa / 4.0) * 40; // Convert GPA to percentage of 40
    }

    // Extra certificates (20%)
    const certificateCount = certificates.length;
    score += Math.min(certificateCount * 5, 20); // 5% per certificate, max 20%

    // Work experience (20%)
    const workExperience = studentData.workExperience || [];
    const experienceYears = workExperience.reduce((total, exp) => {
      return total + (exp.durationYears || 0);
    }, 0);
    score += Math.min(experienceYears * 10, 20); // 10% per year, max 20%

    // Skills match (20%)
    const jobSkills = jobData.requiredSkills || [];
    const studentSkills = studentData.skills || [];
    const matchingSkills = studentSkills.filter(skill => 
      jobSkills.some(jobSkill => 
        jobSkill.toLowerCase().includes(skill.toLowerCase()) || 
        skill.toLowerCase().includes(jobSkill.toLowerCase())
      )
    );
    const skillMatchRatio = jobSkills.length > 0 ? matchingSkills.length / jobSkills.length : 0;
    score += skillMatchRatio * 20;

    return Math.round(score);
  };

  const handleUpdateStatus = async (applicationId, newStatus) => {
    setLoading(true);
    try {
      await updateDoc(doc(db, 'jobApplications', applicationId), {
        status: newStatus,
        updatedAt: new Date(),
        ...(newStatus === 'interview' && { interviewScheduledAt: new Date() }),
        ...(newStatus === 'rejected' && { rejectedAt: new Date() }),
        ...(newStatus === 'hired' && { hiredAt: new Date() })
      });

      // Update student notifications
      const application = jobApplications.find(app => app.id === applicationId);
      if (application) {
        const studentRef = doc(db, 'students', application.studentId);
        await updateDoc(studentRef, {
          notifications: collection(db, 'notifications').add({
            type: 'job_application_update',
            title: `Application Update - ${application.jobTitle}`,
            message: `Your application for ${application.jobTitle} has been updated to: ${newStatus}`,
            read: false,
            createdAt: new Date(),
            companyId: getCurrentCompanyId()
          }),
          updatedAt: new Date()
        });
      }

      setSuccessMessage(`Application status updated to ${newStatus}`);
      loadJobApplications();

    } catch (error) {
      console.error('Error updating application status:', error);
      setError('Failed to update application status: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleViewApplication = (application) => {
    setSelectedApplication(application);
    setShowApplicationModal(true);
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      'pending': { class: 'warning', text: 'Pending' },
      'under_review': { class: 'info', text: 'Under Review' },
      'interview': { class: 'primary', text: 'Interview' },
      'rejected': { class: 'danger', text: 'Rejected' },
      'hired': { class: 'success', text: 'Hired' }
    };
    
    const config = statusConfig[status] || { class: 'secondary', text: status };
    return (
      <span className={`badge bg-${config.class}`}>
        {config.text}
      </span>
    );
  };

  const getQualificationBadge = (score, isQualified) => {
    if (score >= 85) return <span className="badge bg-success">Highly Qualified ({score}%)</span>;
    if (score >= 70) return <span className="badge bg-primary">Qualified ({score}%)</span>;
    if (score >= 50) return <span className="badge bg-warning">Moderately Qualified ({score}%)</span>;
    return <span className="badge bg-danger">Not Qualified ({score}%)</span>;
  };

  const clearMessages = () => {
    setError('');
    setSuccessMessage('');
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    try {
      return new Date(date?.toDate?.() || date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  // Filter applications based on status
  const filteredApplications = filterStatus === 'all' 
    ? jobApplications 
    : jobApplications.filter(app => app.status === filterStatus);

  // Filter only qualified applications for interview consideration
  const qualifiedApplications = filteredApplications.filter(app => app.isQualified);

  if (loading) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body text-center py-5">
          <div className="spinner-border text-primary"></div>
          <p className="mt-2">Loading job applications...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white border-0">
        <h5 className="mb-0">Candidate Applications</h5>
        <small className="text-muted">View and manage job applications from candidates</small>
      </div>

      <div className="card-body">
        {/* Success and Error Messages */}
        {successMessage && (
          <div className="alert alert-success alert-dismissible fade show">
            {successMessage}
            <button type="button" className="btn-close" onClick={clearMessages}></button>
          </div>
        )}

        {error && (
          <div className="alert alert-danger alert-dismissible fade show">
            {error}
            <button type="button" className="btn-close" onClick={clearMessages}></button>
          </div>
        )}

        {/* Filters and Stats */}
        <div className="row mb-4">
          <div className="col-md-6">
            <div className="btn-group">
              <button
                className={`btn btn-outline-primary ${filterStatus === 'all' ? 'active' : ''}`}
                onClick={() => setFilterStatus('all')}
              >
                All Applications ({jobApplications.length})
              </button>
              <button
                className={`btn btn-outline-success ${filterStatus === 'qualified' ? 'active' : ''}`}
                onClick={() => setFilterStatus('qualified')}
              >
                Qualified ({qualifiedApplications.length})
              </button>
            </div>
          </div>
          <div className="col-md-6">
            <select 
              className="form-select"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="under_review">Under Review</option>
              <option value="interview">Interview</option>
              <option value="rejected">Rejected</option>
              <option value="hired">Hired</option>
            </select>
          </div>
        </div>

        {/* Applications List */}
        {filteredApplications.length === 0 ? (
          <div className="text-center py-5">
            <div className="text-muted mb-3">
              <i className="fas fa-briefcase fa-3x"></i>
            </div>
            <h6>No job applications found</h6>
            <p className="text-muted mb-3">
              {filterStatus === 'qualified' 
                ? 'No qualified candidates found for your jobs.' 
                : 'No applications received yet for your job postings.'}
            </p>
            <button 
              className="btn btn-primary"
              onClick={loadJobApplications}
            >
              Refresh Applications
            </button>
          </div>
        ) : (
          <div className="row">
            {(filterStatus === 'qualified' ? qualifiedApplications : filteredApplications).map(application => (
              <div key={application.id} className="col-12 mb-3">
                <div className={`card h-100 ${
                  application.status === 'hired' ? 'border-success' : 
                  application.status === 'interview' ? 'border-primary' : 'border-light'
                }`}>
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <div className="flex-grow-1">
                        <h6 className="card-title mb-1">{application.studentName}</h6>
                        <p className="card-text text-muted mb-1">
                          <strong>Job:</strong> {application.jobTitle}
                        </p>
                        <p className="card-text text-muted mb-1 small">
                          <strong>Email:</strong> {application.studentEmail} |
                          <strong> Phone:</strong> {application.studentPhone}
                        </p>
                        <small className="text-muted">
                          Applied: {formatDate(application.appliedAt)}
                        </small>
                      </div>
                      <div className="text-end">
                        {getStatusBadge(application.status)}
                        <div className="mt-1">
                          {getQualificationBadge(application.qualificationScore, application.isQualified)}
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="mt-3">
                      <div className="btn-group btn-group-sm">
                        <button
                          className="btn btn-outline-primary"
                          onClick={() => handleViewApplication(application)}
                        >
                          View Details
                        </button>
                        {application.status === 'pending' && application.isQualified && (
                          <button
                            className="btn btn-success"
                            onClick={() => handleUpdateStatus(application.id, 'interview')}
                            disabled={loading}
                          >
                            Schedule Interview
                          </button>
                        )}
                        {application.status === 'interview' && (
                          <button
                            className="btn btn-success"
                            onClick={() => handleUpdateStatus(application.id, 'hired')}
                            disabled={loading}
                          >
                            Hire
                          </button>
                        )}
                        {(application.status === 'pending' || application.status === 'interview') && (
                          <button
                            className="btn btn-danger"
                            onClick={() => handleUpdateStatus(application.id, 'rejected')}
                            disabled={loading}
                          >
                            Reject
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Application Details Modal */}
      {showApplicationModal && selectedApplication && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Application Details - {selectedApplication.studentName}</h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => setShowApplicationModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                <div className="row">
                  <div className="col-md-6">
                    <h6>Personal Information</h6>
                    <p><strong>Name:</strong> {selectedApplication.studentName}</p>
                    <p><strong>Email:</strong> {selectedApplication.studentEmail}</p>
                    <p><strong>Phone:</strong> {selectedApplication.studentPhone}</p>
                    <p><strong>Applied For:</strong> {selectedApplication.jobTitle}</p>
                    <p><strong>Applied On:</strong> {formatDate(selectedApplication.appliedAt)}</p>
                  </div>
                  <div className="col-md-6">
                    <h6>Qualification Assessment</h6>
                    <p><strong>Qualification Score:</strong> {selectedApplication.qualificationScore}%</p>
                    <p><strong>Status:</strong> {getStatusBadge(selectedApplication.status)}</p>
                    <p><strong>Qualified:</strong> {selectedApplication.isQualified ? 'Yes' : 'No'}</p>
                  </div>
                </div>

                {selectedApplication.coverLetter && (
                  <div className="mt-3">
                    <h6>Cover Letter</h6>
                    <div className="card">
                      <div className="card-body">
                        <p className="card-text">{selectedApplication.coverLetter}</p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="row mt-3">
                  <div className="col-md-6">
                    <h6>Skills</h6>
                    <div className="d-flex flex-wrap gap-1">
                      {selectedApplication.skills.map((skill, index) => (
                        <span key={index} className="badge bg-secondary">{skill}</span>
                      ))}
                    </div>
                  </div>
                  <div className="col-md-6">
                    <h6>Work Experience</h6>
                    <p>{selectedApplication.workExperience.length} position(s)</p>
                  </div>
                </div>

                {selectedApplication.transcripts.length > 0 && (
                  <div className="mt-3">
                    <h6>Academic Transcripts</h6>
                    <p>{selectedApplication.transcripts.length} transcript(s) available</p>
                  </div>
                )}

                {selectedApplication.certificates.length > 0 && (
                  <div className="mt-3">
                    <h6>Certificates</h6>
                    <p>{selectedApplication.certificates.length} certificate(s) available</p>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowApplicationModal(false)}
                >
                  Close
                </button>
                {selectedApplication.isQualified && selectedApplication.status === 'pending' && (
                  <button
                    type="button"
                    className="btn btn-success"
                    onClick={() => {
                      handleUpdateStatus(selectedApplication.id, 'interview');
                      setShowApplicationModal(false);
                    }}
                    disabled={loading}
                  >
                    Schedule Interview
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CandidateSearch;