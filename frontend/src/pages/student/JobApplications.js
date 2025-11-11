import React, { useState, useEffect } from 'react';
import studentService from '../../services/studentService';

const JobApplications = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    reviewed: 0,
    accepted: 0,
    rejected: 0
  });

  useEffect(() => {
    loadJobApplications();
  }, []);

  const loadJobApplications = async () => {
    try {
      setLoading(true);
      const response = await studentService.getJobApplications();
      console.log('Job applications response:', response);
      setApplications(response.applications || []);
      calculateStats(response.applications || []);
    } catch (error) {
      console.error('Failed to load job applications:', error);
      // For demo purposes, create sample data
      const sampleApplications = createSampleApplications();
      setApplications(sampleApplications);
      calculateStats(sampleApplications);
    } finally {
      setLoading(false);
    }
  };

  const createSampleApplications = () => {
    return [
      {
        id: 'job-app-001',
        jobTitle: 'Software Developer',
        company: 'Tech Solutions Lesotho',
        location: 'Maseru',
        jobType: 'Full-time',
        applicationDate: new Date('2024-01-15'),
        status: 'pending',
        coverLetter: 'I am excited to apply for the Software Developer position...',
        lastUpdated: new Date('2024-01-15')
      },
      {
        id: 'job-app-002',
        jobTitle: 'Business Analyst',
        company: 'Finance Corp Lesotho',
        location: 'Maseru',
        jobType: 'Full-time',
        applicationDate: new Date('2024-01-10'),
        status: 'reviewed',
        coverLetter: 'I am writing to express my interest in the Business Analyst position...',
        lastUpdated: new Date('2024-01-12')
      },
      {
        id: 'job-app-003',
        jobTitle: 'IT Support Specialist',
        company: 'Government IT Department',
        location: 'Maseru',
        jobType: 'Contract',
        applicationDate: new Date('2024-01-05'),
        status: 'accepted',
        coverLetter: 'I am thrilled to apply for the IT Support Specialist role...',
        lastUpdated: new Date('2024-01-08')
      },
      {
        id: 'job-app-004',
        jobTitle: 'Marketing Assistant',
        company: 'Retail Solutions Ltd',
        location: 'Maseru',
        jobType: 'Part-time',
        applicationDate: new Date('2023-12-20'),
        status: 'rejected',
        coverLetter: 'I am writing to apply for the Marketing Assistant position...',
        lastUpdated: new Date('2023-12-28')
      }
    ];
  };

  const calculateStats = (apps) => {
    const stats = {
      total: apps.length,
      pending: apps.filter(app => app.status === 'pending').length,
      reviewed: apps.filter(app => app.status === 'reviewed').length,
      accepted: apps.filter(app => app.status === 'accepted').length,
      rejected: apps.filter(app => app.status === 'rejected').length
    };
    setStats(stats);
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { class: 'bg-warning', label: 'Pending', icon: 'fa-clock' },
      reviewed: { class: 'bg-info', label: 'Under Review', icon: 'fa-eye' },
      accepted: { class: 'bg-success', label: 'Accepted', icon: 'fa-check' },
      rejected: { class: 'bg-danger', label: 'Not Selected', icon: 'fa-times' }
    };
    
    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span className={`badge ${config.class}`}>
        <i className={`fas ${config.icon} me-1`}></i>
        {config.label}
      </span>
    );
  };

  const getStatusTimeline = (application) => {
    const steps = [
      { status: 'pending', label: 'Application Submitted', date: application.applicationDate },
      { status: 'reviewed', label: 'Under Review', date: application.lastUpdated },
      { status: 'accepted', label: 'Offer Extended', date: application.status === 'accepted' ? application.lastUpdated : null },
      { status: 'rejected', label: 'Decision Made', date: application.status === 'rejected' ? application.lastUpdated : null }
    ];

    return (
      <div className="timeline mt-3">
        {steps.map((step, index) => {
          const isCompleted = steps.findIndex(s => s.status === application.status) >= index;
          const isCurrent = step.status === application.status;
          
          return (
            <div key={step.status} className="timeline-item d-flex align-items-center mb-2">
              <div className={`timeline-marker ${isCompleted ? 'bg-primary' : 'bg-light border'} ${isCurrent ? 'current' : ''}`}>
                {isCompleted && <i className="fas fa-check text-white"></i>}
              </div>
              <div className="timeline-content ms-3">
                <small className={`fw-semibold ${isCompleted ? 'text-dark' : 'text-muted'}`}>
                  {step.label}
                </small>
                {step.date && (
                  <small className="text-muted d-block">
                    {new Date(step.date).toLocaleDateString()}
                  </small>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const filteredApplications = applications.filter(app => {
    if (filter === 'all') return true;
    return app.status === filter;
  });

  const handleWithdrawApplication = async (applicationId) => {
    if (window.confirm('Are you sure you want to withdraw this application?')) {
      try {
        // In a real app, you would call an API to withdraw the application
        const updatedApplications = applications.filter(app => app.id !== applicationId);
        setApplications(updatedApplications);
        calculateStats(updatedApplications);
        
        // Show success message
        console.log('Application withdrawn successfully');
      } catch (error) {
        console.error('Failed to withdraw application:', error);
      }
    }
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '400px' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid p-4">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="h4 text-primary mb-1">My Job Applications</h2>
          <p className="text-muted mb-0">Track your job application progress and status</p>
        </div>
        <div className="badge bg-primary fs-6">
          {stats.total} {stats.total === 1 ? 'Application' : 'Applications'}
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="row mb-4">
        <div className="col-md-2 col-6 mb-3">
          <div className="card border-0 bg-primary text-white text-center shadow-sm">
            <div className="card-body py-3">
              <h4 className="mb-0">{stats.total}</h4>
              <small>Total</small>
            </div>
          </div>
        </div>
        <div className="col-md-2 col-6 mb-3">
          <div className="card border-0 bg-warning text-dark text-center shadow-sm">
            <div className="card-body py-3">
              <h4 className="mb-0">{stats.pending}</h4>
              <small>Pending</small>
            </div>
          </div>
        </div>
        <div className="col-md-2 col-6 mb-3">
          <div className="card border-0 bg-info text-white text-center shadow-sm">
            <div className="card-body py-3">
              <h4 className="mb-0">{stats.reviewed}</h4>
              <small>Reviewed</small>
            </div>
          </div>
        </div>
        <div className="col-md-2 col-6 mb-3">
          <div className="card border-0 bg-success text-white text-center shadow-sm">
            <div className="card-body py-3">
              <h4 className="mb-0">{stats.accepted}</h4>
              <small>Accepted</small>
            </div>
          </div>
        </div>
        <div className="col-md-2 col-6 mb-3">
          <div className="card border-0 bg-danger text-white text-center shadow-sm">
            <div className="card-body py-3">
              <h4 className="mb-0">{stats.rejected}</h4>
              <small>Rejected</small>
            </div>
          </div>
        </div>
      </div>

      {/* Filter */}
      <div className="row mb-4">
        <div className="col-md-6">
          <select 
            className="form-select"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All Applications</option>
            <option value="pending">Pending Review</option>
            <option value="reviewed">Under Review</option>
            <option value="accepted">Accepted</option>
            <option value="rejected">Not Selected</option>
          </select>
        </div>
      </div>

      {/* Applications List */}
      <div className="row">
        {filteredApplications.length === 0 ? (
          <div className="col-12 text-center py-5">
            <i className="fas fa-file-alt fa-4x text-muted mb-3"></i>
            <h5 className="text-muted">No job applications found</h5>
            <p className="text-muted">
              {filter === 'all' 
                ? "You haven't applied for any jobs yet." 
                : `No ${filter} applications found.`
              }
            </p>
            {filter === 'all' && (
              <button className="btn btn-primary">
                <i className="fas fa-briefcase me-2"></i>
                Browse Job Opportunities
              </button>
            )}
          </div>
        ) : (
          filteredApplications.map(application => (
            <div key={application.id} className="col-12 mb-4">
              <div className="card shadow-sm border-0">
                <div className="card-header bg-white border-0">
                  <div className="row align-items-center">
                    <div className="col-md-8">
                      <h5 className="card-title text-primary mb-1">{application.jobTitle}</h5>
                      <div className="d-flex flex-wrap gap-2">
                        <span className="text-muted">
                          <i className="fas fa-building me-1"></i>
                          {application.company}
                        </span>
                        <span className="text-muted">
                          <i className="fas fa-map-marker-alt me-1"></i>
                          {application.location}
                        </span>
                        <span className="text-muted">
                          <i className="fas fa-clock me-1"></i>
                          {application.jobType}
                        </span>
                      </div>
                    </div>
                    <div className="col-md-4 text-md-end">
                      {getStatusBadge(application.status)}
                      <div className="mt-2">
                        <small className="text-muted">
                          Applied: {new Date(application.applicationDate).toLocaleDateString()}
                        </small>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="card-body">
                  <div className="row">
                    <div className="col-md-8">
                      <h6 className="fw-semibold mb-2">Application Progress</h6>
                      {getStatusTimeline(application)}
                      
                      {application.coverLetter && (
                        <div className="mt-3">
                          <h6 className="fw-semibold mb-2">Cover Letter</h6>
                          <p className="small text-muted mb-0">
                            {application.coverLetter.length > 200 
                              ? `${application.coverLetter.substring(0, 200)}...` 
                              : application.coverLetter
                            }
                          </p>
                        </div>
                      )}
                    </div>
                    
                    <div className="col-md-4">
                      <div className="d-grid gap-2">
                        <button className="btn btn-outline-primary btn-sm">
                          <i className="fas fa-eye me-2"></i>
                          View Job Details
                        </button>
                        {application.status === 'pending' && (
                          <button 
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => handleWithdrawApplication(application.id)}
                          >
                            <i className="fas fa-times me-2"></i>
                            Withdraw Application
                          </button>
                        )}
                        {(application.status === 'accepted' || application.status === 'reviewed') && (
                          <button className="btn btn-outline-success btn-sm">
                            <i className="fas fa-envelope me-2"></i>
                            Contact Employer
                          </button>
                        )}
                      </div>
                      
                      {application.status === 'accepted' && (
                        <div className="alert alert-success mt-3">
                          <small>
                            <i className="fas fa-trophy me-2"></i>
                            <strong>Congratulations!</strong> You've been selected for this position.
                          </small>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Career Tips */}
      <div className="row mt-4">
        <div className="col-12">
          <div className="alert alert-info">
            <h6><i className="fas fa-lightbulb me-2"></i>Career Application Tips</h6>
            <div className="row">
              <div className="col-md-6">
                <ul className="mb-2 small">
                  <li>Follow up on pending applications after 1-2 weeks</li>
                  <li>Customize your cover letter for each application</li>
                  <li>Keep your profile and documents updated</li>
                </ul>
              </div>
              <div className="col-md-6">
                <ul className="mb-0 small">
                  <li>Prepare for interviews by researching the company</li>
                  <li>Withdraw applications for positions you're no longer interested in</li>
                  <li>Track your application progress regularly</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .timeline-marker {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .timeline-marker.current {
          border: 3px solid #0d6efd;
          background-color: white !important;
        }
        .timeline-marker.current i {
          color: #0d6efd !important;
        }
      `}</style>
    </div>
  );
};

export default JobApplications;