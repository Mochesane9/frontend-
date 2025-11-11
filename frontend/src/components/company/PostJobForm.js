import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, addDoc, doc, getDoc, updateDoc } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';

const PostJobForm = () => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    requirements: '',
    location: '',
    jobType: 'full-time',
    salary: '',
    minGPA: '',
    minExperience: '',
    requiredSkills: [],
    preferredField: '',
    deadline: ''
  });
  const [currentSkill, setCurrentSkill] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [company, setCompany] = useState(null);

  const navigate = useNavigate();

  // Get current company ID
  const getCurrentCompanyId = () => {
    try {
      const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
      return currentUser?.uid || null;
    } catch (error) {
      console.error('Error getting company ID:', error);
      return null;
    }
  };

  useEffect(() => {
    loadCompanyData();
  }, []);

  const loadCompanyData = async () => {
    try {
      const companyId = getCurrentCompanyId();
      if (!companyId) return;

      const companyDoc = await getDoc(doc(db, 'companies', companyId));
      if (companyDoc.exists()) {
        setCompany({ id: companyDoc.id, ...companyDoc.data() });
      }
    } catch (error) {
      console.error('Error loading company data:', error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAddSkill = () => {
    if (currentSkill.trim() && !formData.requiredSkills.includes(currentSkill.trim())) {
      setFormData(prev => ({
        ...prev,
        requiredSkills: [...prev.requiredSkills, currentSkill.trim()]
      }));
      setCurrentSkill('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setFormData(prev => ({
      ...prev,
      requiredSkills: prev.requiredSkills.filter(skill => skill !== skillToRemove)
    }));
  };

  const handleSkillKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddSkill();
    }
  };

  const validateForm = () => {
    if (!formData.title.trim()) {
      throw new Error('Job title is required');
    }
    if (!formData.description.trim()) {
      throw new Error('Job description is required');
    }
    if (!formData.requirements.trim()) {
      throw new Error('Job requirements are required');
    }
    if (!formData.location.trim()) {
      throw new Error('Job location is required');
    }
    if (!formData.deadline) {
      throw new Error('Application deadline is required');
    }

    const deadlineDate = new Date(formData.deadline);
    if (deadlineDate <= new Date()) {
      throw new Error('Deadline must be in the future');
    }

    if (formData.minGPA && (formData.minGPA < 0 || formData.minGPA > 4.0)) {
      throw new Error('GPA must be between 0 and 4.0');
    }

    if (formData.minExperience && formData.minExperience < 0) {
      throw new Error('Experience cannot be negative');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMessage('');

    try {
      const companyId = getCurrentCompanyId();
      if (!companyId) {
        throw new Error('Please log in as a company.');
      }

      if (!company) {
        throw new Error('Company information not loaded.');
      }

      validateForm();

      const jobData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        requirements: formData.requirements.trim(),
        location: formData.location.trim(),
        jobType: formData.jobType,
        salary: formData.salary.trim(),
        minGPA: formData.minGPA ? parseFloat(formData.minGPA) : null,
        minExperience: formData.minExperience ? parseInt(formData.minExperience) : null,
        requiredSkills: formData.requiredSkills,
        preferredField: formData.preferredField.trim(),
        deadline: new Date(formData.deadline),
        companyId: companyId,
        companyName: company.name,
        status: 'active',
        postedAt: new Date(),
        applicationCount: 0,
        viewCount: 0
      };

      // Add job to database
      const jobRef = await addDoc(collection(db, 'jobs'), jobData);

      // Update company's posted jobs count
      await updateDoc(doc(db, 'companies', companyId), {
        postedJobs: (company.postedJobs || 0) + 1,
        updatedAt: new Date()
      });

      // Create notification for qualified students
      await notifyQualifiedStudents(jobData, jobRef.id);

      setSuccessMessage('Job posted successfully! Qualified students will be notified.');
      
      // Reset form
      setFormData({
        title: '',
        description: '',
        requirements: '',
        location: '',
        jobType: 'full-time',
        salary: '',
        minGPA: '',
        minExperience: '',
        requiredSkills: [],
        preferredField: '',
        deadline: ''
      });

      // Redirect to jobs list after 2 seconds
      setTimeout(() => {
        navigate('/company/jobs');
      }, 2000);

    } catch (error) {
      console.error('Error posting job:', error);
      setError('Failed to post job: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const notifyQualifiedStudents = async (jobData, jobId) => {
    try {
      // Get all students who have completed studies
      const studentsQuery = query(
        collection(db, 'students'),
        where('hasCompletedStudies', '==', true)
      );
      
      // Note: In a real application, you would need to implement more complex querying
      // or use Cloud Functions to handle this efficiently
      const studentsSnapshot = await getDocs(studentsQuery);
      const qualifiedStudents = [];

      for (const studentDoc of studentsSnapshot.docs) {
        const student = { id: studentDoc.id, ...studentDoc.data() };
        
        // Check if student meets basic qualifications
        const isQualified = await checkStudentQualifications(student, jobData);
        
        if (isQualified) {
          qualifiedStudents.push(student);
          
          // Create notification for qualified student
          await addDoc(collection(db, 'notifications'), {
            type: 'job_opportunity',
            title: 'New Job Opportunity',
            message: `New job "${jobData.title}" at ${jobData.companyName} matches your profile`,
            studentId: student.id,
            jobId: jobId,
            companyId: jobData.companyId,
            read: false,
            createdAt: new Date(),
            isQualified: true
          });
        }
      }

      console.log(`Notified ${qualifiedStudents.length} qualified students about the new job`);

    } catch (error) {
      console.error('Error notifying qualified students:', error);
      // Don't throw error here - job posting should still succeed
    }
  };

  const checkStudentQualifications = async (student, jobData) => {
    try {
      // Check GPA requirement
      if (jobData.minGPA) {
        const transcriptsQuery = query(
          collection(db, 'transcripts'),
          where('studentId', '==', student.id),
          orderBy('completionDate', 'desc')
        );
        const transcriptsSnapshot = await getDocs(transcriptsQuery);
        if (transcriptsSnapshot.empty) return false;
        
        const latestTranscript = transcriptsSnapshot.docs[0].data();
        if (latestTranscript.gpa < jobData.minGPA) {
          return false;
        }
      }

      // Check skills requirement
      if (jobData.requiredSkills && jobData.requiredSkills.length > 0) {
        const studentSkills = student.skills || [];
        const hasRequiredSkills = jobData.requiredSkills.every(skill =>
          studentSkills.some(studentSkill =>
            studentSkill.toLowerCase().includes(skill.toLowerCase())
          )
        );
        if (!hasRequiredSkills) {
          return false;
        }
      }

      // Check experience requirement
      if (jobData.minExperience) {
        const workExperience = student.workExperience || [];
        const totalExperience = workExperience.reduce((total, exp) => total + (exp.durationYears || 0), 0);
        if (totalExperience < jobData.minExperience) {
          return false;
        }
      }

      // Check field of study preference
      if (jobData.preferredField && student.fieldOfStudy) {
        if (!student.fieldOfStudy.toLowerCase().includes(jobData.preferredField.toLowerCase()) &&
            !jobData.preferredField.toLowerCase().includes(student.fieldOfStudy.toLowerCase())) {
          return false;
        }
      }

      return true;
    } catch (error) {
      console.error('Error checking student qualifications:', error);
      return false;
    }
  };

  const clearMessages = () => {
    setError('');
    setSuccessMessage('');
  };

  const getTomorrowDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  return (
    <div className="container">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="card border-0 shadow-sm">
            <div className="card-header bg-white border-0">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h5 className="mb-0">Post New Job</h5>
                  <small className="text-muted">Create a new job posting for qualified students</small>
                </div>
                <button 
                  className="btn btn-outline-secondary"
                  onClick={() => navigate('/company/jobs')}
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

              <form onSubmit={handleSubmit}>
                {/* Basic Information */}
                <div className="row mb-4">
                  <div className="col-md-12">
                    <h6 className="border-bottom pb-2">Basic Information</h6>
                  </div>
                  
                  <div className="col-md-12 mb-3">
                    <label htmlFor="title" className="form-label">
                      Job Title <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      id="title"
                      name="title"
                      value={formData.title}
                      onChange={handleInputChange}
                      required
                      placeholder="e.g., Software Engineer, Marketing Intern"
                    />
                  </div>

                  <div className="col-md-12 mb-3">
                    <label htmlFor="description" className="form-label">
                      Job Description <span className="text-danger">*</span>
                    </label>
                    <textarea
                      className="form-control"
                      id="description"
                      name="description"
                      rows="4"
                      value={formData.description}
                      onChange={handleInputChange}
                      required
                      placeholder="Describe the role, responsibilities, and what you're looking for in a candidate..."
                    />
                  </div>

                  <div className="col-md-12 mb-3">
                    <label htmlFor="requirements" className="form-label">
                      Requirements <span className="text-danger">*</span>
                    </label>
                    <textarea
                      className="form-control"
                      id="requirements"
                      name="requirements"
                      rows="3"
                      value={formData.requirements}
                      onChange={handleInputChange}
                      required
                      placeholder="List the specific requirements and qualifications needed..."
                    />
                  </div>
                </div>

                {/* Job Details */}
                <div className="row mb-4">
                  <div className="col-md-12">
                    <h6 className="border-bottom pb-2">Job Details</h6>
                  </div>

                  <div className="col-md-6 mb-3">
                    <label htmlFor="location" className="form-label">
                      Location <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      id="location"
                      name="location"
                      value={formData.location}
                      onChange={handleInputChange}
                      required
                      placeholder="e.g., Maseru, Lesotho or Remote"
                    />
                  </div>

                  <div className="col-md-6 mb-3">
                    <label htmlFor="jobType" className="form-label">
                      Job Type <span className="text-danger">*</span>
                    </label>
                    <select
                      className="form-select"
                      id="jobType"
                      name="jobType"
                      value={formData.jobType}
                      onChange={handleInputChange}
                      required
                    >
                      <option value="full-time">Full-time</option>
                      <option value="part-time">Part-time</option>
                      <option value="internship">Internship</option>
                      <option value="contract">Contract</option>
                      <option value="remote">Remote</option>
                    </select>
                  </div>

                  <div className="col-md-6 mb-3">
                    <label htmlFor="salary" className="form-label">
                      Salary (Optional)
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      id="salary"
                      name="salary"
                      value={formData.salary}
                      onChange={handleInputChange}
                      placeholder="e.g., M5,000 - M8,000 per month"
                    />
                  </div>

                  <div className="col-md-6 mb-3">
                    <label htmlFor="deadline" className="form-label">
                      Application Deadline <span className="text-danger">*</span>
                    </label>
                    <input
                      type="date"
                      className="form-control"
                      id="deadline"
                      name="deadline"
                      value={formData.deadline}
                      onChange={handleInputChange}
                      required
                      min={getTomorrowDate()}
                    />
                  </div>
                </div>

                {/* Qualifications */}
                <div className="row mb-4">
                  <div className="col-md-12">
                    <h6 className="border-bottom pb-2">Qualifications & Requirements</h6>
                  </div>

                  <div className="col-md-6 mb-3">
                    <label htmlFor="minGPA" className="form-label">
                      Minimum GPA (Optional)
                    </label>
                    <input
                      type="number"
                      className="form-control"
                      id="minGPA"
                      name="minGPA"
                      value={formData.minGPA}
                      onChange={handleInputChange}
                      min="0"
                      max="4.0"
                      step="0.1"
                      placeholder="e.g., 3.0"
                    />
                    <div className="form-text">Leave empty if no GPA requirement</div>
                  </div>

                  <div className="col-md-6 mb-3">
                    <label htmlFor="minExperience" className="form-label">
                      Minimum Experience (Years, Optional)
                    </label>
                    <input
                      type="number"
                      className="form-control"
                      id="minExperience"
                      name="minExperience"
                      value={formData.minExperience}
                      onChange={handleInputChange}
                      min="0"
                      placeholder="e.g., 2"
                    />
                    <div className="form-text">Leave empty if no experience requirement</div>
                  </div>

                  <div className="col-md-12 mb-3">
                    <label htmlFor="preferredField" className="form-label">
                      Preferred Field of Study (Optional)
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      id="preferredField"
                      name="preferredField"
                      value={formData.preferredField}
                      onChange={handleInputChange}
                      placeholder="e.g., Computer Science, Business Administration"
                    />
                  </div>

                  <div className="col-md-12 mb-3">
                    <label className="form-label">
                      Required Skills
                    </label>
                    <div className="input-group mb-2">
                      <input
                        type="text"
                        className="form-control"
                        value={currentSkill}
                        onChange={(e) => setCurrentSkill(e.target.value)}
                        onKeyPress={handleSkillKeyPress}
                        placeholder="Add a required skill"
                      />
                      <button
                        type="button"
                        className="btn btn-outline-primary"
                        onClick={handleAddSkill}
                      >
                        Add Skill
                      </button>
                    </div>
                    
                    {formData.requiredSkills.length > 0 && (
                      <div className="d-flex flex-wrap gap-2 mt-2">
                        {formData.requiredSkills.map((skill, index) => (
                          <span key={index} className="badge bg-primary d-flex align-items-center">
                            {skill}
                            <button
                              type="button"
                              className="btn-close btn-close-white ms-2"
                              style={{ fontSize: '0.7rem' }}
                              onClick={() => handleRemoveSkill(skill)}
                            />
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="form-text">
                      Add skills that are required for this position. Students will be matched based on these skills.
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <div className="d-grid">
                  <button
                    type="submit"
                    className="btn btn-primary btn-lg"
                    disabled={loading}
                  >
                    {loading ? 'Posting Job...' : 'Post Job'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PostJobForm;