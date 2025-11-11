import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';

const AdmissionApproval = () => {
  const [pendingAdmissions, setPendingAdmissions] = useState([]);
  const [approvedAdmissions, setApprovedAdmissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('pending');

  useEffect(() => {
    loadAdmissions();
  }, []);

  const loadAdmissions = async () => {
    setLoading(true);
    try {
      // Load all admissions
      const admissionsSnapshot = await getDocs(collection(db, 'admissions'));
      const allAdmissions = admissionsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        publishedAt: doc.data().publishedAt?.toDate?.() || new Date()
      }));

      const pending = allAdmissions.filter(admission => admission.status === 'pending');
      const approved = allAdmissions.filter(admission => admission.status === 'approved');

      setPendingAdmissions(pending);
      setApprovedAdmissions(approved);
    } catch (error) {
      console.error('Error loading admissions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveAdmission = async (admissionId) => {
    try {
      await updateDoc(doc(db, 'admissions', admissionId), {
        status: 'approved',
        approvedAt: new Date(),
        approvedBy: 'Admin',
        updatedAt: new Date()
      });

      alert('Admission published successfully! It is now visible to students.');
      loadAdmissions();
    } catch (error) {
      console.error('Error approving admission:', error);
      alert('Error approving admission. Please try again.');
    }
  };

  const handleRejectAdmission = async (admissionId) => {
    const reason = prompt('Please provide a reason for rejection:');
    if (reason === null) return;

    try {
      await updateDoc(doc(db, 'admissions', admissionId), {
        status: 'rejected',
        rejectionReason: reason,
        updatedAt: new Date()
      });

      alert('Admission rejected successfully.');
      loadAdmissions();
    } catch (error) {
      console.error('Error rejecting admission:', error);
      alert('Error rejecting admission. Please try again.');
    }
  };

  const AdmissionCard = ({ admission, showActions = false }) => (
    <div className="card mb-3">
      <div className="card-body">
        <div className="row">
          <div className="col-md-8">
            <h6 className="card-title text-primary">{admission.programName}</h6>
            <p className="card-text mb-1">
              <strong>Institution:</strong> {admission.institutionName}
            </p>
            <p className="card-text mb-1">
              <strong>Academic Year:</strong> {admission.academicYear}
            </p>
            <p className="card-text mb-1">
              <strong>Intake:</strong> {admission.intakePeriod}
            </p>
            <p className="card-text mb-1">
              <strong>Available Spaces:</strong> {admission.availableSpaces}
            </p>
            <p className="card-text mb-2">
              <strong>Application Deadline:</strong> {admission.applicationDeadline ? new Date(admission.applicationDeadline).toLocaleDateString() : 'Not specified'}
            </p>
            <p className="card-text">
              <strong>Description:</strong> {admission.description}
            </p>
          </div>
          <div className="col-md-4">
            <div className="d-flex flex-column h-100">
              <div className="mb-2">
                <strong>Status:</strong>{' '}
                <span className={`badge ${
                  admission.status === 'pending' ? 'bg-warning' :
                  admission.status === 'approved' ? 'bg-success' : 'bg-danger'
                }`}>
                  {admission.status === 'pending' ? 'Pending Approval' :
                   admission.status === 'approved' ? 'Approved' : 'Rejected'}
                </span>
              </div>
              <div className="mb-2">
                <strong>Published:</strong> {admission.publishedAt.toLocaleDateString()}
              </div>
              {showActions && (
                <div className="mt-auto">
                  <div className="d-grid gap-2">
                    <button
                      className="btn btn-success btn-sm"
                      onClick={() => handleApproveAdmission(admission.id)}
                    >
                      Approve Admission
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleRejectAdmission(admission.id)}
                    >
                      Reject Admission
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
        <h5 className="mb-0">Admission Publication Approval</h5>
        <small className="text-muted">Review and approve admissions published by institutions</small>
      </div>
      <div className="card-body">
        <ul className="nav nav-tabs mb-4">
          <li className="nav-item">
            <button
              className={`nav-link ${activeTab === 'pending' ? 'active' : ''}`}
              onClick={() => setActiveTab('pending')}
            >
              Pending Approval
              <span className="badge bg-warning ms-2">{pendingAdmissions.length}</span>
            </button>
          </li>
          <li className="nav-item">
            <button
              className={`nav-link ${activeTab === 'approved' ? 'active' : ''}`}
              onClick={() => setActiveTab('approved')}
            >
              Approved Admissions
              <span className="badge bg-success ms-2">{approvedAdmissions.length}</span>
            </button>
          </li>
        </ul>

        {loading ? (
          <div className="text-center py-4">
            <div className="spinner-border text-primary"></div>
            <p className="mt-2">Loading admissions...</p>
          </div>
        ) : (
          <>
            {activeTab === 'pending' && (
              <div>
                <h6>Admissions Waiting for Approval</h6>
                {pendingAdmissions.length > 0 ? (
                  pendingAdmissions.map(admission => (
                    <AdmissionCard key={admission.id} admission={admission} showActions={true} />
                  ))
                ) : (
                  <div className="text-center py-4 text-muted">
                    <p>No pending admissions for approval</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'approved' && (
              <div>
                <h6>Approved Admissions (Visible to Students)</h6>
                {approvedAdmissions.length > 0 ? (
                  approvedAdmissions.map(admission => (
                    <AdmissionCard key={admission.id} admission={admission} showActions={false} />
                  ))
                ) : (
                  <div className="text-center py-4 text-muted">
                    <p>No approved admissions yet</p>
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

export default AdmissionApproval;