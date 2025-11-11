import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../services/firebase';
import { collection, addDoc, getDocs, query, where, updateDoc, doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import JobBoard from '../../components/student/JobBoard';
import JobNotifications from '../../components/student/JobNotifications';
import StudentProfile from '../../components/student/StudentProfile';
import AdmissionSelection from '../../components/student/AdmissionSelection';

const StudentDashboard = () => {
  const { currentUser, logout } = useAuth();
  const [activeSection, setActiveSection] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [institutions, setInstitutions] = useState([]);
  const [courses, setCourses] = useState([]);
  const [applications, setApplications] = useState([]);
  const [studentProfile, setStudentProfile] = useState(null);
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    phoneNumber: '',
    qualifications: '',
    careerInterests: ''
  });
  const [message, setMessage] = useState('');
  const [jobApplications, setJobApplications] = useState([]);

  // Create student profile if it doesn't exist
  const createStudentProfile = async () => {
    if (!currentUser) {
      throw new Error('User not authenticated');
    }

    try {
      const profileDoc = await getDoc(doc(db, 'students', currentUser.uid));
      if (!profileDoc.exists()) {
        await setDoc(doc(db, 'students', currentUser.uid), {
          email: currentUser.email,
          fullName: '',
          phoneNumber: '',
          qualifications: '',
          careerInterests: '',
          documents: [],
          createdAt: new Date(),
          updatedAt: new Date()
        });
      }
    } catch (error) {
      console.error('Error creating student profile:', error);
      throw error;
    }
  };

  useEffect(() => {
    if (currentUser) {
      loadStudentData();
      setupRealTimeListeners();
    }
  }, [currentUser]);

  const setupRealTimeListeners = () => {
    if (!currentUser) return;

    // Real-time listener for institutions
    const institutionsUnsub = onSnapshot(collection(db, 'institutions'), (snapshot) => {
      const institutionsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setInstitutions(institutionsData);
    });

    // Real-time listener for courses
    const coursesUnsub = onSnapshot(collection(db, 'courses'), (snapshot) => {
      const coursesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setCourses(coursesData);
    });

    // Real-time listener for applications
    const applicationsUnsub = onSnapshot(
      query(collection(db, 'applications'), where('studentId', '==', currentUser.uid)),
      (snapshot) => {
        loadStudentApplications();
      }
    );

    // Real-time listener for job applications
    const jobApplicationsUnsub = onSnapshot(
      query(collection(db, 'jobApplications'), where('studentId', '==', currentUser.uid)),
      (snapshot) => {
        loadJobApplications();
      }
    );

    return () => {
      institutionsUnsub();
      coursesUnsub();
      applicationsUnsub();
      jobApplicationsUnsub();
    };
  };

  const loadStudentData = async () => {
    if (!currentUser) {
      showMessage('User authentication required. Please login again.', 'error');
      return;
    }
    
    setLoading(true);
    try {
      // Create student profile if it doesn't exist
      await createStudentProfile();

      // Load student profile
      const profileDoc = await getDoc(doc(db, 'students', currentUser.uid));
      if (profileDoc.exists()) {
        const profileData = profileDoc.data();
        setStudentProfile(profileData);
        setProfileForm({
          fullName: profileData.fullName || '',
          phoneNumber: profileData.phoneNumber || '',
          qualifications: profileData.qualifications || '',
          careerInterests: profileData.careerInterests || ''
        });
      }

      // Load student applications
      await loadStudentApplications();
      await loadJobApplications();

    } catch (error) {
      showMessage('Failed to load data: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadStudentApplications = async () => {
    if (!currentUser) return;

    try {
      const applicationsQuery = query(collection(db, 'applications'), where('studentId', '==', currentUser.uid));
      const applicationsSnapshot = await getDocs(applicationsQuery);
      const applicationsData = [];
      
      for (const appDoc of applicationsSnapshot.docs) {
        const application = appDoc.data();
        const applicationId = appDoc.id;

        // Get course details
        let courseData = {};
        if (application.courseId) {
          const courseDoc = await getDoc(doc(db, 'courses', application.courseId));
          if (courseDoc.exists()) {
            courseData = courseDoc.data();
          }
        }

        // Get institution details
        let institutionData = {};
        if (courseData.instituteId) {
          const institutionDoc = await getDoc(doc(db, 'institutions', courseData.instituteId));
          if (institutionDoc.exists()) {
            institutionData = institutionDoc.data();
          }
        }

        applicationsData.push({
          id: applicationId,
          courseName: courseData.name || 'Unknown Course',
          institutionName: institutionData.name || 'Unknown Institution',
          applicationDate: application.applicationDate,
          status: application.status || 'pending',
          ...application
        });
      }
      setApplications(applicationsData);
    } catch (error) {
      console.error('Error loading applications:', error);
    }
  };

  const loadJobApplications = async () => {
    if (!currentUser) return;

    try {
      const jobApplicationsQuery = query(collection(db, 'jobApplications'), where('studentId', '==', currentUser.uid));
      const jobApplicationsSnapshot = await getDocs(jobApplicationsQuery);
      const jobApplicationsData = jobApplicationsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setJobApplications(jobApplicationsData);
    } catch (error) {
      console.error('Error loading job applications:', error);
    }
  };

  const showMessage = (msg, type = 'success') => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 5000);
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    
    if (!currentUser) {
      showMessage('User authentication required. Please login again.', 'error');
      return;
    }

    setLoading(true);
    try {
      await createStudentProfile();
      
      await updateDoc(doc(db, 'students', currentUser.uid), {
        ...profileForm,
        updatedAt: new Date()
      });
      showMessage('Profile updated successfully!');
      loadStudentData();
    } catch (error) {
      showMessage('Failed to update profile: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyToCourse = async (courseId, institutionId) => {
    if (!currentUser) {
      showMessage('User authentication required. Please login again.', 'error');
      return;
    }

    if (!studentProfile?.fullName || !studentProfile?.qualifications) {
      showMessage('Please complete your profile with name and qualifications before applying', 'error');
      setActiveSection('profile');
      return;
    }

    // Check if student already applied to 2 courses at this institution
    const institutionApplications = applications.filter(app => 
      app.instituteId === institutionId
    );
    
    if (institutionApplications.length >= 2) {
      showMessage('You can only apply to maximum 2 courses per institution', 'error');
      return;
    }

    // Check if already applied to this course
    const alreadyApplied = applications.find(app => app.courseId === courseId);
    if (alreadyApplied) {
      showMessage('You have already applied to this course', 'error');
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, 'applications'), {
        studentId: currentUser.uid,
        courseId: courseId,
        instituteId: institutionId,
        studentName: studentProfile.fullName,
        studentEmail: currentUser.email,
        studentQualifications: studentProfile.qualifications,
        applicationDate: new Date(),
        status: 'pending',
        createdAt: new Date()
      });
      
      showMessage('Application submitted successfully!');
      loadStudentApplications();
    } catch (error) {
      showMessage('Failed to submit application: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Calculate real stats from actual data
  const stats = {
    totalApplications: applications.length,
    admittedCourses: applications.filter(app => app.status === 'admitted').length,
    pendingApplications: applications.filter(app => app.status === 'pending').length,
    institutionsApplied: [...new Set(applications.map(app => app.instituteId))].length,
    jobApplications: jobApplications.length,
    admittedJobs: jobApplications.filter(app => app.status === 'admitted' || app.status === 'accepted').length
  };

  const renderOverview = () => (
    <div className="container-fluid p-0">
      {/* Welcome Section */}
      <div className="row mb-4">
        <div className="col-12">
          <div className="card bg-primary text-white shadow-sm">
            <div className="card-body">
              <div className="row align-items-center">
                <div className="col-md-8">
                  <h3 className="card-title mb-2">
                    Welcome back, {studentProfile?.fullName || 'Student'}!
                  </h3>
                  <p className="card-text mb-0">
                    Track your applications to real institutions and manage your educational journey.
                  </p>
                </div>
                <div className="col-md-4 text-md-end">
                  <div className="bg-white bg-opacity-25 rounded p-3 d-inline-block">
                    <h4 className="mb-0">{applications.length + jobApplications.length}</h4>
                    <small>Total Applications</small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Real Stats */}
      <div className="row mb-4">
        <div className="col-md-2 col-6 mb-3">
          <div className="card border-0 bg-success text-white shadow-sm h-100">
            <div className="card-body text-center py-3">
              <div className="d-flex justify-content-center align-items-center mb-2">
                <i className="fas fa-graduation-cap fa-2x"></i>
              </div>
              <h3 className="mb-0">{stats.admittedCourses}</h3>
              <small>Admitted Courses</small>
            </div>
          </div>
        </div>
        <div className="col-md-2 col-6 mb-3">
          <div className="card border-0 bg-warning text-dark shadow-sm h-100">
            <div className="card-body text-center py-3">
              <div className="d-flex justify-content-center align-items-center mb-2">
                <i className="fas fa-clock fa-2x"></i>
              </div>
              <h3 className="mb-0">{stats.pendingApplications}</h3>
              <small>Pending Applications</small>
            </div>
          </div>
        </div>
        <div className="col-md-2 col-6 mb-3">
          <div className="card border-0 bg-info text-white shadow-sm h-100">
            <div className="card-body text-center py-3">
              <div className="d-flex justify-content-center align-items-center mb-2">
                <i className="fas fa-university fa-2x"></i>
              </div>
              <h3 className="mb-0">{stats.institutionsApplied}</h3>
              <small>Institutions Applied</small>
            </div>
          </div>
        </div>
        <div className="col-md-2 col-6 mb-3">
          <div className="card border-0 bg-secondary text-white shadow-sm h-100">
            <div className="card-body text-center py-3">
              <div className="d-flex justify-content-center align-items-center mb-2">
                <i className="fas fa-file-alt fa-2x"></i>
              </div>
              <h3 className="mb-0">{stats.totalApplications}</h3>
              <small>Course Applications</small>
            </div>
          </div>
        </div>
        <div className="col-md-2 col-6 mb-3">
          <div className="card border-0 bg-purple text-white shadow-sm h-100">
            <div className="card-body text-center py-3">
              <div className="d-flex justify-content-center align-items-center mb-2">
                <i className="fas fa-briefcase fa-2x"></i>
              </div>
              <h3 className="mb-0">{stats.jobApplications}</h3>
              <small>Job Applications</small>
            </div>
          </div>
        </div>
        <div className="col-md-2 col-6 mb-3">
          <div className="card border-0 bg-orange text-white shadow-sm h-100">
            <div className="card-body text-center py-3">
              <div className="d-flex justify-content-center align-items-center mb-2">
                <i className="fas fa-user-tie fa-2x"></i>
              </div>
              <h3 className="mb-0">{stats.admittedJobs}</h3>
              <small>Job Offers</small>
            </div>
          </div>
        </div>
      </div>

      {/* Job Notifications */}
      <div className="row mb-4">
        <div className="col-12">
          <JobNotifications />
        </div>
      </div>

      {/* Quick Actions */}
      <div className="row">
        <div className="col-lg-6 mb-4">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-header bg-white border-0">
              <h5 className="card-title mb-0 text-primary">
                Quick Actions
              </h5>
            </div>
            <div className="card-body">
              <div className="row g-3">
                <div className="col-md-6">
                  <button 
                    className="btn btn-outline-primary w-100 h-100 py-3"
                    onClick={() => setActiveSection('courses')}
                  >
                    <i className="fas fa-search fa-2x mb-2"></i>
                    <br />
                    <span>Browse Courses</span>
                  </button>
                </div>
                <div className="col-md-6">
                  <button 
                    className="btn btn-outline-info w-100 h-100 py-3"
                    onClick={() => setActiveSection('applications')}
                  >
                    <i className="fas fa-file-alt fa-2x mb-2"></i>
                    <br />
                    <span>My Applications</span>
                  </button>
                </div>
                <div className="col-md-6">
                  <button 
                    className="btn btn-outline-warning w-100 h-100 py-3"
                    onClick={() => setActiveSection('profile')}
                  >
                    <i className="fas fa-user-edit fa-2x mb-2"></i>
                    <br />
                    <span>Update Profile</span>
                  </button>
                </div>
                <div className="col-md-6">
                  <button 
                    className="btn btn-outline-success w-100 h-100 py-3"
                    onClick={() => setActiveSection('institutions')}
                  >
                    <i className="fas fa-university fa-2x mb-2"></i>
                    <br />
                    <span>View Institutions</span>
                  </button>
                </div>
                <div className="col-md-6">
                  <button 
                    className="btn btn-outline-purple w-100 h-100 py-3"
                    onClick={() => setActiveSection('jobs')}
                  >
                    <i className="fas fa-briefcase fa-2x mb-2"></i>
                    <br />
                    <span>Browse Jobs</span>
                  </button>
                </div>
                <div className="col-md-6">
                  <button 
                    className="btn btn-outline-orange w-100 h-100 py-3"
                    onClick={() => setActiveSection('companies')}
                  >
                    <i className="fas fa-building fa-2x mb-2"></i>
                    <br />
                    <span>View Companies</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Applications */}
        <div className="col-lg-6 mb-4">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-header bg-white border-0">
              <h5 className="card-title mb-0 text-primary">
                Recent Applications
              </h5>
            </div>
            <div className="card-body">
              {applications.length === 0 && jobApplications.length === 0 ? (
                <div className="text-center py-4">
                  <i className="fas fa-file-alt fa-2x text-muted mb-2"></i>
                  <p className="text-muted mb-0">No applications yet</p>
                  <button 
                    className="btn btn-primary btn-sm mt-2"
                    onClick={() => setActiveSection('courses')}
                  >
                    Browse Courses
                  </button>
                </div>
              ) : (
                <div className="list-group list-group-flush">
                  {/* Course Applications */}
                  {applications.slice(0, 3).map(application => (
                    <div key={application.id} className="list-group-item border-0 px-0">
                      <div className="d-flex justify-content-between align-items-start">
                        <div>
                          <h6 className="mb-1">{application.courseName}</h6>
                          <p className="text-muted small mb-1">{application.institutionName}</p>
                          <small className="text-muted">
                            Applied: {new Date(application.applicationDate?.toDate?.() || application.applicationDate).toLocaleDateString()}
                          </small>
                        </div>
                        <span className={`badge ${
                          application.status === 'admitted' ? 'bg-success' :
                          application.status === 'rejected' ? 'bg-danger' : 'bg-warning'
                        }`}>
                          {application.status}
                        </span>
                      </div>
                    </div>
                  ))}
                  
                  {/* Job Applications */}
                  {jobApplications.slice(0, 2).map(application => (
                    <div key={application.id} className="list-group-item border-0 px-0">
                      <div className="d-flex justify-content-between align-items-start">
                        <div>
                          <h6 className="mb-1">{application.jobTitle}</h6>
                          <p className="text-muted small mb-1">{application.companyName}</p>
                          <small className="text-muted">
                            Applied: {new Date(application.appliedAt?.toDate?.() || application.appliedAt).toLocaleDateString()}
                          </small>
                        </div>
                        <span className={`badge ${
                          application.status === 'accepted' ? 'bg-success' :
                          application.status === 'rejected' ? 'bg-danger' : 'bg-warning'
                        }`}>
                          {application.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderApplications = () => (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white border-0">
        <h5 className="mb-0">My Course Applications</h5>
      </div>
      <div className="card-body">
        {applications.length === 0 ? (
          <div className="text-center py-5">
            <i className="fas fa-file-alt fa-4x text-muted mb-3"></i>
            <h5 className="text-muted">No Course Applications Yet</h5>
            <p className="text-muted">Start by browsing available courses and institutions</p>
            <button 
              className="btn btn-primary"
              onClick={() => setActiveSection('courses')}
            >
              Browse Courses
            </button>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover">
              <thead className="table-light">
                <tr>
                  <th>Course</th>
                  <th>Institution</th>
                  <th>Application Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map(application => (
                  <tr key={application.id}>
                    <td>
                      <div className="fw-bold">{application.courseName}</div>
                    </td>
                    <td>{application.institutionName}</td>
                    <td>
                      {new Date(application.applicationDate?.toDate?.() || application.applicationDate).toLocaleDateString()}
                    </td>
                    <td>
                      <span className={`badge ${
                        application.status === 'admitted' ? 'bg-success' :
                        application.status === 'rejected' ? 'bg-danger' : 'bg-warning'
                      }`}>
                        {application.status}
                      </span>
                    </td>
                    <td>
                      {application.status === 'admitted' && (
                        <button className="btn btn-success btn-sm">
                          Admitted
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  const renderCourses = () => (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white border-0">
        <h5 className="mb-0">Available Courses</h5>
        <p className="text-muted mb-0">Browse and apply to courses from real institutions</p>
      </div>
      <div className="card-body">
        {courses.length === 0 ? (
          <div className="text-center py-5">
            <i className="fas fa-book fa-4x text-muted mb-3"></i>
            <h5 className="text-muted">No Courses Available</h5>
            <p className="text-muted">Institutions haven't published any courses yet</p>
          </div>
        ) : (
          <div className="row">
            {courses.map(course => {
              const institution = institutions.find(inst => inst.id === course.instituteId);
              const studentApplicationsToInstitution = applications.filter(app => app.instituteId === course.instituteId);
              const canApply = studentApplicationsToInstitution.length < 2;

              return (
                <div key={course.id} className="col-md-6 mb-4">
                  <div className="card h-100">
                    <div className="card-body">
                      <h5 className="card-title">{course.name}</h5>
                      <h6 className="card-subtitle mb-2 text-muted">
                        {institution?.name || 'Unknown Institution'}
                      </h6>
                      <p className="card-text small text-muted">
                        {course.description || 'No description available'}
                      </p>
                      <div className="mb-2">
                        <small className="text-muted">
                          <strong>Faculty:</strong> {course.faculty}
                        </small>
                      </div>
                      <div className="mb-2">
                        <small className="text-muted">
                          <strong>Duration:</strong> {course.duration}
                        </small>
                      </div>
                      {course.requirements && (
                        <div className="mb-3">
                          <small className="text-muted">
                            <strong>Requirements:</strong> {course.requirements}
                          </small>
                        </div>
                      )}
                    </div>
                    <div className="card-footer bg-white">
                      {canApply ? (
                        <button 
                          className="btn btn-primary w-100"
                          onClick={() => handleApplyToCourse(course.id, course.instituteId)}
                          disabled={loading}
                        >
                          {loading ? 'Applying...' : 'Apply to Course'}
                        </button>
                      ) : (
                        <button className="btn btn-secondary w-100" disabled>
                          Maximum 2 applications reached for this institution
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  const renderInstitutions = () => (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white border-0">
        <h5 className="mb-0">Higher Learning Institutions</h5>
        <p className="text-muted mb-0">Discover institutions and their course offerings</p>
      </div>
      <div className="card-body">
        {institutions.length === 0 ? (
          <div className="text-center py-5">
            <i className="fas fa-university fa-4x text-muted mb-3"></i>
            <h5 className="text-muted">No Institutions Available</h5>
            <p className="text-muted">Institutions will appear here when they register</p>
          </div>
        ) : (
          <div className="row">
            {institutions.map(institution => {
              const institutionCourses = courses.filter(course => course.instituteId === institution.id);
              const studentApplications = applications.filter(app => app.instituteId === institution.id);
              
              return (
                <div key={institution.id} className="col-md-6 mb-4">
                  <div className="card h-100">
                    <div className="card-body">
                      <h5 className="card-title">{institution.name}</h5>
                      <p className="card-text text-muted">
                        {institution.description || 'No description available'}
                      </p>
                      
                      <div className="mb-3">
                        <small className="text-muted">
                          <strong>Contact:</strong> {institution.phone || 'Not provided'}
                        </small>
                      </div>
                      
                      <div className="mb-3">
                        <small className="text-muted">
                          <strong>Address:</strong> {institution.address || 'Not provided'}
                        </small>
                      </div>

                      <div className="mb-3">
                        <small className="text-muted">
                          <strong>Available Courses:</strong> {institutionCourses.length}
                        </small>
                      </div>

                      <div className="mb-3">
                        <small className="text-muted">
                          <strong>Your Applications:</strong> {studentApplications.length}/2
                        </small>
                      </div>

                      {institution.website && (
                        <div className="mb-3">
                          <a href={institution.website} target="_blank" rel="noopener noreferrer" className="small">
                            Visit Website
                          </a>
                        </div>
                      )}
                    </div>
                    <div className="card-footer bg-white">
                      <button 
                        className="btn btn-outline-primary w-100"
                        onClick={() => setActiveSection('courses')}
                      >
                        View Courses
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  const renderJobs = () => (
    <JobBoard />
  );

  const renderCompanies = () => (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white border-0">
        <h5 className="mb-0">Partner Companies</h5>
        <p className="text-muted mb-0">Explore companies that offer employment opportunities</p>
      </div>
      <div className="card-body">
        <div className="alert alert-info">
          <h6>Career Placement Opportunities</h6>
          <p className="mb-2">
            After completing your studies, you can connect with our partner companies for employment opportunities.
          </p>
          <p className="mb-0">
            Companies can view your profile, academic performance, and qualifications to match you with suitable job positions.
          </p>
        </div>

        <div className="row">
          <div className="col-md-6 mb-4">
            <div className="card border-success h-100">
              <div className="card-header bg-success text-white">
                <h6 className="mb-0">For Current Students</h6>
              </div>
              <div className="card-body">
                <ul className="list-unstyled">
                  <li className="mb-2">
                    <i className="fas fa-check text-success me-2"></i>
                    Focus on your studies and maintain good academic performance
                  </li>
                  <li className="mb-2">
                    <i className="fas fa-check text-success me-2"></i>
                    Complete your student profile with accurate information
                  </li>
                  <li className="mb-2">
                    <i className="fas fa-check text-success me-2"></i>
                    Upload your academic transcripts when available
                  </li>
                  <li className="mb-2">
                    <i className="fas fa-check text-success me-2"></i>
                    Add any additional certificates or achievements
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="col-md-6 mb-4">
            <div className="card border-primary h-100">
              <div className="card-header bg-primary text-white">
                <h6 className="mb-0">For Graduates</h6>
              </div>
              <div className="card-body">
                <ul className="list-unstyled">
                  <li className="mb-2">
                    <i className="fas fa-briefcase text-primary me-2"></i>
                    Mark your profile as "Graduated" when you complete studies
                  </li>
                  <li className="mb-2">
                    <i className="fas fa-briefcase text-primary me-2"></i>
                    Browse job opportunities from partner companies
                  </li>
                  <li className="mb-2">
                    <i className="fas fa-briefcase text-primary me-2"></i>
                    Receive job notifications matching your qualifications
                  </li>
                  <li className="mb-2">
                    <i className="fas fa-briefcase text-primary me-2"></i>
                    Apply directly to positions that interest you
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center mt-4">
          <button 
            className="btn btn-primary me-3"
            onClick={() => setActiveSection('jobs')}
          >
            Browse Job Opportunities
          </button>
          <button 
            className="btn btn-outline-primary"
            onClick={() => setActiveSection('profile')}
          >
            Update Your Profile
          </button>
        </div>
      </div>
    </div>
  );

  const renderProfile = () => (
    <StudentProfile />
  );

  const renderAdmissions = () => (
    <AdmissionSelection />
  );

  return (
    <div className="min-vh-100 bg-light d-flex flex-column">
      {/* Navigation Bar */}
      <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow">
        <div className="container-fluid">
          <span className="navbar-brand fw-bold">Student Portal</span>
          
          <div className="navbar-nav me-auto">
            <button 
              className={`nav-link btn btn-link text-white ${activeSection === 'overview' ? 'active fw-bold' : ''}`}
              onClick={() => setActiveSection('overview')}
            >
              Dashboard
            </button>
            <button 
              className={`nav-link btn btn-link text-white ${activeSection === 'applications' ? 'active fw-bold' : ''}`}
              onClick={() => setActiveSection('applications')}
            >
              My Applications
            </button>
            <button 
              className={`nav-link btn btn-link text-white ${activeSection === 'courses' ? 'active fw-bold' : ''}`}
              onClick={() => setActiveSection('courses')}
            >
              Browse Courses
            </button>
            <button 
              className={`nav-link btn btn-link text-white ${activeSection === 'institutions' ? 'active fw-bold' : ''}`}
              onClick={() => setActiveSection('institutions')}
            >
              Institutions
            </button>
            <button 
              className={`nav-link btn btn-link text-white ${activeSection === 'jobs' ? 'active fw-bold' : ''}`}
              onClick={() => setActiveSection('jobs')}
            >
              Jobs
            </button>
            <button 
              className={`nav-link btn btn-link text-white ${activeSection === 'companies' ? 'active fw-bold' : ''}`}
              onClick={() => setActiveSection('companies')}
            >
              Companies
            </button>
            <button 
              className={`nav-link btn btn-link text-white ${activeSection === 'profile' ? 'active fw-bold' : ''}`}
              onClick={() => setActiveSection('profile')}
            >
              Profile
            </button>
          </div>

          <div className="navbar-nav">
            <div className="nav-item dropdown">
              <button className="btn btn-outline-light dropdown-toggle" data-bs-toggle="dropdown">
                {currentUser?.email || 'User'}
              </button>
              <ul className="dropdown-menu dropdown-menu-end">
                <li>
                  <button className="dropdown-item text-danger" onClick={logout}>
                    Logout
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="container-fluid p-4 flex-grow-1">
        {/* Messages */}
        {message && (
          <div className="container mt-3">
            <div className={`alert ${message.includes('Failed') ? 'alert-danger' : 'alert-success'} alert-dismissible fade show`}>
              {message}
              <button type="button" className="btn-close" onClick={() => setMessage('')}></button>
            </div>
          </div>
        )}

        {/* Content Sections */}
        {activeSection === 'overview' && renderOverview()}
        {activeSection === 'applications' && renderApplications()}
        {activeSection === 'courses' && renderCourses()}
        {activeSection === 'institutions' && renderInstitutions()}
        {activeSection === 'jobs' && renderJobs()}
        {activeSection === 'companies' && renderCompanies()}
        {activeSection === 'profile' && renderProfile()}
        {activeSection === 'admissions' && renderAdmissions()}
      </div>

      {/* Footer */}
      <footer className="bg-dark text-white py-4 mt-auto">
        <div className="container">
          <div className="row">
            <div className="col-md-6">
              <h5>Career Guidance Platform</h5>
              <p className="mb-0">Student Portal</p>
              <small className="text-muted">
                Your gateway to higher education and career opportunities
              </small>
            </div>
            <div className="col-md-6 text-md-end">
              <p className="mb-1">
                <strong>{studentProfile?.fullName || 'Student Dashboard'}</strong>
              </p>
              <p className="mb-0 text-muted">
                &copy; 2025 Career Guidance Platform. All rights reserved.
              </p>
              <small className="text-muted">
                Logged in as: {currentUser?.email}
              </small>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
};

export default StudentDashboard;