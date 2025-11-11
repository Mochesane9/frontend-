import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, query, where, getDocs, doc, getDoc, updateDoc, orderBy, addDoc, arrayUnion } from 'firebase/firestore';

const StudentApplications = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [showDecisionModal, setShowDecisionModal] = useState(false);
  const [decisionType, setDecisionType] = useState('');
  const [decisionNotes, setDecisionNotes] = useState('');

  // Get current institution ID
  const getCurrentInstitutionId = () => {
    try {
      const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
      return currentUser?.uid || null;
    } catch (error) {
      console.error('Error getting institution ID:', error);
      return null;
    }
  };

  useEffect(() => {
    loadStudentApplications();
  }, []);

  const loadStudentApplications = async () => {
    setLoading(true);
    try {
      const institutionId = getCurrentInstitutionId();
      if (!institutionId) {
        throw new Error('Please log in as an institution.');
      }

      console.log('Loading applications for institution:', institutionId);

      // Query applications for this institution
      const applicationsQuery = query(
        collection(db, 'applications'),
        where('instituteId', '==', institutionId),
        orderBy('applicationDate', 'desc')
      );

      const applicationsSnapshot = await getDocs(applicationsQuery);
      const applicationsData = [];

      for (const appDoc of applicationsSnapshot.docs) {
        const application = appDoc.data();
        const applicationId = appDoc.id;

        // Skip if no student or course ID
        if (!application.studentId || !application.courseId) {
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

        // Get course details
        let courseData = {};
        try {
          const courseDoc = await getDoc(doc(db, 'courses', application.courseId));
          if (courseDoc.exists()) {
            courseData = courseDoc.data();
          }
        } catch (error) {
          console.error('Error loading course:', error);
        }

        // Get student's other applications to this institution
        let otherApplications = [];
        try {
          const otherAppsQuery = query(
            collection(db, 'applications'),
            where('studentId', '==', application.studentId),
            where('instituteId', '==', institutionId)
          );
          const otherAppsSnapshot = await getDocs(otherAppsQuery);
          otherApplications = otherAppsSnapshot.docs
            .filter(doc => doc.id !== applicationId)
            .map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
          console.error('Error loading other applications:', error);
        }

        applicationsData.push({
          id: applicationId,
          applicationId: application.applicationId || applicationId,
          studentId: application.studentId,
          courseId: application.courseId,
          studentName: studentData.fullName || studentData.name || 'Unknown Student',
          studentEmail: studentData.email || 'No email',
          studentPhone: studentData.phone || 'No phone',
          courseName: courseData.name || 'Unknown Course',
          applicationDate: application.applicationDate || application.appliedAt || application.createdAt || new Date(),
          status: application.status || 'pending',
          qualifications: studentData.qualifications || [],
          documents: application.documents || [],
          otherApplications: otherApplications,
          ...application
        });
      }

      console.log('Applications loaded:', applicationsData);
      setApplications(applicationsData);

    } catch (error) {
      console.error('Error loading applications:', error);
      setError('Failed to load applications: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleMakeDecision = (application, decision) => {
    setSelectedApplication(application);
    setDecisionType(decision);
    setDecisionNotes('');
    setShowDecisionModal(true);
  };

  const confirmDecision = async () => {
    if (!selectedApplication || !decisionType) return;

    setLoading(true);
    try {
      const institutionId = getCurrentInstitutionId();
      if (!institutionId) {
        throw new Error('Please log in as an institution.');
      }

      console.log(`Making ${decisionType} decision for application:`, selectedApplication.id);

      // Check if student is already admitted to another course in this institution
      if (decisionType === 'admitted') {
        const existingAdmissions = applications.filter(app =>
          app.studentId === selectedApplication.studentId &&
          app.status === 'admitted' &&
          app.id !== selectedApplication.id
        );

        if (existingAdmissions.length > 0) {
          throw new Error('This student is already admitted to another course in your institution. Please reject one of the applications.');
        }
      }

      // 1. Update the application status
      await updateDoc(doc(db, 'applications', selectedApplication.id), {
        status: decisionType,
        updatedAt: new Date(),
        ...(decisionType === 'admitted' && { admittedAt: new Date() }),
        ...(decisionType === 'rejected' && { rejectedAt: new Date() }),
        ...(decisionType === 'waitlisted' && { waitlistedAt: new Date() })
      });

      // 2. Create admission decision record
      const admissionDecisionRef = collection(db, 'admissionDecisions');
      await addDoc(admissionDecisionRef, {
        applicationId: selectedApplication.id,
        studentId: selectedApplication.studentId,
        instituteId: institutionId,
        courseId: selectedApplication.courseId,
        decision: decisionType,
        decisionDate: new Date(),
        decisionBy: institutionId,
        notes: decisionNotes || `Application ${decisionType} by institution`,
        institutionName: selectedApplication.institutionName || 'Your Institution',
        courseName: selectedApplication.courseName
      });

      // 3. Update institution records if admitted
      if (decisionType === 'admitted') {
        const institutionRef = doc(db, 'institutions', institutionId);
        await updateDoc(institutionRef, {
          admittedStudents: arrayUnion({
            studentId: selectedApplication.studentId,
            courseId: selectedApplication.courseId,
            applicationId: selectedApplication.id,
            admittedAt: new Date(),
            studentName: selectedApplication.studentName
          }),
          updatedAt: new Date()
        });

        // Reject other pending applications from this student to this institution
        await rejectOtherApplications(selectedApplication.studentId, institutionId, selectedApplication.id);
      }

      // 4. Update student notifications
      const studentRef = doc(db, 'students', selectedApplication.studentId);
      await updateDoc(studentRef, {
        notifications: arrayUnion({
          type: 'admission_decision',
          title: `Application Decision - ${selectedApplication.courseName}`,
          message: `Your application for ${selectedApplication.courseName} has been ${decisionType}. ${decisionNotes ? `Notes: ${decisionNotes}` : ''}`,
          read: false,
          createdAt: new Date(),
          applicationId: selectedApplication.id
        }),
        updatedAt: new Date()
      });

      setSuccessMessage(`Successfully ${decisionType} application for ${selectedApplication.studentName}`);
      setShowDecisionModal(false);
      setSelectedApplication(null);
      setDecisionType('');
      setDecisionNotes('');

      // Reload applications
      loadStudentApplications();

    } catch (error) {
      console.error('Error making decision:', error);
      setError('Failed to make decision: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const rejectOtherApplications = async (studentId, institutionId, acceptedApplicationId) => {
    try {
      // Find all other pending applications for this student to this institution
      const otherAppsQuery = query(
        collection(db, 'applications'),
        where('studentId', '==', studentId),
        where('instituteId', '==', institutionId),
        where('status', 'in', ['pending', 'under_review'])
      );
      
      const otherAppsSnapshot = await getDocs(otherAppsQuery);
      
      // FIX: Check if otherAppsSnapshot.docs exists before using map
      if (!otherAppsSnapshot || !otherAppsSnapshot.docs) {
        console.log('No other applications found to reject');
        return;
      }

      const updatePromises = otherAppsSnapshot.docs
        .filter(doc => doc.id !== acceptedApplicationId)
        .map(async (doc) => {
          // FIX: Use proper document reference
          const applicationRef = doc(db, 'applications', doc.id);
          await updateDoc(applicationRef, {
            status: 'rejected',
            rejectedAt: new Date(),
            updatedAt: new Date(),
            rejectionReason: 'Student admitted to another course in this institution'
          });

          // Create rejection decision record
          const admissionDecisionRef = collection(db, 'admissionDecisions');
          await addDoc(admissionDecisionRef, {
            applicationId: doc.id,
            studentId: studentId,
            instituteId: institutionId,
            courseId: doc.data().courseId,
            decision: 'rejected',
            decisionDate: new Date(),
            decisionBy: institutionId,
            notes: 'Automatically rejected - student admitted to another course in this institution'
          });
        });

      await Promise.all(updatePromises);
      console.log('Rejected other applications for student:', studentId);

    } catch (error) {
      console.error('Error rejecting other applications:', error);
      // Don't throw error here - main admission should still succeed
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      'pending': { class: 'warning', text: 'Pending Review' },
      'under_review': { class: 'info', text: 'Under Review' },
      'admitted': { class: 'success', text: 'Admitted' },
      'accepted': { class: 'success', text: 'Accepted' },
      'rejected': { class: 'danger', text: 'Rejected' },
      'rejected_by_student': { class: 'secondary', text: 'Declined' },
      'waitlisted': { class: 'warning', text: 'Waitlisted' }
    };
    
    const config = statusConfig[status] || { class: 'secondary', text: status };
    return (
      <span className={`badge bg-${config.class}`}>
        {config.text}
      </span>
    );
  };

  const getActionButtons = (application) => {
    if (application.status !== 'pending' && application.status !== 'under_review') {
      return null;
    }

    return (
      <div className="btn-group btn-group-sm">
        <button
          className="btn btn-success"
          onClick={() => handleMakeDecision(application, 'admitted')}
          disabled={loading}
        >
          Admit
        </button>
        <button
          className="btn btn-warning"
          onClick={() => handleMakeDecision(application, 'waitlisted')}
          disabled={loading}
        >
          Waitlist
        </button>
        <button
          className="btn btn-danger"
          onClick={() => handleMakeDecision(application, 'rejected')}
          disabled={loading}
        >
          Reject
        </button>
      </div>
    );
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

  // Filter applications by status
  const pendingApplications = applications.filter(app =>
    app.status === 'pending' || app.status === 'under_review'
  );
  const decidedApplications = applications.filter(app =>
    app.status === 'admitted' || app.status === 'rejected' || app.status === 'waitlisted'
  );

  if (loading) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body text-center py-5">
          <div className="spinner-border text-primary"></div>
          <p className="mt-2">Loading student applications...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white border-0">
        <h5 className="mb-0">Student Applications</h5>
        <small className="text-muted">Manage and review student applications</small>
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

        {/* Pending Applications Section */}
        <div className="mb-5">
          <h6 className="text-primary mb-3">
            Pending Review ({pendingApplications.length})
          </h6>

          {pendingApplications.length === 0 ? (
            <div className="text-center py-4">
              <div className="text-muted mb-2">
                <i className="fas fa-check-circle fa-2x"></i>
              </div>
              <p className="text-muted">No pending applications to review.</p>
            </div>
          ) : (
            <div className="row">
              {pendingApplications.map(application => (
                <ApplicationCard
                  key={application.id}
                  application={application}
                  getActionButtons={getActionButtons}
                  getStatusBadge={getStatusBadge}
                  formatDate={formatDate}
                />
              ))}
            </div>
          )}
        </div>

        {/* Decided Applications Section */}
        <div>
          <h6 className="text-muted mb-3">
            Decided Applications ({decidedApplications.length})
          </h6>

          {decidedApplications.length === 0 ? (
            <div className="text-center py-4">
              <p className="text-muted">No decisions made yet.</p>
            </div>
          ) : (
            <div className="row">
              {decidedApplications.map(application => (
                <ApplicationCard
                  key={application.id}
                  application={application}
                  getActionButtons={getActionButtons}
                  getStatusBadge={getStatusBadge}
                  formatDate={formatDate}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Decision Modal */}
      {showDecisionModal && selectedApplication && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  {decisionType === 'admitted' ? 'Admit Student' :
                   decisionType === 'waitlisted' ? 'Waitlist Student' : 'Reject Application'}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowDecisionModal(false)}
                  disabled={loading}
                ></button>
              </div>
              <div className="modal-body">
                <div className={`alert ${
                  decisionType === 'admitted' ? 'alert-success' :
                  decisionType === 'waitlisted' ? 'alert-warning' : 'alert-danger'
                }`}>
                  <strong>
                    {decisionType === 'admitted' ? 'Admitting:' :
                     decisionType === 'waitlisted' ? 'Waitlisting:' : 'Rejecting:'}
                  </strong> {selectedApplication.studentName}
                </div>

                <div className="card bg-light mb-3">
                  <div className="card-body">
                    <h6 className="mb-1">{selectedApplication.courseName}</h6>
                    <p className="mb-1 text-muted">Student: {selectedApplication.studentName}</p>
                    <p className="mb-1 text-muted">Email: {selectedApplication.studentEmail}</p>
                    <small className="text-muted">
                      Applied: {formatDate(selectedApplication.applicationDate)}
                    </small>
                  </div>
                </div>

                <div className="mb-3">
                  <label htmlFor="decisionNotes" className="form-label">
                    Decision Notes (Optional):
                  </label>
                  <textarea
                    id="decisionNotes"
                    className="form-control"
                    rows="3"
                    value={decisionNotes}
                    onChange={(e) => setDecisionNotes(e.target.value)}
                    placeholder="Add any notes or comments about this decision..."
                  />
                </div>

                {decisionType === 'admitted' && selectedApplication.otherApplications.length > 0 && (
                  <div className="alert alert-info">
                    <small>
                      <strong>Note:</strong> This student has {selectedApplication.otherApplications.length} other
                      application(s) to your institution. Admitting this application will automatically
                      reject their other pending applications.
                    </small>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowDecisionModal(false)}
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className={`btn ${
                    decisionType === 'admitted' ? 'btn-success' :
                    decisionType === 'waitlisted' ? 'btn-warning' : 'btn-danger'
                  }`}
                  onClick={confirmDecision}
                  disabled={loading}
                >
                  {loading ? 'Processing...' :
                   decisionType === 'admitted' ? 'Confirm Admission' :
                   decisionType === 'waitlisted' ? 'Confirm Waitlist' : 'Confirm Rejection'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Separate component for application card
const ApplicationCard = ({ application, getActionButtons, getStatusBadge, formatDate }) => (
  <div className="col-12 mb-3">
    <div className={`card h-100 ${
      application.status === 'admitted' ? 'border-success' :
      application.status === 'rejected' ? 'border-danger' : 'border-light'
    }`}>
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div className="flex-grow-1">
            <h6 className="card-title mb-1">{application.studentName}</h6>
            <p className="card-text text-muted mb-1">
              <strong>Course:</strong> {application.courseName}
            </p>
            <p className="card-text text-muted mb-1 small">
              <strong>Email:</strong> {application.studentEmail} |
              <strong> Phone:</strong> {application.studentPhone}
            </p>
            <small className="text-muted">
              Applied: {formatDate(application.applicationDate)}
            </small>
          </div>
          <div className="text-end">
            {getStatusBadge(application.status)}
            {application.otherApplications.length > 0 && (
              <small className="d-block text-info mt-1">
                +{application.otherApplications.length} other application(s)
              </small>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-3">
          {getActionButtons(application)}
        </div>
      </div>
    </div>
  </div>
);

export default StudentApplications;