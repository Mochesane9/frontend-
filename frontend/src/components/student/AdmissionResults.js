import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, query, where, getDocs, doc, getDoc, updateDoc, orderBy, addDoc } from 'firebase/firestore';

const AdmissionResults = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [selectedAdmission, setSelectedAdmission] = useState(null);
  const [showAcceptModal, setShowAcceptModal] = useState(false);

  // Get current user ID
  const getCurrentUserId = () => {
    try {
      const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
      return currentUser?.uid || null;
    } catch (error) {
      console.error('Error getting user ID:', error);
      return null;
    }
  };

  useEffect(() => {
    loadAdmissionResults();
  }, []);

  const loadAdmissionResults = async () => {
    setLoading(true);
    try {
      const studentId = getCurrentUserId();
      if (!studentId) {
        throw new Error('Please log in to view admission results.');
      }

      console.log('Loading admission results for student:', studentId);

      // Query applications for this student with proper ordering
      const applicationsQuery = query(
        collection(db, 'applications'),
        where('studentId', '==', studentId),
        orderBy('updatedAt', 'desc')
      );
      
      const applicationsSnapshot = await getDocs(applicationsQuery);
      const applicationsData = [];

      for (const appDoc of applicationsSnapshot.docs) {
        const application = appDoc.data();
        const applicationId = appDoc.id;

        // Skip if no institution or course ID
        if (!application.instituteId || !application.courseId) {
          continue;
        }

        // Get institution details
        let institutionData = {};
        try {
          const institutionDoc = await getDoc(doc(db, 'institutions', application.instituteId));
          if (institutionDoc.exists()) {
            institutionData = institutionDoc.data();
          }
        } catch (error) {
          console.error('Error loading institution:', error);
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

        // Get admission decision details if available
        let admissionDecision = {};
        try {
          const admissionsQuery = query(
            collection(db, 'admissionDecisions'),
            where('applicationId', '==', applicationId),
            where('studentId', '==', studentId)
          );
          const admissionSnapshot = await getDocs(admissionsQuery);
          if (!admissionSnapshot.empty) {
            admissionDecision = admissionSnapshot.docs[0].data();
          }
        } catch (error) {
          console.error('Error loading admission decision:', error);
        }

        applicationsData.push({
          id: applicationId,
          applicationId: application.applicationId || applicationId,
          instituteId: application.instituteId,
          courseId: application.courseId,
          institutionName: institutionData.name || 'Unknown Institution',
          courseName: courseData.name || 'Unknown Course',
          applicationDate: application.applicationDate || application.appliedAt || application.createdAt || new Date(),
          status: application.status || 'pending',
          decisionDate: admissionDecision.decisionDate || application.admittedAt || application.rejectedAt || application.updatedAt,
          decisionNotes: admissionDecision.notes || '',
          ...application
        });
      }

      console.log('Admission results loaded:', applicationsData);
      setApplications(applicationsData);

    } catch (error) {
      console.error('Error loading admission results:', error);
      setError('Failed to load admission results: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptAdmission = async (application) => {
    setSelectedAdmission(application);
    setShowAcceptModal(true);
  };

  const confirmAcceptAdmission = async () => {
    if (!selectedAdmission) return;

    setLoading(true);
    try {
      const studentId = getCurrentUserId();
      if (!studentId) {
        throw new Error('Please log in to accept admission.');
      }

      console.log('Accepting admission for:', selectedAdmission.id);

      // 1. Update the application status to 'accepted'
      await updateDoc(doc(db, 'applications', selectedAdmission.id), {
        status: 'accepted',
        acceptedAt: new Date(),
        updatedAt: new Date()
      });

      // 2. Create admission decision record
      const admissionDecisionRef = collection(db, 'admissionDecisions');
      await addDoc(admissionDecisionRef, {
        applicationId: selectedAdmission.id,
        studentId: studentId,
        instituteId: selectedAdmission.instituteId,
        courseId: selectedAdmission.courseId,
        decision: 'accepted',
        decisionDate: new Date(),
        decisionBy: studentId,
        notes: 'Student accepted the admission offer'
      });

      // 3. Update student profile with the accepted admission
      const studentRef = doc(db, 'students', studentId);
      await updateDoc(studentRef, {
        acceptedAdmission: {
          instituteId: selectedAdmission.instituteId,
          institutionName: selectedAdmission.institutionName,
          courseId: selectedAdmission.courseId,
          courseName: selectedAdmission.courseName,
          applicationId: selectedAdmission.applicationId,
          acceptedAt: new Date()
        },
        updatedAt: new Date()
      });

      // 4. Reject all other admitted applications for this student
      await rejectOtherAdmissions(studentId, selectedAdmission.id);

      setSuccessMessage(`Congratulations! You have accepted admission to ${selectedAdmission.institutionName} for ${selectedAdmission.courseName}`);
      setShowAcceptModal(false);
      setSelectedAdmission(null);
      
      // Reload results
      loadAdmissionResults();

    } catch (error) {
      console.error('Error accepting admission:', error);
      setError('Failed to accept admission: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const rejectOtherAdmissions = async (studentId, acceptedApplicationId) => {
    try {
      // Find all other admitted applications for this student
      const applicationsQuery = query(
        collection(db, 'applications'),
        where('studentId', '==', studentId),
        where('status', '==', 'admitted')
      );
      
      const applicationsSnapshot = await getDocs(applicationsQuery);
      
      const updatePromises = applicationsSnapshot.docs
        .filter(doc => doc.id !== acceptedApplicationId)
        .map(async (doc) => {
          const application = doc.data();
          
          // Update application status to 'rejected_by_student'
          await updateDoc(doc.ref, {
            status: 'rejected_by_student',
            rejectedAt: new Date(),
            updatedAt: new Date(),
            rejectionReason: 'Student accepted another offer'
          });

          // Create rejection decision record
          const admissionDecisionRef = collection(db, 'admissionDecisions');
          await addDoc(admissionDecisionRef, {
            applicationId: doc.id,
            studentId: studentId,
            instituteId: application.instituteId,
            courseId: application.courseId,
            decision: 'rejected_by_student',
            decisionDate: new Date(),
            decisionBy: studentId,
            notes: 'Student declined offer after accepting another institution'
          });

          // Promote next student from waiting list
          await promoteFromWaitingList(application.instituteId, application.courseId);
        });

      await Promise.all(updatePromises);
      console.log('Rejected other admissions and updated institutions');

    } catch (error) {
      console.error('Error rejecting other admissions:', error);
    }
  };

  const promoteFromWaitingList = async (instituteId, courseId) => {
    try {
      if (!instituteId || !courseId) return;

      const institutionRef = doc(db, 'institutions', instituteId);
      const institutionDoc = await getDoc(institutionRef);
      
      if (!institutionDoc.exists()) return;

      const institutionData = institutionDoc.data();
      if (!institutionData.waitingList || institutionData.waitingList.length === 0) return;

      // Find the first student in waiting list for this course
      const waitingStudent = institutionData.waitingList.find(
        item => item.courseId === courseId
      );

      if (!waitingStudent) return;

      console.log('Promoting student from waiting list:', waitingStudent);

      // Remove from waiting list
      const updatedWaitingList = institutionData.waitingList.filter(
        item => item.applicationId !== waitingStudent.applicationId
      );

      // Update application status to 'admitted'
      const applicationsQuery = query(
        collection(db, 'applications'),
        where('studentId', '==', waitingStudent.studentId),
        where('courseId', '==', courseId)
      );
      
      const applicationsSnapshot = await getDocs(applicationsQuery);
      if (!applicationsSnapshot.empty) {
        const applicationDoc = applicationsSnapshot.docs[0];
        await updateDoc(doc(db, 'applications', applicationDoc.id), {
          status: 'admitted',
          admittedAt: new Date(),
          updatedAt: new Date(),
          promotedFromWaitlist: true
        });
      }

      // Add to admitted students
      const updatedAdmittedStudents = [
        ...(institutionData.admittedStudents || []),
        {
          studentId: waitingStudent.studentId,
          courseId: waitingStudent.courseId,
          applicationId: waitingStudent.applicationId,
          admittedAt: new Date(),
          studentName: waitingStudent.studentName,
          promotedFromWaitlist: true
        }
      ];

      // Update institution
      await updateDoc(institutionRef, {
        waitingList: updatedWaitingList,
        admittedStudents: updatedAdmittedStudents,
        updatedAt: new Date()
      });

      console.log('Successfully promoted student from waiting list');

    } catch (error) {
      console.error('Error promoting from waiting list:', error);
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

  const getStatusDescription = (status, decisionNotes = '') => {
    const descriptions = {
      'pending': 'Your application is pending review by the institution.',
      'under_review': 'Your application is currently being reviewed.',
      'admitted': 'Congratulations! You have been admitted. You can accept this offer.',
      'accepted': 'You have accepted this admission offer.',
      'rejected': decisionNotes || 'Your application was not successful this time.',
      'rejected_by_student': 'You declined this admission offer.',
      'waitlisted': 'You are on the waiting list. You may be admitted if spots become available.'
    };
    return descriptions[status] || 'Status information not available.';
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

  if (loading) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body text-center py-5">
          <div className="spinner-border text-primary"></div>
          <p className="mt-2">Loading your admission results...</p>
        </div>
      </div>
    );
  }

  // Filter applications to show only relevant ones
  const relevantApplications = applications.filter(app => 
    app.status !== 'pending' && app.status !== 'under_review'
  );

  const admittedApplications = applications.filter(app => app.status === 'admitted');
  const acceptedApplication = applications.find(app => app.status === 'accepted');

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white border-0">
        <h5 className="mb-0">Admission Results</h5>
        <small className="text-muted">View your university application decisions</small>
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

        {/* Accepted Admission Banner */}
        {acceptedApplication && (
          <div className="alert alert-success mb-4">
            <div className="d-flex align-items-center">
              <div className="flex-grow-1">
                <h6 className="mb-1">Admission Accepted!</h6>
                <p className="mb-1">
                  You have accepted admission to <strong>{acceptedApplication.institutionName}</strong> 
                  for <strong>{acceptedApplication.courseName}</strong>
                </p>
                <small className="text-muted">
                  Accepted on {formatDate(acceptedApplication.acceptedAt)}
                </small>
              </div>
            </div>
          </div>
        )}

        {/* Current Admitted Offers */}
        {admittedApplications.length > 0 && !acceptedApplication && (
          <div className="alert alert-info mb-4">
            <h6 className="mb-2">You have admission offers!</h6>
            <p className="mb-2">
              You have been admitted to {admittedApplications.length} institution(s). 
              You can accept one offer.
            </p>
            <small className="text-muted">
              Remember: Accepting one offer will automatically decline others
            </small>
          </div>
        )}

        {relevantApplications.length === 0 ? (
          <div className="text-center py-5">
            <div className="text-muted mb-3">
              <i className="fas fa-envelope-open fa-3x"></i>
            </div>
            <h6>No admission results yet</h6>
            <p className="text-muted mb-3">
              Your application decisions will appear here once institutions have reviewed them.
            </p>
            <button 
              className="btn btn-primary"
              onClick={loadAdmissionResults}
            >
              Check for Updates
            </button>
          </div>
        ) : (
          <div className="row">
            {relevantApplications.map(application => (
              <div key={application.id} className="col-12 mb-4">
                <div className={`card h-100 ${
                  application.status === 'admitted' ? 'border-success' : 
                  application.status === 'accepted' ? 'border-primary' : 'border-secondary'
                }`}>
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start mb-3">
                      <div>
                        <h6 className="card-title mb-1">{application.institutionName}</h6>
                        <p className="card-text text-muted mb-1">{application.courseName}</p>
                        <small className="text-muted">
                          Applied: {formatDate(application.applicationDate)}
                        </small>
                      </div>
                      <div className="text-end">
                        {getStatusBadge(application.status)}
                        {application.decisionDate && (
                          <small className="d-block text-muted mt-1">
                            Decided: {formatDate(application.decisionDate)}
                          </small>
                        )}
                      </div>
                    </div>

                    <p className="card-text small mb-3">
                      {getStatusDescription(application.status, application.decisionNotes)}
                    </p>

                    {/* Admitted Application Actions */}
                    {application.status === 'admitted' && !acceptedApplication && (
                      <div className="d-flex justify-content-between align-items-center">
                        <small className="text-success">
                          <strong>Congratulations! You can accept this offer</strong>
                        </small>
                        <button
                          className="btn btn-success btn-sm"
                          onClick={() => handleAcceptAdmission(application)}
                          disabled={loading}
                        >
                          {loading ? 'Processing...' : 'Accept Offer'}
                        </button>
                      </div>
                    )}

                    {/* Accepted Application Info */}
                    {application.status === 'accepted' && (
                      <div className="alert alert-success mb-0">
                        <small>
                          <strong>You have accepted this offer</strong><br />
                          Accepted on: {formatDate(application.acceptedAt)}
                        </small>
                      </div>
                    )}

                    {/* Additional Information for Waitlisted */}
                    {application.status === 'waitlisted' && (
                      <div className="alert alert-warning mb-0">
                        <small>
                          <strong>Waiting List Information</strong><br />
                          You will be notified if a spot becomes available. 
                          Check back regularly for updates.
                        </small>
                      </div>
                    )}

                    {/* Additional Information for Rejected */}
                    {application.status === 'rejected' && (
                      <div className="alert alert-light mb-0">
                        <small>
                          <strong>Next Steps</strong><br />
                          Consider applying to other institutions or improving your qualifications for future applications.
                        </small>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pending Applications Section */}
        {applications.filter(app => app.status === 'pending' || app.status === 'under_review').length > 0 && (
          <div className="mt-4">
            <h6 className="text-muted mb-3">Applications Pending Review</h6>
            <div className="row">
              {applications
                .filter(app => app.status === 'pending' || app.status === 'under_review')
                .map(application => (
                  <div key={application.id} className="col-12 mb-3">
                    <div className="card border-light">
                      <div className="card-body py-3">
                        <div className="d-flex justify-content-between align-items-center">
                          <div>
                            <small className="fw-bold">{application.institutionName}</small>
                            <br />
                            <small className="text-muted">{application.courseName}</small>
                          </div>
                          <div>
                            {getStatusBadge(application.status)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              }
            </div>
          </div>
        )}
      </div>

      {/* Accept Admission Confirmation Modal */}
      {showAcceptModal && selectedAdmission && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Accept Admission Offer</h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => setShowAcceptModal(false)}
                  disabled={loading}
                ></button>
              </div>
              <div className="modal-body">
                <div className="alert alert-warning">
                  <strong>Important:</strong> By accepting this offer, you will automatically decline all other admission offers.
                </div>
                
                <p>You are about to accept admission to:</p>
                <div className="card bg-light">
                  <div className="card-body">
                    <h6 className="mb-1">{selectedAdmission.institutionName}</h6>
                    <p className="mb-1 text-muted">{selectedAdmission.courseName}</p>
                    <small className="text-muted">
                      Application Date: {formatDate(selectedAdmission.applicationDate)}
                    </small>
                  </div>
                </div>

                <p className="mt-3 mb-0">
                  <strong>Are you sure you want to accept this offer?</strong>
                </p>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowAcceptModal(false)}
                  disabled={loading}
                >
                  Cancel
                </button>
                <button 
                  type="button" 
                  className="btn btn-success" 
                  onClick={confirmAcceptAdmission}
                  disabled={loading}
                >
                  {loading ? 'Accepting...' : 'Yes, Accept Offer'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdmissionResults;