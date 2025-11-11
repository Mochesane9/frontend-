import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../services/firebase';
import { collection, addDoc, getDocs, query, where, updateDoc, doc, getDoc, setDoc, arrayUnion, deleteField } from 'firebase/firestore';
// ADDED: Import relationship service
import { relationshipService } from '../../services/relationshipService';

const InstituteDashboard = () => {
  const { currentUser, logout } = useAuth(); // Changed from 'user' to 'currentUser'
  const [activeSection, setActiveSection] = useState('overview');
  const [courses, setCourses] = useState([]);
  const [faculties, setFaculties] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [instituteProfile, setInstituteProfile] = useState(null);
  
  // ADDED: New state variables
  const [waitingList, setWaitingList] = useState([]);
  const [admittedStudents, setAdmittedStudents] = useState([]);
  
  // Form states
  const [showAddCourseModal, setShowAddCourseModal] = useState(false);
  const [showAddFacultyModal, setShowAddFacultyModal] = useState(false);
  const [showAdmissionsModal, setShowAdmissionsModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [newCourse, setNewCourse] = useState({
    name: '',
    faculty: '',
    duration: '',
    requirements: '',
    description: ''
  });
  const [newFaculty, setNewFaculty] = useState({
    name: '',
    description: ''
  });
  const [admissionsSettings, setAdmissionsSettings] = useState({
    isOpen: false,
    openingDate: '',
    closingDate: '',
    requirements: ''
  });
  const [profileForm, setProfileForm] = useState({
    name: '',
    description: '',
    phone: '',
    address: '',
    website: '',
    logo: '',
    prospectus: ''
  });
  const [message, setMessage] = useState('');

  // Create institute profile if it doesn't exist
  const createInstituteProfile = async () => {
    if (!currentUser) {
      throw new Error('User not authenticated');
    }

    try {
      const profileDoc = await getDoc(doc(db, 'institutions', currentUser.uid));
      if (!profileDoc.exists()) {
        await setDoc(doc(db, 'institutions', currentUser.uid), {
          name: currentUser.email.split('@')[0] + ' University',
          description: 'Higher education institution',
          phone: '',
          address: '',
          website: '',
          logo: '',
          prospectus: '',
          contactEmail: currentUser.email,
          admissionsOpen: false,
          createdAt: new Date(),
          updatedAt: new Date()
        });
        console.log('Institute profile created successfully');
      }
    } catch (error) {
      console.error('Error creating institute profile:', error);
      throw error;
    }
  };

  useEffect(() => {
    if (currentUser) {
      loadInstituteData();
    }
  }, [currentUser]);

  const loadInstituteData = async () => {
    if (!currentUser) {
      showMessage('User authentication required. Please login again.', 'error');
      return;
    }
    
    setLoading(true);
    try {
      // Create institute profile if it doesn't exist
      await createInstituteProfile();

      // Load institute profile
      const profileDoc = await getDoc(doc(db, 'institutions', currentUser.uid));
      if (profileDoc.exists()) {
        const profileData = profileDoc.data();
        setInstituteProfile(profileData);
        setProfileForm({
          name: profileData.name || '',
          description: profileData.description || '',
          phone: profileData.phone || '',
          address: profileData.address || '',
          website: profileData.website || '',
          logo: profileData.logo || '',
          prospectus: profileData.prospectus || ''
        });
        setAdmissionsSettings({
          isOpen: profileData.admissionsOpen || false,
          openingDate: profileData.admissionsOpeningDate || '',
          closingDate: profileData.admissionsClosingDate || '',
          requirements: profileData.admissionsRequirements || ''
        });

        // ADDED: Load waiting list from institute profile
        if (profileData.waitingList) {
          const waitingWithDetails = await Promise.all(
            profileData.waitingList.map(async (item) => {
              try {
                const studentDoc = await getDoc(doc(db, 'students', item.studentId));
                const courseDoc = await getDoc(doc(db, 'courses', item.courseId));
                
                return {
                  ...item,
                  studentName: studentDoc.exists() ? studentDoc.data().fullName : 'Unknown Student',
                  courseName: courseDoc.exists() ? courseDoc.data().name : 'Unknown Course'
                };
              } catch (error) {
                console.error('Error loading waiting list item:', error);
                return {
                  ...item,
                  studentName: 'Unknown Student',
                  courseName: 'Unknown Course'
                };
              }
            })
          );
          setWaitingList(waitingWithDetails);
        }

        // ADDED: Load admitted students
        if (profileData.admittedStudents) {
          setAdmittedStudents(profileData.admittedStudents);
        }
      }

      // Load courses
      const coursesQuery = query(collection(db, 'courses'), where('instituteId', '==', currentUser.uid));
      const coursesSnapshot = await getDocs(coursesQuery);
      const coursesData = coursesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setCourses(coursesData);

      // Load faculties
      const facultiesQuery = query(collection(db, 'faculties'), where('instituteId', '==', currentUser.uid));
      const facultiesSnapshot = await getDocs(facultiesQuery);
      const facultiesData = facultiesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setFaculties(facultiesData);

      // Load applications with enhanced method
      await loadApplications(coursesData);

    } catch (error) {
      showMessage('Failed to load data: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // ADDED: Enhanced application loading with real connections
  const loadApplications = async (coursesData) => {
    try {
      let applicationsData = [];
      
      // Method 1: Query by instituteId (primary method)
      try {
        const applicationsQuery = query(
          collection(db, 'applications'), 
          where('instituteId', '==', currentUser.uid)
        );
        const applicationsSnapshot = await getDocs(applicationsQuery);
        applicationsData = applicationsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        console.log('Applications found by instituteId:', applicationsData.length);
      } catch (error) {
        console.log('No applications found by instituteId:', error.message);
      }

      // Method 2: Query by course IDs (fallback)
      if (applicationsData.length === 0 && coursesData.length > 0) {
        const courseIds = coursesData.map(course => course.id);
        for (const courseId of courseIds) {
          try {
            const courseApplicationsQuery = query(
              collection(db, 'applications'), 
              where('courseId', '==', courseId)
            );
            const courseApplicationsSnapshot = await getDocs(courseApplicationsQuery);
            const courseApps = courseApplicationsSnapshot.docs.map(doc => ({
              id: doc.id,
              ...doc.data()
            }));
            applicationsData = [...applicationsData, ...courseApps];
          } catch (error) {
            console.log('No applications for course:', courseId, error.message);
          }
        }
      }

      // Enrich applications with student and course data
      const enrichedApplications = [];
      
      for (const app of applicationsData) {
        try {
          // Get student details
          let studentData = {};
          if (app.studentId) {
            const studentDoc = await getDoc(doc(db, 'students', app.studentId));
            if (studentDoc.exists()) {
              studentData = studentDoc.data();
            }
          }

          // Get course details
          let courseData = {};
          if (app.courseId) {
            const courseDoc = await getDoc(doc(db, 'courses', app.courseId));
            if (courseDoc.exists()) {
              courseData = courseDoc.data();
            }
          }

          enrichedApplications.push({
            id: app.id,
            applicationId: app.applicationId || app.id,
            studentId: app.studentId,
            studentName: studentData.fullName || 'Unknown Student',
            studentEmail: studentData.email || 'No email',
            courseId: app.courseId,
            courseName: courseData.name || 'Unknown Course',
            applicationDate: app.applicationDate || app.appliedAt || new Date(),
            status: app.status || 'pending',
            gpa: studentData.gpa || 0,
            educationLevel: studentData.education?.level || 'Not specified',
            ...app
          });
        } catch (error) {
          console.error('Error enriching application:', error);
          // Add basic application data even if enrichment fails
          enrichedApplications.push({
            id: app.id,
            applicationId: app.applicationId || app.id,
            studentId: app.studentId,
            studentName: 'Unknown Student',
            studentEmail: 'No email',
            courseId: app.courseId,
            courseName: 'Unknown Course',
            applicationDate: app.applicationDate || app.appliedAt || new Date(),
            status: app.status || 'pending',
            ...app
          });
        }
      }
      
      console.log('Final enriched applications:', enrichedApplications);
      setApplications(enrichedApplications);

    } catch (error) {
      console.error('Error loading applications:', error);
      setApplications([]);
    }
  };

  const showMessage = (msg, type = 'success') => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 5000);
  };

  const handleAddFaculty = async (e) => {
    e.preventDefault();
    
    if (!currentUser) {
      showMessage('User authentication required. Please login again.', 'error');
      return;
    }

    if (!newFaculty.name.trim()) {
      showMessage('Faculty name is required', 'error');
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, 'faculties'), {
        ...newFaculty,
        instituteId: currentUser.uid,
        createdAt: new Date()
      });
      showMessage('Faculty added successfully!');
      setShowAddFacultyModal(false);
      setNewFaculty({ name: '', description: '' });
      loadInstituteData();
    } catch (error) {
      showMessage('Failed to add faculty: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddCourse = async (e) => {
    e.preventDefault();
    
    if (!currentUser) {
      showMessage('User authentication required. Please login again.', 'error');
      return;
    }

    if (!newCourse.name.trim() || !newCourse.faculty.trim() || !newCourse.duration.trim()) {
      showMessage('Course name, faculty, and duration are required', 'error');
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, 'courses'), {
        ...newCourse,
        instituteId: currentUser.uid,
        createdAt: new Date(),
        status: 'Active',
        students: 0
      });
      showMessage('Course added successfully!');
      setShowAddCourseModal(false);
      setNewCourse({ name: '', faculty: '', duration: '', requirements: '', description: '' });
      loadInstituteData();
    } catch (error) {
      showMessage('Failed to add course: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // ADDED: Real connection admission handling using relationship service
  const handleAdmitStudent = async (application) => {
    try {
      // First check if student is already admitted to multiple institutions
      await checkMultipleAdmissions(application.studentId, application.id);

      // Use relationship service to admit student
      if (relationshipService && relationshipService.admitStudent) {
        await relationshipService.admitStudent(
          application.applicationId,
          currentUser.uid, // institutionId
          application.studentId,
          application.courseId
        );
      } else {
        // Fallback: Direct Firestore update
        await updateDoc(doc(db, 'applications', application.id), {
          status: 'admitted',
          admittedAt: new Date(),
          updatedAt: new Date()
        });

        // Update institute profile with admitted student
        await updateDoc(doc(db, 'institutions', currentUser.uid), {
          admittedStudents: arrayUnion({
            studentId: application.studentId,
            courseId: application.courseId,
            applicationId: application.applicationId,
            admittedAt: new Date(),
            studentName: application.studentName
          }),
          updatedAt: new Date()
        });
      }

      showMessage('Student admitted successfully!');
      loadInstituteData();
    } catch (error) {
      showMessage('Failed to admit student: ' + error.message, 'error');
    }
  };

  // ADDED: Check for multiple admissions
  const checkMultipleAdmissions = async (studentId, currentApplicationId) => {
    try {
      // Check if student has other admitted applications
      const studentApplicationsQuery = query(
        collection(db, 'applications'),
        where('studentId', '==', studentId),
        where('status', '==', 'admitted')
      );
      
      const studentAppsSnapshot = await getDocs(studentApplicationsQuery);
      const otherAdmissions = studentAppsSnapshot.docs
        .filter(doc => doc.id !== currentApplicationId)
        .map(doc => ({ id: doc.id, ...doc.data() }));

      if (otherAdmissions.length > 0) {
        console.log('Student has other admissions:', otherAdmissions);
        showMessage('Warning: Student has been admitted to other institutions', 'warning');
      }
    } catch (error) {
      console.error('Error checking multiple admissions:', error);
    }
  };

  // ADDED: Real connection rejection handling
  const handleRejectStudent = async (application) => {
    try {
      await updateDoc(doc(db, 'applications', application.id), {
        status: 'rejected',
        rejectedAt: new Date(),
        updatedAt: new Date()
      });

      showMessage('Application rejected successfully!');
      loadInstituteData();
    } catch (error) {
      showMessage('Failed to reject application: ' + error.message, 'error');
    }
  };

  // ADDED: Waitlist student functionality
  const handleWaitlistStudent = async (application) => {
    try {
      // Update application status
      await updateDoc(doc(db, 'applications', application.id), {
        status: 'waitlisted',
        waitlistedAt: new Date(),
        updatedAt: new Date()
      });

      // Add to institute waiting list
      await updateDoc(doc(db, 'institutions', currentUser.uid), {
        waitingList: arrayUnion({
          studentId: application.studentId,
          courseId: application.courseId,
          applicationId: application.applicationId,
          status: 'waiting',
          addedAt: new Date(),
          studentName: application.studentName,
          courseName: application.courseName
        }),
        updatedAt: new Date()
      });

      showMessage('Student added to waiting list!');
      loadInstituteData();
    } catch (error) {
      showMessage('Failed to add to waiting list: ' + error.message, 'error');
    }
  };

  // ADDED: Promote from waiting list
  const handlePromoteFromWaitlist = async (waitingItem) => {
    try {
      // Remove from waiting list
      const instituteRef = doc(db, 'institutions', currentUser.uid);
      const instituteDoc = await getDoc(instituteRef);
      const instituteData = instituteDoc.data();
      
      const updatedWaitingList = instituteData.waitingList.filter(
        item => item.applicationId !== waitingItem.applicationId
      );

      // Update application status to admitted
      const applicationsQuery = query(
        collection(db, 'applications'),
        where('studentId', '==', waitingItem.studentId),
        where('courseId', '==', waitingItem.courseId)
      );
      const applicationsSnapshot = await getDocs(applicationsQuery);
      
      if (!applicationsSnapshot.empty) {
        const applicationDoc = applicationsSnapshot.docs[0];
        await updateDoc(doc(db, 'applications', applicationDoc.id), {
          status: 'admitted',
          admittedAt: new Date(),
          updatedAt: new Date()
        });
      }

      // Update institute waiting list and add to admitted
      await updateDoc(instituteRef, {
        waitingList: updatedWaitingList,
        admittedStudents: arrayUnion({
          studentId: waitingItem.studentId,
          courseId: waitingItem.courseId,
          applicationId: waitingItem.applicationId,
          admittedAt: new Date(),
          studentName: waitingItem.studentName,
          promotedFromWaitlist: true
        }),
        updatedAt: new Date()
      });

      showMessage('Student promoted from waiting list and admitted!');
      loadInstituteData();
    } catch (error) {
      showMessage('Failed to promote from waiting list: ' + error.message, 'error');
    }
  };

  // UPDATED: Application status handler to use real connections
  const handleUpdateApplicationStatus = async (application, status) => {
    try {
      switch (status) {
        case 'admitted':
          await handleAdmitStudent(application);
          break;
        case 'rejected':
          await handleRejectStudent(application);
          break;
        case 'waitlisted':
          await handleWaitlistStudent(application);
          break;
        default:
          await updateDoc(doc(db, 'applications', application.id), {
            status: status,
            updatedAt: new Date()
          });
          showMessage(`Application ${status} successfully!`);
          loadInstituteData();
      }
    } catch (error) {
      showMessage('Failed to update application: ' + error.message, 'error');
    }
  };

  const handlePublishAdmissions = async (e) => {
    e.preventDefault();
    
    if (!currentUser) {
      showMessage('User authentication required. Please login again.', 'error');
      return;
    }

    setLoading(true);
    try {
      await createInstituteProfile();
      
      await updateDoc(doc(db, 'institutions', currentUser.uid), {
        admissionsOpen: admissionsSettings.isOpen,
        admissionsOpeningDate: admissionsSettings.openingDate,
        admissionsClosingDate: admissionsSettings.closingDate,
        admissionsRequirements: admissionsSettings.requirements,
        updatedAt: new Date()
      });

      // Create notification for students when admissions open
      if (admissionsSettings.isOpen) {
        await createAdmissionNotification();
      }

      showMessage(`Admissions ${admissionsSettings.isOpen ? 'published' : 'closed'} successfully!`);
      setShowAdmissionsModal(false);
      loadInstituteData();
    } catch (error) {
      showMessage('Failed to update admissions: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const createAdmissionNotification = async () => {
    if (!currentUser) return;
    
    try {
      await addDoc(collection(db, 'notifications'), {
        type: 'admission_open',
        title: `Admissions Open at ${instituteProfile?.name || 'Your Institution'}`,
        message: `Applications are now being accepted for the upcoming academic year. Apply before ${admissionsSettings.closingDate}.`,
        instituteId: currentUser.uid,
        instituteName: instituteProfile?.name,
        forUserType: 'student',
        createdAt: new Date(),
        isRead: false
      });
    } catch (error) {
      console.error('Error creating notification:', error);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    
    if (!currentUser) {
      showMessage('User authentication required. Please login again.', 'error');
      return;
    }

    setLoading(true);
    try {
      await createInstituteProfile();
      
      await updateDoc(doc(db, 'institutions', currentUser.uid), {
        ...profileForm,
        updatedAt: new Date()
      });
      showMessage('Profile updated successfully!');
      setShowProfileModal(false);
      loadInstituteData();
    } catch (error) {
      showMessage('Failed to update profile: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Calculate stats - UPDATED with waiting list
  const pendingApplications = applications.filter(app => app.status === 'pending').length;
  const admittedStudentsCount = applications.filter(app => app.status === 'admitted').length;
  const waitlistedStudents = applications.filter(app => app.status === 'waitlisted').length;
  const admissionRate = applications.length > 0 ? `${Math.round((admittedStudentsCount / applications.length) * 100)}%` : '0%';

  const stats = {
    totalCourses: courses.length,
    activeStudents: admittedStudentsCount,
    pendingApplications: pendingApplications,
    waitlistedStudents: waitlistedStudents,
    admissionRate: admissionRate,
    waitingListCount: waitingList.length
  };

  return (
    <div className="min-vh-100 bg-light d-flex flex-column">
      {/* Header */}
      <div className="row bg-white shadow-sm py-3">
        <div className="col">
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <h2 className="mb-1">Institute Dashboard</h2>
              <p className="text-muted mb-0">
                Welcome back, {instituteProfile?.name || currentUser?.email}
              </p>
            </div>
            <div className="d-flex align-items-center gap-3">
              <span className="text-muted">{currentUser?.email}</span>
              <button className="btn btn-outline-danger btn-sm" onClick={logout}>
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation - UPDATED with Waiting List tab */}
      <div className="row bg-light border-bottom">
        <div className="col">
          <nav className="nav nav-pills">
            <button className={`nav-link ${activeSection === 'overview' ? 'active' : ''}`} onClick={() => setActiveSection('overview')}>
              Overview
            </button>
            <button className={`nav-link ${activeSection === 'courses' ? 'active' : ''}`} onClick={() => setActiveSection('courses')}>
              Courses
            </button>
            <button className={`nav-link ${activeSection === 'applications' ? 'active' : ''}`} onClick={() => setActiveSection('applications')}>
              Applications
            </button>
            <button className={`nav-link ${activeSection === 'faculties' ? 'active' : ''}`} onClick={() => setActiveSection('faculties')}>
              Faculties
            </button>
            {/* ADDED: Waiting List Tab */}
            <button className={`nav-link ${activeSection === 'waiting-list' ? 'active' : ''}`} onClick={() => setActiveSection('waiting-list')}>
              Waiting List ({waitingList.length})
            </button>
          </nav>
        </div>
      </div>

      {/* Messages */}
      {message && (
        <div className="container mt-3">
          <div className={`alert ${message.includes('Failed') || message.includes('Warning') ? 'alert-danger' : 'alert-success'} alert-dismissible fade show`}>
            {message}
            <button type="button" className="btn-close" onClick={() => setMessage('')}></button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="container mt-4 flex-grow-1">
        {activeSection === 'overview' && (
          <div className="row">
            {/* UPDATED: Added Waiting List stat card */}
            <div className="col-md-3 mb-4">
              <div className="card border-0 bg-primary text-white shadow-sm">
                <div className="card-body text-center">
                  <h3 className="mb-0">{stats.totalCourses}</h3>
                  <small>Total Courses</small>
                </div>
              </div>
            </div>
            <div className="col-md-3 mb-4">
              <div className="card border-0 bg-success text-white shadow-sm">
                <div className="card-body text-center">
                  <h3 className="mb-0">{stats.activeStudents}</h3>
                  <small>Active Students</small>
                </div>
              </div>
            </div>
            <div className="col-md-3 mb-4">
              <div className="card border-0 bg-warning text-dark shadow-sm">
                <div className="card-body text-center">
                  <h3 className="mb-0">{stats.pendingApplications}</h3>
                  <small>Pending Applications</small>
                </div>
              </div>
            </div>
            <div className="col-md-3 mb-4">
              <div className="card border-0 bg-info text-white shadow-sm">
                <div className="card-body text-center">
                  <h3 className="mb-0">{stats.admissionRate}</h3>
                  <small>Admission Rate</small>
                </div>
              </div>
            </div>

            {/* ADDED: Waiting List Stat Card */}
            <div className="col-md-3 mb-4">
              <div className="card border-0 bg-secondary text-white shadow-sm">
                <div className="card-body text-center">
                  <h3 className="mb-0">{stats.waitingListCount}</h3>
                  <small>On Waiting List</small>
                </div>
              </div>
            </div>

            <div className="col-lg-8 mb-4">
              <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-0">
                  <h5 className="mb-0">Recent Applications</h5>
                </div>
                <div className="card-body">
                  {applications.length === 0 ? (
                    <div className="text-center py-4 text-muted">
                      <p>No applications found</p>
                      <small>Student applications will appear here when they apply to your courses</small>
                    </div>
                  ) : (
                    <div className="table-responsive">
                      <table className="table table-hover">
                        <thead>
                          <tr>
                            <th>Student</th>
                            <th>Course</th>
                            <th>Date</th>
                            <th>Status</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {applications.slice(0, 5).map(app => (
                            <tr key={app.id}>
                              <td>
                                <div>{app.studentName}</div>
                                <small className="text-muted">GPA: {app.gpa || 'N/A'}</small>
                              </td>
                              <td>{app.courseName}</td>
                              <td>{new Date(app.applicationDate?.toDate?.() || app.applicationDate).toLocaleDateString()}</td>
                              <td>
                                <span className={`badge ${
                                  app.status === 'admitted' ? 'bg-success' :
                                  app.status === 'rejected' ? 'bg-danger' :
                                  app.status === 'waitlisted' ? 'bg-warning' : 'bg-secondary'
                                }`}>
                                  {app.status}
                                </span>
                              </td>
                              <td>
                                <div className="btn-group">
                                  <button 
                                    className="btn btn-sm btn-outline-success"
                                    onClick={() => handleUpdateApplicationStatus(app, 'admitted')}
                                    disabled={app.status === 'admitted'}
                                  >
                                    Admit
                                  </button>
                                  <button 
                                    className="btn btn-sm btn-outline-warning"
                                    onClick={() => handleUpdateApplicationStatus(app, 'waitlisted')}
                                    disabled={app.status === 'waitlisted'}
                                  >
                                    Waitlist
                                  </button>
                                  <button 
                                    className="btn btn-sm btn-outline-danger"
                                    onClick={() => handleUpdateApplicationStatus(app, 'rejected')}
                                    disabled={app.status === 'rejected'}
                                  >
                                    Reject
                                  </button>
                                </div>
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

            <div className="col-lg-4 mb-4">
              <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-0">
                  <h5 className="mb-0">Quick Actions</h5>
                </div>
                <div className="card-body">
                  <div className="d-grid gap-2">
                    <button className="btn btn-outline-primary text-start p-3" onClick={() => setShowAddCourseModal(true)}>
                      <div className="fw-bold">Add New Course</div>
                      <small className="text-muted">Create new course offering</small>
                    </button>
                    <button className="btn btn-outline-success text-start p-3" onClick={() => setShowAddFacultyModal(true)}>
                      <div className="fw-bold">Manage Faculties</div>
                      <small className="text-muted">Add or update faculties</small>
                    </button>
                    <button className="btn btn-outline-info text-start p-3" onClick={() => setShowAdmissionsModal(true)}>
                      <div className="fw-bold">Publish Admissions</div>
                      <small className="text-muted">Update admission status</small>
                    </button>
                    <button className="btn btn-outline-warning text-start p-3" onClick={() => setShowProfileModal(true)}>
                      <div className="fw-bold">Institution Profile</div>
                      <small className="text-muted">Update institution information</small>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'courses' && (
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white border-0 d-flex justify-content-between align-items-center">
              <h5 className="mb-0">Course Management</h5>
              <button className="btn btn-primary" onClick={() => setShowAddCourseModal(true)}>
                Add New Course
              </button>
            </div>
            <div className="card-body">
              {courses.length === 0 ? (
                <div className="text-center py-4 text-muted">
                  <p>No courses found</p>
                  <button className="btn btn-primary mt-2" onClick={() => setShowAddCourseModal(true)}>
                    Add First Course
                  </button>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover">
                    <thead className="table-light">
                      <tr>
                        <th>Course Name</th>
                        <th>Faculty</th>
                        <th>Duration</th>
                        <th>Requirements</th>
                        <th>Applications</th>
                      </tr>
                    </thead>
                    <tbody>
                      {courses.map(course => {
                        const courseApplications = applications.filter(app => app.courseId === course.id);
                        return (
                          <tr key={course.id}>
                            <td className="fw-bold">{course.name}</td>
                            <td>{course.faculty}</td>
                            <td>{course.duration}</td>
                            <td><small>{course.requirements || 'None'}</small></td>
                            <td>
                              <span className="badge bg-primary">{courseApplications.length}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeSection === 'applications' && (
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white border-0">
              <h5 className="mb-0">Student Applications ({applications.length})</h5>
            </div>
            <div className="card-body">
              {applications.length === 0 ? (
                <div className="text-center py-4 text-muted">
                  <p>No applications found</p>
                  <small>Student applications will appear here when they apply to your courses</small>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover">
                    <thead className="table-light">
                      <tr>
                        <th>Student Name</th>
                        <th>Course Applied</th>
                        <th>Application Date</th>
                        <th>GPA</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {applications.map(app => (
                        <tr key={app.id}>
                          <td>
                            <div className="fw-bold">{app.studentName}</div>
                            <small className="text-muted">{app.studentEmail}</small>
                          </td>
                          <td>{app.courseName}</td>
                          <td>{new Date(app.applicationDate?.toDate?.() || app.applicationDate).toLocaleDateString()}</td>
                          <td>
                            <span className={`badge ${app.gpa >= 3.0 ? 'bg-success' : 'bg-warning'}`}>
                              {app.gpa || 'N/A'}
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${
                              app.status === 'admitted' ? 'bg-success' :
                              app.status === 'rejected' ? 'bg-danger' :
                              app.status === 'waitlisted' ? 'bg-warning' : 'bg-secondary'
                            }`}>
                              {app.status}
                            </span>
                          </td>
                          <td>
                            <div className="btn-group">
                              <button 
                                className="btn btn-sm btn-outline-success"
                                onClick={() => handleUpdateApplicationStatus(app, 'admitted')}
                                disabled={app.status === 'admitted'}
                              >
                                Admit
                              </button>
                              <button 
                                className="btn btn-sm btn-outline-warning"
                                onClick={() => handleUpdateApplicationStatus(app, 'waitlisted')}
                                disabled={app.status === 'waitlisted'}
                              >
                                Waitlist
                              </button>
                              <button 
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => handleUpdateApplicationStatus(app, 'rejected')}
                                disabled={app.status === 'rejected'}
                              >
                                Reject
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeSection === 'faculties' && (
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white border-0 d-flex justify-content-between align-items-center">
              <h5 className="mb-0">Faculty Management</h5>
              <button className="btn btn-primary" onClick={() => setShowAddFacultyModal(true)}>
                Add New Faculty
              </button>
            </div>
            <div className="card-body">
              {faculties.length === 0 ? (
                <div className="text-center py-4 text-muted">
                  <p>No faculties found</p>
                  <button className="btn btn-primary mt-2" onClick={() => setShowAddFacultyModal(true)}>
                    Add First Faculty
                  </button>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover">
                    <thead className="table-light">
                      <tr>
                        <th>Faculty Name</th>
                        <th>Description</th>
                        <th>Number of Courses</th>
                      </tr>
                    </thead>
                    <tbody>
                      {faculties.map(faculty => {
                        const facultyCourses = courses.filter(course => course.faculty === faculty.name);
                        return (
                          <tr key={faculty.id}>
                            <td className="fw-bold">{faculty.name}</td>
                            <td>{faculty.description || 'No description'}</td>
                            <td>
                              <span className="fw-bold">{facultyCourses.length}</span> courses
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ADDED: Waiting List Section */}
        {activeSection === 'waiting-list' && (
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white border-0">
              <h5 className="mb-0">Waiting List Management</h5>
              <small className="text-muted">Students on waiting list for various courses</small>
            </div>
            <div className="card-body">
              {waitingList.length === 0 ? (
                <div className="text-center py-4 text-muted">
                  <p>No students on waiting list</p>
                  <small>Students will appear here when they are waitlisted for courses</small>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover">
                    <thead className="table-light">
                      <tr>
                        <th>#</th>
                        <th>Student Name</th>
                        <th>Course</th>
                        <th>Waitlisted Since</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {waitingList.map((item, index) => (
                        <tr key={item.applicationId}>
                          <td>
                            <span className="badge bg-info">#{index + 1}</span>
                          </td>
                          <td className="fw-bold">{item.studentName}</td>
                          <td>{item.courseName}</td>
                          <td>{new Date(item.addedAt?.toDate?.() || item.addedAt).toLocaleDateString()}</td>
                          <td>
                            <button 
                              className="btn btn-sm btn-success"
                              onClick={() => handlePromoteFromWaitlist(item)}
                            >
                              Promote & Admit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="bg-dark text-white py-4 mt-5">
        <div className="container">
          <div className="row">
            <div className="col-md-6">
              <h5>Career Guidance Platform</h5>
              <p className="mb-0">Institute Management System</p>
              <small className="text-muted">
                Empowering educational institutions to connect with students
              </small>
            </div>
            <div className="col-md-6 text-md-end">
              <p className="mb-1">
                <strong>{instituteProfile?.name || 'Institute Dashboard'}</strong>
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

      {/* Add Faculty Modal */}
      {showAddFacultyModal && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Add New Faculty</h5>
                <button type="button" className="btn-close" onClick={() => setShowAddFacultyModal(false)}></button>
              </div>
              <form onSubmit={handleAddFaculty}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Faculty Name</label>
                    <input
                      type="text"
                      className="form-control"
                      value={newFaculty.name}
                      onChange={(e) => setNewFaculty({...newFaculty, name: e.target.value})}
                      placeholder="Faculty of Information Technology"
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-control"
                      rows="3"
                      placeholder="Brief description..."
                      value={newFaculty.description}
                      onChange={(e) => setNewFaculty({...newFaculty, description: e.target.value})}
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowAddFacultyModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading ? 'Adding...' : 'Add Faculty'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Add Course Modal */}
      {showAddCourseModal && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Add New Course</h5>
                <button type="button" className="btn-close" onClick={() => setShowAddCourseModal(false)}></button>
              </div>
              <form onSubmit={handleAddCourse}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Course Name</label>
                    <input
                      type="text"
                      className="form-control"
                      value={newCourse.name}
                      onChange={(e) => setNewCourse({...newCourse, name: e.target.value})}
                      placeholder="Bachelor of Science in Information Technology"
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Faculty</label>
                    <select
                      className="form-control"
                      value={newCourse.faculty}
                      onChange={(e) => setNewCourse({...newCourse, faculty: e.target.value})}
                      required
                    >
                      <option value="">Select Faculty</option>
                      {faculties.map(faculty => (
                        <option key={faculty.id} value={faculty.name}>
                          {faculty.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Duration</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="4 Years"
                      value={newCourse.duration}
                      onChange={(e) => setNewCourse({...newCourse, duration: e.target.value})}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Entry Requirements</label>
                    <textarea
                      className="form-control"
                      rows="3"
                      placeholder="Minimum requirements..."
                      value={newCourse.requirements}
                      onChange={(e) => setNewCourse({...newCourse, requirements: e.target.value})}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Course Description</label>
                    <textarea
                      className="form-control"
                      rows="4"
                      placeholder="Course details..."
                      value={newCourse.description}
                      onChange={(e) => setNewCourse({...newCourse, description: e.target.value})}
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowAddCourseModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading ? 'Adding...' : 'Add Course'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Admissions Modal */}
      {showAdmissionsModal && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Publish Admissions</h5>
                <button type="button" className="btn-close" onClick={() => setShowAdmissionsModal(false)}></button>
              </div>
              <form onSubmit={handlePublishAdmissions}>
                <div className="modal-body">
                  <div className="mb-3">
                    <div className="form-check form-switch">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        checked={admissionsSettings.isOpen}
                        onChange={(e) => setAdmissionsSettings({...admissionsSettings, isOpen: e.target.checked})}
                      />
                      <label className="form-check-label">
                        Open Admissions for Applications
                      </label>
                    </div>
                  </div>

                  {admissionsSettings.isOpen && (
                    <>
                      <div className="mb-3">
                        <label className="form-label">Opening Date</label>
                        <input
                          type="date"
                          className="form-control"
                          value={admissionsSettings.openingDate}
                          onChange={(e) => setAdmissionsSettings({...admissionsSettings, openingDate: e.target.value})}
                          required
                        />
                      </div>

                      <div className="mb-3">
                        <label className="form-label">Closing Date</label>
                        <input
                          type="date"
                          className="form-control"
                          value={admissionsSettings.closingDate}
                          onChange={(e) => setAdmissionsSettings({...admissionsSettings, closingDate: e.target.value})}
                          required
                        />
                      </div>

                      <div className="mb-3">
                        <label className="form-label">Additional Requirements</label>
                        <textarea
                          className="form-control"
                          rows="3"
                          placeholder="Any additional admission requirements..."
                          value={admissionsSettings.requirements}
                          onChange={(e) => setAdmissionsSettings({...admissionsSettings, requirements: e.target.value})}
                        />
                      </div>
                    </>
                  )}
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowAdmissionsModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading ? 'Publishing...' : 'Publish Admissions'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Profile Modal */}
      {showProfileModal && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Update Institution Profile</h5>
                <button type="button" className="btn-close" onClick={() => setShowProfileModal(false)}></button>
              </div>
              <form onSubmit={handleUpdateProfile}>
                <div className="modal-body">
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Institution Name</label>
                      <input
                        type="text"
                        className="form-control"
                        value={profileForm.name}
                        onChange={(e) => setProfileForm({...profileForm, name: e.target.value})}
                        required
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Phone Number</label>
                      <input
                        type="tel"
                        className="form-control"
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm({...profileForm, phone: e.target.value})}
                        required
                      />
                    </div>
                    <div className="col-12 mb-3">
                      <label className="form-label">Address</label>
                      <input
                        type="text"
                        className="form-control"
                        value={profileForm.address}
                        onChange={(e) => setProfileForm({...profileForm, address: e.target.value})}
                        required
                      />
                    </div>
                    <div className="col-12 mb-3">
                      <label className="form-label">Description</label>
                      <textarea
                        className="form-control"
                        rows="4"
                        value={profileForm.description}
                        onChange={(e) => setProfileForm({...profileForm, description: e.target.value})}
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Website</label>
                      <input
                        type="url"
                        className="form-control"
                        value={profileForm.website}
                        onChange={(e) => setProfileForm({...profileForm, website: e.target.value})}
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Logo URL</label>
                      <input
                        type="url"
                        className="form-control"
                        value={profileForm.logo}
                        onChange={(e) => setProfileForm({...profileForm, logo: e.target.value})}
                      />
                    </div>
                    <div className="col-12 mb-3">
                      <label className="form-label">Prospectus URL</label>
                      <input
                        type="url"
                        className="form-control"
                        value={profileForm.prospectus}
                        onChange={(e) => setProfileForm({...profileForm, prospectus: e.target.value})}
                      />
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowProfileModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading ? 'Updating...' : 'Update Profile'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InstituteDashboard;