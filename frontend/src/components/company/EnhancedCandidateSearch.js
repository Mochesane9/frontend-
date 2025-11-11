import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';

const EnhancedCandidateSearch = () => {
  const [candidates, setCandidates] = useState([]);
  const [filteredCandidates, setFilteredCandidates] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchFilters, setSearchFilters] = useState({
    education: '',
    skills: '',
    experience: '',
    fieldOfStudy: '',
    minGPA: '',
    jobId: ''
  });

  useEffect(() => {
    loadCandidatesAndJobs();
  }, []);

  useEffect(() => {
    filterCandidates();
  }, [candidates, searchFilters]);

  const loadCandidatesAndJobs = async () => {
    setLoading(true);
    try {
      // Load students who have completed studies
      const studentsSnapshot = await getDocs(collection(db, 'students'));
      const candidatesData = studentsSnapshot.docs
        .map(doc => ({
          id: doc.id,
          ...doc.data()
        }))
        .filter(student => student.hasCompletedStudies === true); // Only graduates

      setCandidates(candidatesData);

      // Load company jobs
      const currentUser = JSON.parse(localStorage.getItem('currentUser'));
      const jobsSnapshot = await getDocs(collection(db, 'jobPostings'));
      const jobsData = jobsSnapshot.docs
        .map(doc => ({
          id: doc.id,
          ...doc.data()
        }))
        .filter(job => job.companyId === currentUser?.uid && job.status === 'approved');

      setJobs(jobsData);

    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateCandidateScore = (candidate, jobRequirements) => {
    let score = 0;
    let maxScore = 0;

    // Academic Performance (30%)
    if (jobRequirements.qualifications?.education) {
      maxScore += 30;
      if (candidate.education?.level === jobRequirements.qualifications.education) {
        score += 30;
      } else if (candidate.education?.level?.includes('Bachelor') && jobRequirements.qualifications.education.includes('Diploma')) {
        score += 25; // Higher qualification bonus
      }
    }

    // Field of Study (20%)
    if (jobRequirements.qualifications?.fieldOfStudy) {
      maxScore += 20;
      if (candidate.education?.field?.toLowerCase().includes(jobRequirements.qualifications.fieldOfStudy.toLowerCase())) {
        score += 20;
      }
    }

    // Work Experience (25%)
    if (jobRequirements.qualifications?.experience) {
      maxScore += 25;
      const requiredExp = parseInt(jobRequirements.qualifications.experience);
      const candidateExp = parseInt(candidate.experience) || 0;
      if (candidateExp >= requiredExp) {
        score += 25;
      } else if (candidateExp > 0) {
        score += (candidateExp / requiredExp) * 25;
      }
    }

    // Skills Match (15%)
    if (jobRequirements.qualifications?.skills) {
      maxScore += 15;
      const requiredSkills = jobRequirements.qualifications.skills;
      const candidateSkills = candidate.skills || [];
      const matchingSkills = candidateSkills.filter(skill =>
        requiredSkills.some(reqSkill => skill.toLowerCase().includes(reqSkill.toLowerCase()))
      );
      if (matchingSkills.length > 0) {
        score += (matchingSkills.length / requiredSkills.length) * 15;
      }
    }

    // Extra Certificates (10%)
    if (candidate.certificates && candidate.certificates.length > 0) {
      maxScore += 10;
      score += Math.min(candidate.certificates.length * 2, 10);
    }

    return maxScore > 0 ? (score / maxScore) * 100 : 0;
  };

  const filterCandidates = () => {
    let filtered = candidates;

    // Basic filters
    if (searchFilters.education) {
      filtered = filtered.filter(candidate => 
        candidate.education?.level?.toLowerCase().includes(searchFilters.education.toLowerCase())
      );
    }

    if (searchFilters.skills) {
      const skillsArray = searchFilters.skills.split(',').map(skill => skill.trim().toLowerCase());
      filtered = filtered.filter(candidate =>
        candidate.skills?.some(skill => 
          skillsArray.some(searchSkill => skill.toLowerCase().includes(searchSkill))
        )
      );
    }

    if (searchFilters.experience) {
      filtered = filtered.filter(candidate => 
        parseInt(candidate.experience) >= parseInt(searchFilters.experience)
      );
    }

    if (searchFilters.fieldOfStudy) {
      filtered = filtered.filter(candidate =>
        candidate.education?.field?.toLowerCase().includes(searchFilters.fieldOfStudy.toLowerCase())
      );
    }

    if (searchFilters.minGPA) {
      filtered = filtered.filter(candidate =>
        parseFloat(candidate.gpa) >= parseFloat(searchFilters.minGPA)
      );
    }

    // Job-specific automatic qualification
    if (searchFilters.jobId) {
      const selectedJob = jobs.find(job => job.id === searchFilters.jobId);
      if (selectedJob) {
        filtered = filtered.map(candidate => ({
          ...candidate,
          matchScore: calculateCandidateScore(candidate, selectedJob),
          qualified: calculateCandidateScore(candidate, selectedJob) >= 70 // 70% threshold
        })).filter(candidate => candidate.qualified)
          .sort((a, b) => b.matchScore - a.matchScore);
      }
    }

    setFilteredCandidates(filtered);
  };

  const resetFilters = () => {
    setSearchFilters({
      education: '',
      skills: '',
      experience: '',
      fieldOfStudy: '',
      minGPA: '',
      jobId: ''
    });
  };

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white border-0">
        <h5 className="mb-0">Advanced Candidate Search</h5>
        <p className="text-muted mb-0">Find automatically qualified candidates based on job requirements</p>
      </div>
      <div className="card-body">
        <div className="row mb-4">
          <div className="col-md-3">
            <label className="form-label">Select Job for Auto-Qualification</label>
            <select
              className="form-control"
              value={searchFilters.jobId}
              onChange={(e) => setSearchFilters({...searchFilters, jobId: e.target.value})}
            >
              <option value="">All Jobs</option>
              {jobs.map(job => (
                <option key={job.id} value={job.id}>{job.title}</option>
              ))}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label">Education Level</label>
            <input
              type="text"
              className="form-control"
              placeholder="Bachelor's, Diploma"
              value={searchFilters.education}
              onChange={(e) => setSearchFilters({...searchFilters, education: e.target.value})}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label">Skills</label>
            <input
              type="text"
              className="form-control"
              placeholder="JavaScript, React"
              value={searchFilters.skills}
              onChange={(e) => setSearchFilters({...searchFilters, skills: e.target.value})}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label">Experience (years)</label>
            <input
              type="number"
              className="form-control"
              placeholder="2"
              value={searchFilters.experience}
              onChange={(e) => setSearchFilters({...searchFilters, experience: e.target.value})}
            />
          </div>
          <div className="col-md-2">
            <label className="form-label">Min GPA</label>
            <input
              type="number"
              step="0.1"
              className="form-control"
              placeholder="3.0"
              value={searchFilters.minGPA}
              onChange={(e) => setSearchFilters({...searchFilters, minGPA: e.target.value})}
            />
          </div>
          <div className="col-md-1 d-flex align-items-end">
            <button className="btn btn-outline-secondary w-100" onClick={resetFilters}>
              Clear
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-4">
            <div className="spinner-border text-primary"></div>
            <p className="mt-2">Loading qualified candidates...</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover">
              <thead className="table-light">
                <tr>
                  <th>Candidate Name</th>
                  <th>Education</th>
                  <th>Field of Study</th>
                  <th>Experience</th>
                  <th>GPA</th>
                  <th>Certificates</th>
                  <th>Match Score</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCandidates.map(candidate => (
                  <tr key={candidate.id}>
                    <td>
                      <div className="fw-bold">{candidate.fullName || 'Unknown'}</div>
                      <small className="text-muted">{candidate.email}</small>
                    </td>
                    <td>{candidate.education?.level || 'Not specified'}</td>
                    <td>{candidate.education?.field || 'Not specified'}</td>
                    <td>{candidate.experience || '0'} years</td>
                    <td>
                      <span className={`badge ${
                        candidate.gpa >= 3.5 ? 'bg-success' : 
                        candidate.gpa >= 3.0 ? 'bg-warning' : 'bg-danger'
                      }`}>
                        {candidate.gpa || 'N/A'}
                      </span>
                    </td>
                    <td>
                      {candidate.certificates?.length || 0}
                    </td>
                    <td>
                      <div className="progress" style={{height: '8px'}}>
                        <div 
                          className={`progress-bar ${
                            candidate.matchScore >= 80 ? 'bg-success' :
                            candidate.matchScore >= 60 ? 'bg-warning' : 'bg-danger'
                          }`}
                          style={{width: `${candidate.matchScore}%`}}
                        ></div>
                      </div>
                      <small>{Math.round(candidate.matchScore)}%</small>
                    </td>
                    <td>
                      <span className={`badge ${
                        candidate.matchScore >= 70 ? 'bg-success' : 'bg-secondary'
                      }`}>
                        {candidate.matchScore >= 70 ? 'Qualified' : 'Review'}
                      </span>
                    </td>
                    <td>
                      <button className="btn btn-sm btn-outline-primary">Invite</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredCandidates.length === 0 && (
              <div className="text-center py-4 text-muted">
                <p>No qualified candidates found matching your criteria</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default EnhancedCandidateSearch;