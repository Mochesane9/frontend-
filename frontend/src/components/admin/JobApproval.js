import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, getDocs, query, where, orderBy, doc, updateDoc } from 'firebase/firestore';

const JobApproval = () => {
  const [pendingJobs, setPendingJobs] = useState([]);
  const [approvedJobs, setApprovedJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('pending');

  useEffect(() => {
    loadJobs();
  }, []);

  const loadJobs = async () => {
    setLoading(true);
    try {
      // Load pending jobs for approval
      const pendingQuery = query(
        collection(db, 'jobPostings'),
        where('status', '==', 'pending'),
        orderBy('createdAt', 'desc')
      );
      const pendingSnapshot = await getDocs(pendingQuery);
      const pendingData = pendingSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      // Load approved jobs
      const approvedQuery = query(
        collection(db, 'jobPostings'),
        where('status', '==', 'approved'),
        orderBy('createdAt', 'desc')
      );
      const approvedSnapshot = await getDocs(approvedQuery);
      const approvedData = approvedSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      setPendingJobs(pendingData);
      setApprovedJobs(approvedData);
    } catch (error) {
      console.error('Error loading jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveJob = async (jobId) => {
    try {
      await updateDoc(doc(db, 'jobPostings', jobId), {
        status: 'approved',
        approvedAt: new Date(),
        updatedAt: new Date()
      });

      alert('Job approved successfully! It is now visible to students.');
      loadJobs();
    } catch (error) {
      console.error('Error approving job:', error);
      alert('Error approving job. Please try again.');
    }
  };

  const handleRejectJob = async (jobId) => {
    const reason = prompt('Please provide a reason for rejection:');
    if (reason === null) return;

    try {
      await updateDoc(doc(db, 'jobPostings', jobId), {
        status: 'rejected',
        rejectionReason: reason,
        updatedAt: new Date()
      });

      alert('Job rejected successfully.');
      loadJobs();
    } catch (error) {
      console.error('Error rejecting job:', error);
      alert('Error rejecting job. Please try again.');
    }
  };

  const JobCard = ({ job, showActions = false }) => (
    <div className="card mb-3">
      <div className="card-body">
        <div className="row">
          <div className="col-md-8">
            <h6 className="card-title text-primary">{job.title}</h6>
            <p className="card-text mb-1">
              <strong>Company:</strong> {job.companyName}
            </p>
            <p className="card-text mb-1">
              <strong>Department:</strong> {job.department}
            </p>
            <p className="card-text mb-1">
              <strong>Type:</strong> <span className="badge bg-info">{job.type}</span>
            </p>
            <p className="card-text mb-1">
              <strong>Location:</strong> {job.location}
            </p>
            <p className="card-text mb-1">
              <strong>Vacancies:</strong> {job.vacancies}
            </p>
            <p className="card-text mb-2">
              <strong>Deadline:</strong> {new Date(job.applicationDeadline).toLocaleDateString()}
            </p>
            <p className="card-text">
              <strong>Description:</strong> {job.description}
            </p>
          </div>
          <div className="col-md-4">
            <div className="d-flex flex-column h-100">
              <div className="mb-2">
                <strong>Status:</strong>{' '}
                <span className={`badge ${
                  job.status === 'pending' ? 'bg-warning' :
                  job.status === 'approved' ? 'bg-success' : 'bg-danger'
                }`}>
                  {job.status === 'pending' ? 'Pending Approval' :
                   job.status === 'approved' ? 'Approved' : 'Rejected'}
                </span>
              </div>
              <div className="mb-2">
                <strong>Posted:</strong> {job.createdAt?.toDate?.().toLocaleDateString()}
              </div>
              {showActions && (
                <div className="mt-auto">
                  <div className="d-grid gap-2">
                    <button
                      className="btn btn-success btn-sm"
                      onClick={() => handleApproveJob(job.id)}
                    >
                      Approve Job
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleRejectJob(job.id)}
                    >
                      Reject Job
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white border-0">
        <h5 className="mb-0">Job Posting Approval</h5>
        <small className="text-muted">Review and approve job postings from companies</small>
      </div>
      <div className="card-body">
        {/* Tabs */}
        <ul className="nav nav-tabs mb-4">
          <li className="nav-item">
            <button
              className={`nav-link ${activeTab === 'pending' ? 'active' : ''}`}
              onClick={() => setActiveTab('pending')}
            >
              Pending Approval
              <span className="badge bg-warning ms-2">{pendingJobs.length}</span>
            </button>
          </li>
          <li className="nav-item">
            <button
              className={`nav-link ${activeTab === 'approved' ? 'active' : ''}`}
              onClick={() => setActiveTab('approved')}
            >
              Approved Jobs
              <span className="badge bg-success ms-2">{approvedJobs.length}</span>
            </button>
          </li>
        </ul>

        {loading ? (
          <div className="text-center py-4">
            <div className="spinner-border text-primary"></div>
            <p className="mt-2">Loading jobs...</p>
          </div>
        ) : (
          <>
            {activeTab === 'pending' && (
              <div>
                <h6>Jobs Waiting for Approval</h6>
                {pendingJobs.length > 0 ? (
                  pendingJobs.map(job => (
                    <JobCard key={job.id} job={job} showActions={true} />
                  ))
                ) : (
                  <div className="text-center py-4 text-muted">
                    <p>No pending jobs for approval</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'approved' && (
              <div>
                <h6>Approved Jobs (Visible to Students)</h6>
                {approvedJobs.length > 0 ? (
                  approvedJobs.map(job => (
                    <JobCard key={job.id} job={job} showActions={false} />
                  ))
                ) : (
                  <div className="text-center py-4 text-muted">
                    <p>No approved jobs yet</p>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default JobApproval;