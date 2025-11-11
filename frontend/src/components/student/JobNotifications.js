import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, query, where, getDocs, doc, getDoc, updateDoc, orderBy, addDoc } from 'firebase/firestore';
import { Link } from 'react-router-dom';

const JobNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [matchingJobs, setMatchingJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [studentProfile, setStudentProfile] = useState(null);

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
    loadNotificationsAndJobs();
  }, []);

  const loadNotificationsAndJobs = async () => {
    setLoading(true);
    try {
      const studentId = getCurrentUserId();
      if (!studentId) {
        throw new Error('Please log in as a student.');
      }

      // Load student profile
      const studentDoc = await getDoc(doc(db, 'students', studentId));
      if (studentDoc.exists()) {
        const studentData = { id: studentDoc.id, ...studentDoc.data() };
        setStudentProfile(studentData);

        // Load notifications (completely simplified to avoid index requirements)
        await loadNotifications(studentId);
        
        // Find matching jobs based on profile
        await findMatchingJobs(studentData);
      }

    } catch (error) {
      console.error('Error loading notifications:', error);
      setError('Failed to load notifications: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const loadNotifications = async (studentId) => {
    try {
      // COMPLETELY SIMPLIFIED: Load all notifications and filter client-side
      const notificationsRef = collection(db, 'notifications');
      const notificationsSnapshot = await getDocs(notificationsRef);
      const allNotifications = notificationsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      // Filter for this student's job notifications client-side
      const studentNotifications = allNotifications.filter(notification => 
        notification.studentId === studentId && 
        (notification.type === 'job_opportunity' || 
         notification.type === 'job_application_update' || 
         notification.type === 'new_job_match')
      );

      // Sort by date client-side (newest first)
      studentNotifications.sort((a, b) => {
        const dateA = a.createdAt?.toDate?.() || new Date(a.createdAt);
        const dateB = b.createdAt?.toDate?.() || new Date(b.createdAt);
        return dateB - dateA;
      });

      setNotifications(studentNotifications);

      // Mark unread notifications as read
      const unreadNotifications = studentNotifications.filter(notification => !notification.read);
      if (unreadNotifications.length > 0) {
        await markNotificationsAsRead(unreadNotifications);
      }

    } catch (error) {
      console.error('Error loading notifications:', error);
      // Set empty array as fallback
      setNotifications([]);
    }
  };

  const markNotificationsAsRead = async (unreadNotifications) => {
    try {
      const updatePromises = unreadNotifications.map(notification =>
        updateDoc(doc(db, 'notifications', notification.id), {
          read: true,
          readAt: new Date()
        })
      );

      await Promise.all(updatePromises);
    } catch (error) {
      console.error('Error marking notifications as read:', error);
    }
  };

  const findMatchingJobs = async (studentData) => {
    try {
      // Get all jobs and filter client-side
      const jobsRef = collection(db, 'jobs');
      const jobsSnapshot = await getDocs(jobsRef);
      const allJobs = jobsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // Filter active jobs with valid deadlines client-side
      const currentDate = new Date();
      const activeJobs = allJobs.filter(job => {
        if (job.status !== 'active') return false;
        
        const deadline = job.deadline?.toDate?.() || new Date(job.deadline);
        return deadline >= currentDate;
      });

      // Find matching jobs based on student qualifications
      const matchingJobs = [];
      
      for (const job of activeJobs) {
        const matchScore = await calculateJobMatchScore(studentData, job);
        
        if (matchScore >= 60) { // 60% match threshold
          matchingJobs.push({
            ...job,
            matchScore: matchScore,
            matchReason: getMatchReason(studentData, job, matchScore)
          });
        }
      }

      // Sort by match score (highest first)
      matchingJobs.sort((a, b) => b.matchScore - a.matchScore);
      setMatchingJobs(matchingJobs);

      // Create notifications for new high-matching jobs
      await createJobMatchNotifications(studentData.id, matchingJobs);

    } catch (error) {
      console.error('Error finding matching jobs:', error);
      setMatchingJobs([]); // Set empty array as fallback
    }
  };

  const calculateJobMatchScore = async (studentData, job) => {
    let score = 0;

    try {
      // Academic qualifications match (30%)
      if (job.minGPA) {
        const transcriptsQuery = query(
          collection(db, 'transcripts'),
          where('studentId', '==', studentData.id)
        );
        const transcriptsSnapshot = await getDocs(transcriptsQuery);
        if (!transcriptsSnapshot.empty) {
          // Get latest transcript by sorting client-side
          const transcripts = transcriptsSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));
          
          transcripts.sort((a, b) => {
            const dateA = a.completionDate?.toDate?.() || new Date(a.completionDate);
            const dateB = b.completionDate?.toDate?.() || new Date(b.completionDate);
            return dateB - dateA;
          });
          
          const latestTranscript = transcripts[0];
          const gpa = latestTranscript.gpa || 0;
          if (gpa >= job.minGPA) {
            score += 30;
          } else {
            score += (gpa / job.minGPA) * 30;
          }
        }
      } else {
        score += 30; // No GPA requirement, full points
      }

      // Skills match (40%)
      const jobSkills = job.requiredSkills || [];
      const studentSkills = studentData.skills || [];
      if (jobSkills.length > 0) {
        const matchingSkills = studentSkills.filter(skill =>
          jobSkills.some(jobSkill =>
            jobSkill.toLowerCase().includes(skill.toLowerCase()) ||
            skill.toLowerCase().includes(jobSkill.toLowerCase())
          )
        );
        const skillMatchRatio = matchingSkills.length / jobSkills.length;
        score += skillMatchRatio * 40;
      } else {
        score += 40; // No specific skills required, full points
      }

      // Experience match (20%)
      if (job.minExperience) {
        const workExperience = studentData.workExperience || [];
        const totalExperience = workExperience.reduce((total, exp) => total + (exp.durationYears || 0), 0);
        if (totalExperience >= job.minExperience) {
          score += 20;
        } else {
          score += (totalExperience / job.minExperience) * 20;
        }
      } else {
        score += 20; // No experience requirement, full points
      }

      // Field of study match (10%)
      if (job.preferredField) {
        const studentField = studentData.fieldOfStudy || '';
        if (studentField.toLowerCase().includes(job.preferredField.toLowerCase()) ||
            job.preferredField.toLowerCase().includes(studentField.toLowerCase())) {
          score += 10;
        }
      } else {
        score += 10; // No field preference, full points
      }

      return Math.round(score);
    } catch (error) {
      console.error('Error calculating job match score:', error);
      return 0;
    }
  };

  const getMatchReason = (studentData, job, matchScore) => {
    const reasons = [];

    if (matchScore >= 85) {
      reasons.push('Excellent match with your qualifications');
    } else if (matchScore >= 70) {
      reasons.push('Good match with your profile');
    } else {
      reasons.push('Moderate match based on your skills');
    }

    // Add specific reasons
    const jobSkills = job.requiredSkills || [];
    const studentSkills = studentData.skills || [];
    const matchingSkills = studentSkills.filter(skill =>
      jobSkills.some(jobSkill =>
        jobSkill.toLowerCase().includes(skill.toLowerCase())
      )
    );

    if (matchingSkills.length > 0) {
      reasons.push(`Matches ${matchingSkills.length} required skills`);
    }

    if (job.preferredField && studentData.fieldOfStudy) {
      if (studentData.fieldOfStudy.toLowerCase().includes(job.preferredField.toLowerCase())) {
        reasons.push('Matches your field of study');
      }
    }

    return reasons.join('. ');
  };

  const createJobMatchNotifications = async (studentId, matchingJobs) => {
    try {
      // Only create notifications for high-matching jobs (80%+)
      const highMatchJobs = matchingJobs.filter(job => job.matchScore >= 80);
      
      for (const job of highMatchJobs) {
        // Check if notification already exists by loading all and filtering client-side
        const notificationsRef = collection(db, 'notifications');
        const notificationsSnapshot = await getDocs(notificationsRef);
        const existingNotifications = notificationsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        const existingNotification = existingNotifications.find(notification => 
          notification.studentId === studentId && 
          notification.jobId === job.id && 
          notification.type === 'new_job_match'
        );
        
        if (!existingNotification) {
          // Create new notification
          await addDoc(collection(db, 'notifications'), {
            type: 'new_job_match',
            title: 'New Job Match',
            message: `High match found for "${job.title}" at ${job.companyName} (${job.matchScore}% match)`,
            studentId: studentId,
            jobId: job.id,
            companyId: job.companyId,
            read: false,
            createdAt: new Date(),
            matchScore: job.matchScore
          });
        }
      }
    } catch (error) {
      console.error('Error creating job match notifications:', error);
    }
  };

  const clearNotification = async (notificationId) => {
    try {
      await updateDoc(doc(db, 'notifications', notificationId), {
        read: true,
        readAt: new Date()
      });

      setNotifications(prev => prev.filter(notification => notification.id !== notificationId));
      setSuccessMessage('Notification cleared');
      
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (error) {
      console.error('Error clearing notification:', error);
      setError('Failed to clear notification');
    }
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
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'job_opportunity':
        return 'fas fa-briefcase text-primary';
      case 'job_application_update':
        return 'fas fa-file-alt text-info';
      case 'new_job_match':
        return 'fas fa-bell text-success';
      default:
        return 'fas fa-info-circle text-secondary';
    }
  };

  const getMatchBadge = (score) => {
    if (score >= 85) return 'bg-success';
    if (score >= 70) return 'bg-primary';
    if (score >= 60) return 'bg-warning';
    return 'bg-secondary';
  };

  if (loading) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body text-center py-5">
          <div className="spinner-border text-primary"></div>
          <p className="mt-2">Loading job notifications...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="row">
      <div className="col-lg-8">
        {/* Notifications Card */}
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-header bg-white border-0">
            <h5 className="mb-0">Job Notifications</h5>
            <small className="text-muted">Updates about your job applications and opportunities</small>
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

            {notifications.length === 0 ? (
              <div className="text-center py-4">
                <div className="text-muted mb-3">
                  <i className="fas fa-bell-slash fa-3x"></i>
                </div>
                <h6>No notifications</h6>
                <p className="text-muted">You don't have any job notifications at the moment.</p>
              </div>
            ) : (
              <div className="list-group list-group-flush">
                {notifications.map(notification => (
                  <div key={notification.id} className="list-group-item px-0">
                    <div className="d-flex align-items-start">
                      <div className="flex-shrink-0">
                        <i className={`${getNotificationIcon(notification.type)} fa-lg mt-1`}></i>
                      </div>
                      <div className="flex-grow-1 ms-3">
                        <h6 className="mb-1">{notification.title}</h6>
                        <p className="mb-1">{notification.message}</p>
                        <small className="text-muted">
                          {formatDate(notification.createdAt)}
                          {notification.matchScore && (
                            <span className={`badge ${getMatchBadge(notification.matchScore)} ms-2`}>
                              {notification.matchScore}% match
                            </span>
                          )}
                        </small>
                      </div>
                      <div className="flex-shrink-0">
                        <button
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => clearNotification(notification.id)}
                        >
                          <i className="fas fa-times"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="col-lg-4">
        {/* Matching Jobs Card */}
        <div className="card border-0 shadow-sm">
          <div className="card-header bg-white border-0">
            <h6 className="mb-0">Recommended Jobs</h6>
            <small className="text-muted">Jobs matching your profile</small>
          </div>

          <div className="card-body">
            {matchingJobs.length === 0 ? (
              <div className="text-center py-3">
                <div className="text-muted mb-2">
                  <i className="fas fa-search fa-2x"></i>
                </div>
                <p className="text-muted small">No job recommendations at the moment.</p>
                <p className="text-muted small">Complete your profile and upload transcripts to get better matches.</p>
              </div>
            ) : (
              <div className="list-group list-group-flush">
                {matchingJobs.slice(0, 5).map(job => (
                  <Link
                    key={job.id}
                    to={`/student/jobs/${job.id}`}
                    className="list-group-item list-group-item-action px-0 border-0"
                  >
                    <div className="d-flex justify-content-between align-items-start">
                      <div>
                        <h6 className="mb-1 small">{job.title}</h6>
                        <p className="mb-1 small text-muted">{job.companyName}</p>
                      </div>
                      <span className={`badge ${getMatchBadge(job.matchScore)}`}>
                        {job.matchScore}%
                      </span>
                    </div>
                    <small className="text-muted">{job.matchReason}</small>
                  </Link>
                ))}
              </div>
            )}

            {matchingJobs.length > 5 && (
              <div className="text-center mt-3">
                <Link to="/student/jobs" className="btn btn-outline-primary btn-sm">
                  View All Jobs
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Profile Completion Card */}
        <div className="card border-0 shadow-sm mt-4">
          <div className="card-header bg-white border-0">
            <h6 className="mb-0">Profile Status</h6>
            <small className="text-muted">Improve your job matches</small>
          </div>
          <div className="card-body">
            <div className="mb-3">
              <small className="d-block mb-1">
                <strong>Academic Transcripts:</strong>
                <span className={studentProfile?.transcriptsUploaded ? 'text-success' : 'text-warning'}>
                  {studentProfile?.transcriptsUploaded ? ' Uploaded' : ' Not Uploaded'}
                </span>
              </small>
              <small className="d-block mb-1">
                <strong>Skills:</strong>
                <span className={studentProfile?.skills?.length > 0 ? 'text-success' : 'text-warning'}>
                  {studentProfile?.skills?.length > 0 ? ` ${studentProfile.skills.length} added` : ' Not Added'}
                </span>
              </small>
              <small className="d-block">
                <strong>Work Experience:</strong>
                <span className={studentProfile?.workExperience?.length > 0 ? 'text-success' : 'text-warning'}>
                  {studentProfile?.workExperience?.length > 0 ? ` ${studentProfile.workExperience.length} entries` : ' Not Added'}
                </span>
              </small>
            </div>
            <Link to="/student/profile" className="btn btn-outline-primary btn-sm w-100">
              Update Profile
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobNotifications;