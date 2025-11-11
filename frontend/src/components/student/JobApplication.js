import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, query, where, getDocs, doc, getDoc, addDoc, updateDoc } from 'firebase/firestore';
import { useParams, useNavigate } from 'react-router-dom';

const JobApplication = () => {
  const [job, setJob] = useState(null);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [hasApplied, setHasApplied] = useState(false);
  const [existingApplication, setExistingApplication] = useState(null);

  const { jobId } = useParams();
  const navigate = useNavigate();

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
    loadJobAndStudentData();
    checkExistingApplication();
  }, [jobId]);

  const loadJobAndStudentData = async () => {
    setLoading(true);
    try {
      const studentId = getCurrentUserId();
      if (!studentId) {
        throw new Error('Please log in as a student.');
      }

      if (!jobId) {
        throw new Error('No job specified.');
      }

      // Load job details
      const jobDoc = await getDoc(doc(db, 'jobs', jobId));
      if (!jobDoc.exists()) {
        throw new Error('Job not found.');
      }
      setJob({ id: jobDoc.id, ...jobDoc.data() });

      // Load student details
      const studentDoc = await getDoc(doc(db, 'students', studentId));
      if (studentDoc.exists()) {
        setStudent({ id: studentDoc.id, ...studentDoc.data() });
      }

    } catch (error) {
      console.error('Error loading job data:', error);
      setError('Failed to load job details: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const checkExistingApplication = async () => {
    try {
      const studentId = getCurrentUserId();
      if (!studentId || !jobId) return;

      const applicationsQuery = query(
        collection(db, 'jobApplications'),
        where('studentId', '==', studentId),
        where('jobId', '==', jobId)
      );

      const applicationsSnapshot = await getDocs(applicationsQuery);
      if (!applicationsSnapshot.empty) {
        const applicationDoc = applicationsSnapshot.docs[0];
        setExistingApplication({ id: applicationDoc.id, ...applicationDoc.data() });
        setHasApplied(true);
      }
    } catch (error) {
      console.error('Error checking existing application:', error);
    }
  };

  const handleApply = async () => {
    setApplying(true);
    try {
      const studentId = getCurrentUserId();
      if (!studentId) {
        throw new Error('Please log in as a student.');
      }

      if (!job) {
        throw new Error('Job information not loaded.');
      }

      // Check if student has completed studies
      if (!student?.hasCompletedStudies) {
        throw new Error('You must complete your studies before applying for jobs. Please upload your academic transcripts.');
      }

      // Check if student has uploaded transcripts
      const transcriptsQuery = query(
        collection(db, 'transcripts'),
        where('studentId', '==', studentId)
      );
      const transcriptsSnapshot = await getDocs(transcriptsQuery);
      if (transcriptsSnapshot.empty) {
        throw new Error('Please upload your academic transcripts before applying for jobs.');
      }

      // Check qualification requirements
      const isQualified = await checkQualifications(studentId, job);
      if (!isQualified) {
        throw new Error('You do not meet the minimum qualifications for this job.');
      }

      // Create job application
      const applicationData = {
        studentId: studentId,
        companyId: job.companyId,
        jobId: jobId,
        jobTitle: job.title,
        studentName: student?.fullName || student?.name || 'Student',
        studentEmail: student?.email || '',
        studentPhone: student?.phone || '',
        coverLetter: coverLetter.trim(),
        appliedAt: new Date(),
        status: 'pending',
        qualificationScore: await calculateQualificationScore(studentId, job),
        isQualified: true
      };

      const applicationRef = await addDoc(collection(db, 'jobApplications'), applicationData);

      // Update student's job applications count
      await updateDoc(doc(db, 'students', studentId), {
        jobApplications: collection(db, 'jobApplications').add({
          applicationId: applicationRef.id,
          jobId: jobId,
          jobTitle: job.title,
          companyId: job.companyId,
          appliedAt: new Date(),
          status: 'pending'
        }),
        updatedAt: new Date()
      });

      // Update job application count
      await updateDoc(doc(db, 'jobs', jobId), {
        applicationCount: (job.applicationCount || 0) + 1,
        updatedAt: new Date()
      });

      // Create notification for company
      const companyNotificationRef = collection(db, 'notifications');
      await addDoc(companyNotificationRef, {
        type: 'new_job_application',
        title: 'New Job Application',
        message: `${student?.fullName || 'A student'} applied for ${job.title}`,
        companyId: job.companyId,
        studentId: studentId,
        jobId: jobId,
        applicationId: applicationRef.id,
        read: false,
        createdAt: new Date()
      });

      setSuccessMessage('Successfully applied for the job! The company will review your application.');
      setHasApplied(true);
      setCoverLetter('');

    } catch (error) {
      console.error('Error applying for job:', error);
      setError('Failed to apply for job: ' + error.message);
    } finally {
      setApplying(false);
    }
  };

  const checkQualifications = async (studentId, job) => {
    try {
      // Check minimum GPA requirement
      if (job.minGPA) {
        const transcriptsQuery = query(
          collection(db, 'transcripts'),
          where('studentId', '==', studentId),
          orderBy('completionDate', 'desc')
        );
        const transcriptsSnapshot = await getDocs(transcriptsQuery);
        if (!transcriptsSnapshot.empty) {
          const latestTranscript = transcriptsSnapshot.docs[0].data();
          if (latestTranscript.gpa < job.minGPA) {
            return false;
          }
        }
      }

      // Check required skills
      if (job.requiredSkills && job.requiredSkills.length > 0) {
        const studentDoc = await getDoc(doc(db, 'students', studentId));
        if (studentDoc.exists()) {
          const studentData = studentDoc.data();
          const studentSkills = studentData.skills || [];
          const hasRequiredSkills = job.requiredSkills.every(skill =>
            studentSkills.some(studentSkill =>
              studentSkill.toLowerCase().includes(skill.toLowerCase())
            )
          );
          if (!hasRequiredSkills) {
            return false;
          }
        }
      }

      // Check experience requirement
      if (job.minExperience) {
        const studentDoc = await getDoc(doc(db, 'students', studentId));
        if (studentDoc.exists()) {
          const studentData = studentDoc.data();
          const workExperience = studentData.workExperience || [];
          const totalExperience = workExperience.reduce((total, exp) => total + (exp.durationYears || 0), 0);
          if (totalExperience < job.minExperience) {
            return false;
          }
        }
      }

      return true;
    } catch (error) {
      console.error('Error checking qualifications:', error);
      return false;
    }
  };

  const calculateQualificationScore = async (studentId, job) => {
    let score = 0;
    const maxScore = 100;

    try {
      // Get student data
      const studentDoc = await getDoc(doc(db, 'students', studentId));
      if (!studentDoc.exists()) return 0;

      const studentData = studentDoc.data();

      // Academic performance (40%)
      const transcriptsQuery = query(
        collection(db, 'transcripts'),
        where('studentId', '==', studentId),
        orderBy('completionDate', 'desc')
      );
      const transcriptsSnapshot = await getDocs(transcriptsQuery);
      if (!transcriptsSnapshot.empty) {
        const latestTranscript = transcriptsSnapshot.docs[0].data();
        const gpa = latestTranscript.gpa || 0;
        score += (gpa / 4.0) * 40;
      }

      // Extra certificates (20%)
      const certificatesQuery = query(
        collection(db, 'certificates'),
        where('studentId', '==', studentId)
      );
      const certificatesSnapshot = await getDocs(certificatesQuery);
      const certificateCount = certificatesSnapshot.size;
      score += Math.min(certificateCount * 5, 20);

      // Work experience (20%)
      const workExperience = studentData.workExperience || [];
      const experienceYears = workExperience.reduce((total, exp) => {
        return total + (exp.durationYears || 0);
      }, 0);
      score += Math.min(experienceYears * 10, 20);

      // Skills match (20%)
      const jobSkills = job.requiredSkills || [];
      const studentSkills = studentData.skills || [];
      const matchingSkills = studentSkills.filter(skill => 
        jobSkills.some(jobSkill => 
          jobSkill.toLowerCase().includes(skill.toLowerCase()) || 
          skill.toLowerCase().includes(jobSkill.toLowerCase())
        )
      );
      const skillMatchRatio = jobSkills.length > 0 ? matchingSkills.length / jobSkills.length : 0;
      score += skillMatchRatio * 20;

      return Math.round(score);
    } catch (error) {
      console.error('Error calculating qualification score:', error);
      return 0;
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
          <p className="mt-2">Loading job details...</p>
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body text-center py-5">
          <h5>Job Not Found</h5>
          <p className="text-muted">The job you are looking for does not exist.</p>
          <button 
            className="btn btn-primary"
            onClick={() => navigate('/student/jobs')}
          >
            Back to Job Board
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white border-0">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h5 className="mb-0">Apply for Job</h5>
                  <small className="text-muted">Submit your application for {job.title}</small>
                </div>
                <button 
                  className="btn btn-outline-secondary"
                  onClick={() => navigate('/student/jobs')}
                >
                  Back to Jobs
                </button>
              </div>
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

              {/* Job Details */}
              <div className="card bg-light mb-4">
                <div className="card-body">
                  <h6 className="card-title">{job.title}</h6>
                  <p className="card-text">{job.description}</p>
                  
                  <div className="row mt-3">
                    <div className="col-md-6">
                      <small className="text-muted">
                        <strong>Company:</strong> {job.companyName}<br />
                        <strong>Location:</strong> {job.location}<br />
                        <strong>Type:</strong> {job.jobType}
                      </small>
                    </div>
                    <div className="col-md-6">
                      <small className="text-muted">
                        <strong>Salary:</strong> {job.salary || 'Not specified'}<br />
                        <strong>Posted:</strong> {formatDate(job.postedAt)}<br />
                        <strong>Applications:</strong> {job.applicationCount || 0}
                      </small>
                    </div>
                  </div>

                  {job.requiredSkills && job.requiredSkills.length > 0 && (
                    <div className="mt-3">
                      <strong>Required Skills:</strong>
                      <div className="d-flex flex-wrap gap-1 mt-1">
                        {job.requiredSkills.map((skill, index) => (
                          <span key={index} className="badge bg-primary">{skill}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {job.requirements && (
                    <div className="mt-3">
                      <strong>Requirements:</strong>
                      <p className="mb-0">{job.requirements}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Application Status */}
              {hasApplied && existingApplication && (
                <div className="alert alert-info">
                  <h6>Application Submitted</h6>
                  <p className="mb-1">
                    You applied for this job on {formatDate(existingApplication.appliedAt)}.
                  </p>
                  <p className="mb-0">
                    <strong>Status:</strong> 
                    <span className={`badge ms-2 ${
                      existingApplication.status === 'pending' ? 'bg-warning' :
                      existingApplication.status === 'interview' ? 'bg-primary' :
                      existingApplication.status === 'hired' ? 'bg-success' : 'bg-danger'
                    }`}>
                      {existingApplication.status}
                    </span>
                  </p>
                </div>
              )}

              {/* Application Form */}
              {!hasApplied && (
                <div>
                  <div className="mb-4">
                    <h6>Application Details</h6>
                    <p className="text-muted">
                      Your profile information, academic transcripts, and certificates will be automatically 
                      shared with the employer. You can add a cover letter below to strengthen your application.
                    </p>
                  </div>

                  <div className="mb-3">
                    <label htmlFor="coverLetter" className="form-label">
                      Cover Letter (Optional)
                    </label>
                    <textarea
                      id="coverLetter"
                      className="form-control"
                      rows="6"
                      value={coverLetter}
                      onChange={(e) => setCoverLetter(e.target.value)}
                      placeholder="Explain why you are a good fit for this position..."
                      maxLength={2000}
                    />
                    <div className="form-text">
                      {coverLetter.length}/2000 characters
                    </div>
                  </div>

                  <div className="alert alert-warning">
                    <small>
                      <strong>Before applying, ensure you have:</strong><br />
                      - Completed your studies and uploaded academic transcripts<br />
                      - Updated your profile with relevant skills and experience<br />
                      - Meet the job's minimum qualifications
                    </small>
                  </div>

                  <div className="d-grid gap-2">
                    <button
                      className="btn btn-primary btn-lg"
                      onClick={handleApply}
                      disabled={applying}
                    >
                      {applying ? 'Submitting Application...' : 'Submit Application'}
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
};

export default JobApplication;