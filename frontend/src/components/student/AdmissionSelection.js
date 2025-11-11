import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, getDocs, doc, updateDoc, query, where, writeBatch, getDoc } from 'firebase/firestore';

const AdmissionSelection = () => {
  const [admissions, setAdmissions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedAdmission, setSelectedAdmission] = useState(null);
  const [showConfirmation, setShowConfirmation] = useState(false);

  useEffect(() => {
    loadStudentAdmissions();
  }, []);

  const loadStudentAdmissions = async () => {
    setLoading(true);
    try {
      const currentUser = JSON.parse(localStorage.getItem('currentUser'));
      const studentId = currentUser?.uid;

      // Load admissions where student is admitted
      const admissionsSnapshot = await getDocs(
        query(collection(db, 'courseApplications'), 
        where('studentId', '==', studentId),
        where('status', '==', 'admitted')
      ));

      const admissionsData = await Promise.all(
        admissionsSnapshot.docs.map(async (doc) => {
          const admission = doc.data();
          
          // Get course details
          let courseData = {};
          if (admission.courseId) {
            const courseDoc = await getDoc(doc(db, 'courses', admission.courseId));
            if (courseDoc.exists()) {
              courseData = courseDoc.data();
            }
          }

          // Get institution details
          let institutionData = {};
          if (admission.institutionId) {
            const institutionDoc = await getDoc(doc(db, 'institutions', admission.institutionId));
            if (institutionDoc.exists()) {
              institutionData = institutionDoc.data();
            }
          }

          return {
            id: doc.id,
            ...admission,
            courseName: courseData.name,
            institutionName: institutionData.name,
            institutionLocation: institutionData.location,
            courseDuration: courseData.duration
          };
        })
      );

      setAdmissions(admissionsData);
    } catch (error) {
      console.error('Error loading admissions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAdmission = async (admissionId) => {
    const admission = admissions.find(adm => adm.id === admissionId);
    setSelectedAdmission(admission);
    setShowConfirmation(true);
  };

  const confirmAdmissionSelection = async () => {
    if (!selectedAdmission) return;

    setLoading(true);
    try {
      const batch = writeBatch(db);
      const currentUser = JSON.parse(localStorage.getItem('currentUser'));
      const studentId = currentUser?.uid;

      // 1. Update selected admission to 'accepted'
      const selectedAdmissionRef = doc(db, 'courseApplications', selectedAdmission.id);
      batch.update(selectedAdmissionRef, {
        status: 'accepted',
        acceptedAt: new Date(),
        updatedAt: new Date()
      });

      // 2. Reject all other admissions
      const otherAdmissions = admissions.filter(adm => adm.id !== selectedAdmission.id);
      otherAdmissions.forEach(admission => {
        const admissionRef = doc(db, 'courseApplications', admission.id);
        batch.update(admissionRef, {
          status: 'rejected',
          rejectionReason: 'Student selected another institution',
          updatedAt: new Date()
        });
      });

      // 3. Get waiting list for the selected course and promote first student
      const waitingListQuery = query(
        collection(db, 'courseApplications'),
        where('courseId', '==', selectedAdmission.courseId),
        where('status', '==', 'waiting_list'),
        where('studentId', '!=', studentId)
      );

      const waitingListSnapshot = await getDocs(waitingListQuery);
      const waitingList = waitingListSnapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .sort((a, b) => a.waitingListPosition - b.waitingListPosition);

      if (waitingList.length > 0) {
        const firstInWaitingList = waitingList[0];
        const waitingListRef = doc(db, 'courseApplications', firstInWaitingList.id);
        batch.update(waitingListRef, {
          status: 'admitted',
          admittedAt: new Date(),
          waitingListPosition: null,
          updatedAt: new Date()
        });
      }

      await batch.commit();

      alert('Admission selection confirmed! You have been accepted to ' + selectedAdmission.institutionName);
      setShowConfirmation(false);
      setSelectedAdmission(null);
      loadStudentAdmissions();

    } catch (error) {
      console.error('Error confirming admission:', error);
      alert('Error confirming admission selection. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (loading && admissions.length === 0) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body text-center py-5">
          <div className="spinner-border text-primary"></div>
          <p className="mt-2">Loading your admissions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white border-0">
        <h5 className="mb-0">Admission Offers</h5>
        <small className="text-muted">
          {admissions.length > 1 
            ? `You have been admitted to ${admissions.length} institutions. Please select one.`
            : 'Your admission offers'
          }
        </small>
      </div>

      <div className="card-body">
        {admissions.length === 0 ? (
          <div className="text-center py-4 text-muted">
            <p>No admission offers available at the moment</p>
            <small>Your admission offers will appear here once institutions make their decisions</small>
          </div>
        ) : (
          <div className="row">
            {admissions.map(admission => (
              <div key={admission.id} className="col-md-6 mb-3">
                <div className="card border-success">
                  <div className="card-header bg-success text-white">
                    <h6 className="mb-0">Admission Offer</h6>
                  </div>
                  <div className="card-body">
                    <h6 className="text-success">{admission.courseName}</h6>
                    <p className="mb-1"><strong>Institution:</strong> {admission.institutionName}</p>
                    <p className="mb-1"><strong>Location:</strong> {admission.institutionLocation}</p>
                    <p className="mb-1"><strong>Duration:</strong> {admission.courseDuration}</p>
                    <p className="mb-2"><strong>Offered:</strong> {admission.admittedAt?.toDate?.().toLocaleDateString()}</p>
                    
                    <div className="alert alert-success">
                      <small>
                        <strong>Congratulations!</strong> You have been admitted to this program.
                        {admissions.length > 1 && ' Please select only one institution.'}
                      </small>
                    </div>

                    <button
                      className="btn btn-success w-100"
                      onClick={() => handleSelectAdmission(admission.id)}
                      disabled={loading}
                    >
                      {admissions.length > 1 ? 'Select This Offer' : 'Accept Offer'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {admissions.length > 1 && (
          <div className="alert alert-warning mt-3">
            <strong>Important:</strong> You can only select one institution. 
            When you select an offer, all other offers will be automatically declined and 
            the next student on the waiting list will be admitted.
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {showConfirmation && selectedAdmission && (
        <div className="modal fade show d-block" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Confirm Admission Selection</h5>
                <button 
                  type="button" 
                  className="btn-close" 
                  onClick={() => setShowConfirmation(false)}
                ></button>
              </div>
              <div className="modal-body">
                <div className="alert alert-warning">
                  <strong>Are you sure you want to select this admission offer?</strong>
                </div>
                <p>You are selecting:</p>
                <div className="card">
                  <div className="card-body">
                    <h6>{selectedAdmission.courseName}</h6>
                    <p className="mb-1"><strong>Institution:</strong> {selectedAdmission.institutionName}</p>
                    <p className="mb-0"><strong>Location:</strong> {selectedAdmission.institutionLocation}</p>
                  </div>
                </div>
                
                {admissions.length > 1 && (
                  <div className="alert alert-info mt-3">
                    <small>
                      <strong>Note:</strong> All your other admission offers will be automatically declined, 
                      and the first student on the waiting list will be admitted to the programs you decline.
                    </small>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowConfirmation(false)}
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-success"
                  onClick={confirmAdmissionSelection}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Processing...
                    </>
                  ) : (
                    'Confirm Selection'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdmissionSelection;