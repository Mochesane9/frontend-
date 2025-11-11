import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, addDoc, getDocs, doc, getDoc, query, where } from 'firebase/firestore';

const CourseApplication = () => {
  const [institutions, setInstitutions] = useState([]);
  const [courses, setCourses] = useState([]);
  const [selectedInstitution, setSelectedInstitution] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // IMPROVED user ID detection
  const getCurrentUserId = () => {
    try {
      console.log('=== SEARCHING FOR USER ID ===');
      
      // Method 1: Check all localStorage keys systematically
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        const value = localStorage.getItem(key);
        
        console.log(`Checking key: "${key}"`);
        
        // Try to parse as JSON
        try {
          const data = JSON.parse(value);
          console.log(`Parsed data:`, data);
          
          if (data?.uid) {
            console.log('✅ Found user ID in data.uid:', data.uid);
            return data.uid;
          }
          if (data?.user?.uid) {
            console.log('✅ Found user ID in data.user.uid:', data.user.uid);
            return data.user.uid;
          }
          if (data?.id) {
            console.log('✅ Found user ID in data.id:', data.id);
            return data.id;
          }
        } catch (e) {
          // If not JSON, check if key indicates it's a user ID
          if (key.toLowerCase().includes('userid') || key.toLowerCase().includes('uid')) {
            console.log('✅ Found direct user ID in key:', key, 'value:', value);
            return value;
          }
        }
      }
      
      // Method 2: Check common patterns
      const commonPatterns = [
        'currentUser',
        'user',
        'authUser',
        'firebase:authUser:'
      ];
      
      for (const pattern of commonPatterns) {
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.includes(pattern)) {
            try {
              const data = JSON.parse(localStorage.getItem(key));
              if (data?.uid) return data.uid;
              if (data?.id) return data.id;
            } catch (e) {
              // Skip if not JSON
            }
          }
        }
      }
      
      console.log('❌ No user ID found in localStorage');
      console.log('All localStorage keys:', Object.keys(localStorage));
      return null;
    } catch (error) {
      console.error('Error getting user ID:', error);
      return null;
    }
  };

  // Debug function to see what's in localStorage
  const debugAuth = () => {
    console.log('=== AUTH DEBUG INFO ===');
    const studentId = getCurrentUserId();
    console.log('Current Student ID:', studentId);
    console.log('All localStorage:', { ...localStorage });
  };

  useEffect(() => {
    debugAuth(); // Call this first to see what's happening
    loadInstitutions();
    loadStudentApplications();
  }, []);

  const loadInstitutions = async () => {
    setLoading(true);
    try {
      const institutionsSnapshot = await getDocs(collection(db, 'institutions'));
      const institutionsData = institutionsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setInstitutions(institutionsData);
      console.log('Institutions loaded:', institutionsData);
    } catch (error) {
      console.error('Error loading institutions:', error);
      setError('Failed to load institutions.');
    } finally {
      setLoading(false);
    }
  };

  const loadCourses = async (institutionId) => {
    if (!institutionId) {
      setCourses([]);
      return;
    }

    try {
      const coursesQuery = query(
        collection(db, 'courses'),
        where('institutionId', '==', institutionId)
      );
      const coursesSnapshot = await getDocs(coursesQuery);
      const coursesData = coursesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setCourses(coursesData);
      console.log('Courses loaded for institution', institutionId, ':', coursesData);
    } catch (error) {
      console.error('Error loading courses:', error);
      setError('Failed to load courses.');
    }
  };

  const loadStudentApplications = async () => {
    try {
      const studentId = getCurrentUserId();
      console.log('Loading applications for student:', studentId);
      
      if (!studentId) {
        setError('Please log in to view your applications.');
        return;
      }

      const applicationsQuery = query(
        collection(db, 'applications'),
        where('studentId', '==', studentId)
      );
      const applicationsSnapshot = await getDocs(applicationsQuery);
      const applicationsData = applicationsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setApplications(applicationsData);
      console.log('Applications loaded:', applicationsData);
    } catch (error) {
      console.error('Error loading applications:', error);
      setError('Failed to load your applications.');
    }
  };

  const handleInstitutionChange = (e) => {
    const institutionId = e.target.value;
    console.log('Institution selected:', institutionId);
    setSelectedInstitution(institutionId);
    setSelectedCourse('');
    loadCourses(institutionId);
  };

  const handleCourseChange = (e) => {
    const courseId = e.target.value;
    console.log('Course selected:', courseId);
    setSelectedCourse(courseId);
  };

  const handleSubmitApplication = async (e) => {
    e.preventDefault();
    
    if (!selectedInstitution || !selectedCourse) {
      setError('Please select both institution and course.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const studentId = getCurrentUserId();
      console.log('Submitting application for student:', studentId);

      if (!studentId) {
        throw new Error('Student authentication required. Please login again.');
      }

      // Validate institution ID
      if (!selectedInstitution) {
        throw new Error('Institution selection is required.');
      }

      // Validate course ID
      if (!selectedCourse) {
        throw new Error('Course selection is required.');
      }

      // Check if student profile exists
      const studentDoc = await getDoc(doc(db, 'students', studentId));
      if (!studentDoc.exists()) {
        throw new Error('Please complete your student profile before applying for courses.');
      }

      const studentData = studentDoc.data();
      console.log('Student data:', studentData);

      // Check if student has already applied to 2 courses in this institution
      const institutionApplications = applications.filter(
        app => app.instituteId === selectedInstitution
      );
      
      if (institutionApplications.length >= 2) {
        throw new Error('You can only apply to a maximum of 2 courses per institution.');
      }

      // Check if student has already applied to this course
      const existingApplication = applications.find(
        app => app.courseId === selectedCourse && app.instituteId === selectedInstitution
      );
      
      if (existingApplication) {
        throw new Error('You have already applied to this course.');
      }

      // Get course details
      const courseDoc = await getDoc(doc(db, 'courses', selectedCourse));
      if (!courseDoc.exists()) {
        throw new Error('Selected course not found.');
      }

      const courseData = courseDoc.data();
      console.log('Course data:', courseData);

      // Get institution details
      const institution = institutions.find(inst => inst.id === selectedInstitution);
      if (!institution) {
        throw new Error('Selected institution not found.');
      }

      // Prepare application data with ALL required fields
      const applicationData = {
        studentId: studentId,
        instituteId: selectedInstitution, // This was the problematic field
        courseId: selectedCourse,
        studentName: studentData.fullName || 'Not provided',
        studentEmail: studentData.email || 'Not provided',
        institutionName: institution.name || 'Unknown Institution',
        courseName: courseData.name || 'Unknown Course',
        applicationDate: new Date(),
        status: 'pending',
        transcriptUrl: studentData.transcriptUrl || '',
        gpa: studentData.gpa || 0,
        educationLevel: studentData.education?.level || 'Not specified',
        fieldOfStudy: studentData.education?.field || 'Not specified',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      console.log('Submitting application with data:', applicationData);

      // Validate all required fields are present
      if (!applicationData.instituteId) {
        throw new Error('Institution ID is missing.');
      }

      if (!applicationData.courseId) {
        throw new Error('Course ID is missing.');
      }

      if (!applicationData.studentId) {
        throw new Error('Student ID is missing.');
      }

      // Submit application
      const docRef = await addDoc(collection(db, 'applications'), applicationData);
      console.log('Application submitted with ID:', docRef.id);

      setSuccessMessage('Application submitted successfully!');
      setSelectedInstitution('');
      setSelectedCourse('');
      setCourses([]);
      
      // Reload applications
      loadStudentApplications();

      setTimeout(() => setSuccessMessage(''), 4000);

    } catch (error) {
      console.error('Error submitting application:', error);
      setError(`Failed to submit application: ${error.message}`);
      setTimeout(() => setError(''), 5000);
    } finally {
      setSubmitting(false);
    }
  };

  const getApplicationStatus = (status) => {
    const statusConfig = {
      'pending': { class: 'warning', text: 'Pending Review' },
      'approved': { class: 'success', text: 'Approved' },
      'rejected': { class: 'danger', text: 'Rejected' },
      'under_review': { class: 'info', text: 'Under Review' }
    };
    
    const config = statusConfig[status] || { class: 'secondary', text: status };
    return <span className={`badge bg-${config.class}`}>{config.text}</span>;
  };

  const clearMessages = () => {
    setSuccessMessage('');
    setError('');
  };

  if (loading) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body text-center py-5">
          <div className="spinner-border text-primary"></div>
          <p className="mt-2">Loading institutions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="row">
      <div className="col-lg-8">
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-header bg-white border-0 d-flex justify-content-between align-items-center">
            <div>
              <h5 className="mb-0">Apply for Courses</h5>
              <small className="text-muted">Select an institution and course to apply</small>
            </div>
            <button 
              className="btn btn-outline-secondary btn-sm"
              onClick={debugAuth}
              title="Debug Authentication"
            >
              🐛 Debug
            </button>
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

            <form onSubmit={handleSubmitApplication}>
              <div className="row">
                <div className="col-md-6 mb-3">
                  <label className="form-label">Select Institution *</label>
                  <select
                    className="form-select"
                    value={selectedInstitution}
                    onChange={handleInstitutionChange}
                    required
                  >
                    <option value="">Choose Institution</option>
                    {institutions.map(institution => (
                      <option key={institution.id} value={institution.id}>
                        {institution.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-6 mb-3">
                  <label className="form-label">Select Course *</label>
                  <select
                    className="form-select"
                    value={selectedCourse}
                    onChange={handleCourseChange}
                    disabled={!selectedInstitution || courses.length === 0}
                    required
                  >
                    <option value="">Choose Course</option>
                    {courses.map(course => (
                      <option key={course.id} value={course.id}>
                        {course.name} - {course.field}
                      </option>
                    ))}
                  </select>
                  {selectedInstitution && courses.length === 0 && (
                    <small className="text-muted">No courses available for this institution</small>
                  )}
                </div>
              </div>

              <div className="mb-3">
                <small className="text-muted">
                  * You can apply to a maximum of 2 courses per institution.
                </small>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || !selectedInstitution || !selectedCourse}
              >
                {submitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2"></span>
                    Submitting...
                  </>
                ) : (
                  'Submit Application'
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Application History */}
        <div className="card border-0 shadow-sm">
          <div className="card-header bg-white border-0">
            <h5 className="mb-0">Application History</h5>
            <small className="text-muted">Your course applications</small>
          </div>
          
          <div className="card-body">
            {applications.length === 0 ? (
              <div className="text-center py-4">
                <p className="text-muted">No applications submitted yet.</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-sm">
                  <thead>
                    <tr>
                      <th>Institution</th>
                      <th>Course</th>
                      <th>Applied Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.map(application => (
                      <tr key={application.id}>
                        <td>{application.institutionName}</td>
                        <td>{application.courseName}</td>
                        <td>
                          {application.applicationDate?.toDate?.().toLocaleDateString() || 'N/A'}
                        </td>
                        <td>
                          {getApplicationStatus(application.status)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="col-lg-4">
        <div className="card border-0 shadow-sm">
          <div className="card-header bg-white border-0">
            <h6 className="mb-0">Application Guidelines</h6>
          </div>
          <div className="card-body">
            <div className="alert alert-info">
              <small>
                <strong>Important Information:</strong>
                <ul className="mt-2 mb-0 ps-3">
                  <li>You can apply to maximum 2 courses per institution</li>
                  <li>Ensure your profile is complete before applying</li>
                  <li>Upload your academic transcript for verification</li>
                  <li>Applications are reviewed within 5-7 working days</li>
                  <li>You will receive email notifications about your application status</li>
                </ul>
              </small>
            </div>
            
            <div className="alert alert-warning">
              <small>
                <strong>Required Documents:</strong>
                <ul className="mt-2 mb-0 ps-3">
                  <li>Academic Transcript</li>
                  <li>ID Document</li>
                  <li>Additional Certificates (if any)</li>
                </ul>
              </small>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourseApplication;