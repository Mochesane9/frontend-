import React, { useState, useEffect } from 'react';
import studentService from '../../services/studentService';
import SearchFilters from '../../components/SearchFilters';

const JobBrowser = () => {
  const [jobs, setJobs] = useState([]);
  const [filteredJobs, setFilteredJobs] = useState([]);
  const [matchedJobs, setMatchedJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [studentProfile, setStudentProfile] = useState(null);

  // Advanced filters state
  const [filters, setFilters] = useState({
    search: '',
    company: '',
    jobType: '',
    location: '',
    salaryRange: '',
    experienceLevel: ''
  });

  const [sortBy, setSortBy] = useState('relevance');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [viewMode, setViewMode] = useState('all'); // 'all', 'matched', 'other'

  // Get current date for sample jobs
  const getCurrentDate = (daysAgo = 0) => {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    return date;
  };

  const getFutureDate = (daysFromNow = 30) => {
    const date = new Date();
    date.setDate(date.getDate() + daysFromNow);
    return date;
  };

  // Filter options
  const filterOptions = {
    companies: [
      { value: '', label: 'All Companies' },
      { value: 'Tech Solutions Lesotho', label: 'Tech Solutions Lesotho' },
      { value: 'Finance Corp Lesotho', label: 'Finance Corp Lesotho' },
      { value: 'Government IT Department', label: 'Government IT Department' },
      { value: 'Retail Solutions Ltd', label: 'Retail Solutions Ltd' },
      { value: 'Education Ministry', label: 'Education Ministry' },
      { value: 'Lesotho Telecom', label: 'Lesotho Telecom' },
      { value: 'Standard Bank Lesotho', label: 'Standard Bank Lesotho' }
    ],
    jobTypes: [
      { value: '', label: 'All Job Types' },
      { value: 'Full-time', label: 'Full-time' },
      { value: 'Part-time', label: 'Part-time' },
      { value: 'Contract', label: 'Contract' },
      { value: 'Internship', label: 'Internship' },
      { value: 'Remote', label: 'Remote' }
    ],
    locations: [
      { value: '', label: 'All Locations' },
      { value: 'Maseru', label: 'Maseru' },
      { value: 'Roma', label: 'Roma' },
      { value: 'Teyateyaneng', label: 'Teyateyaneng' },
      { value: 'Mafeteng', label: 'Mafeteng' },
      { value: 'Hlotse', label: 'Hlotse' },
      { value: 'Mohale\'s Hoek', label: 'Mohale\'s Hoek' },
      { value: 'Remote', label: 'Remote Work' }
    ],
    salaryRanges: [
      { value: '', label: 'Any Salary' },
      { value: '0-5000', label: 'Up to M5,000' },
      { value: '5000-10000', label: 'M5,000 - M10,000' },
      { value: '10000-15000', label: 'M10,000 - M15,000' },
      { value: '15000+', label: 'M15,000+' }
    ],
    experienceLevels: [
      { value: '', label: 'Any Experience' },
      { value: 'entry', label: 'Entry Level' },
      { value: 'junior', label: 'Junior (1-2 years)' },
      { value: 'mid', label: 'Mid Level (3-5 years)' },
      { value: 'senior', label: 'Senior (5+ years)' }
    ],
    sortOptions: [
      { value: 'relevance', label: 'Best Match' },
      { value: 'date', label: 'Most Recent' },
      { value: 'salary', label: 'Highest Salary' },
      { value: 'company', label: 'Company Name (A-Z)' },
      { value: 'title', label: 'Job Title (A-Z)' }
    ]
  };

  const advancedSearchFields = [
    {
      key: 'company',
      type: 'select',
      label: 'Company',
      options: filterOptions.companies,
      colSize: 6
    },
    {
      key: 'jobType',
      type: 'select',
      label: 'Job Type',
      options: filterOptions.jobTypes,
      colSize: 6
    },
    {
      key: 'location',
      type: 'select',
      label: 'Location',
      options: filterOptions.locations,
      colSize: 6
    },
    {
      key: 'salaryRange',
      type: 'select',
      label: 'Salary Range',
      options: filterOptions.salaryRanges,
      colSize: 6
    },
    {
      key: 'experienceLevel',
      type: 'select',
      label: 'Experience Level',
      options: filterOptions.experienceLevels,
      colSize: 12
    }
  ];

  useEffect(() => {
    loadJobs();
    loadStudentProfile();
  }, []);

  useEffect(() => {
    applyFiltersAndSort();
  }, [jobs, filters, sortBy, studentProfile, viewMode]);

  const loadJobs = async () => {
    try {
      setLoading(true);
      const response = await studentService.getJobPostings();
      console.log('Jobs response:', response);
      
      // Ensure we always have an array, even if response is undefined
      const jobsData = response?.jobs || getSampleJobs();
      setJobs(jobsData);
      setFilteredJobs(jobsData); // Initialize filtered jobs
    } catch (error) {
      console.error('Failed to load jobs:', error);
      setMessage({ type: 'error', text: 'Failed to load job opportunities' });
      // Use sample data as fallback
      const sampleJobs = getSampleJobs();
      setJobs(sampleJobs);
      setFilteredJobs(sampleJobs);
    } finally {
      setLoading(false);
    }
  };

  const loadStudentProfile = async () => {
    try {
      const response = await studentService.getProfile();
      if (response?.profile) {
        setStudentProfile(response.profile);
      } else {
        // Set default profile if none exists
        setStudentProfile({
          qualifications: 'High School Diploma, Computer Science fundamentals',
          careerInterests: 'Software Development, Web Development, IT Support',
          fullName: 'Student'
        });
      }
    } catch (error) {
      console.error('Failed to load student profile:', error);
      // Set default profile on error
      setStudentProfile({
        qualifications: 'High School Diploma, Computer Science fundamentals',
        careerInterests: 'Software Development, Web Development, IT Support',
        fullName: 'Student'
      });
    }
  };

  const getSampleJobs = () => {
    return [
      {
        id: 'job-001',
        title: 'Junior Software Developer',
        company: 'Tech Solutions Lesotho',
        location: 'Maseru',
        type: 'Full-time',
        salary: 'M8,000 - M12,000',
        experienceLevel: 'entry',
        description: 'We are looking for a passionate Junior Software Developer to design, develop and implement software solutions. The ideal candidate should have strong programming skills and a degree in Computer Science.',
        requirements: 'BSc in Computer Science, Knowledge of JavaScript, React, Node.js, Database management',
        qualifications: 'Computer Science or related field, Strong problem-solving skills',
        postedDate: getCurrentDate(2),
        applicationDeadline: getFutureDate(45),
        skills: ['JavaScript', 'React', 'Node.js', 'MongoDB'],
        benefits: ['Health insurance', 'Training budget', 'Flexible hours'],
        matchScore: 95
      },
      {
        id: 'job-002',
        title: 'Business Analyst Trainee',
        company: 'Finance Corp Lesotho',
        location: 'Maseru',
        type: 'Full-time',
        salary: 'M6,000 - M9,000',
        experienceLevel: 'entry',
        description: 'Entry-level business analyst position for recent graduates. You will work with stakeholders to analyze business processes and recommend improvements.',
        requirements: 'Business degree, Analytical skills, Communication skills, Problem-solving',
        qualifications: 'Business Administration, Economics or related field',
        postedDate: getCurrentDate(5),
        applicationDeadline: getFutureDate(60),
        skills: ['Analytical Thinking', 'Communication', 'Problem Solving'],
        benefits: ['Mentorship program', 'Career progression'],
        matchScore: 65
      },
      {
        id: 'job-003',
        title: 'IT Support Specialist',
        company: 'Government IT Department',
        location: 'Maseru',
        type: 'Contract',
        salary: 'M7,000 - M10,000',
        experienceLevel: 'junior',
        description: 'Provide technical support and maintain IT systems for government departments. Troubleshoot hardware and software issues.',
        requirements: 'IT Diploma, Troubleshooting skills, Customer service, Network administration',
        qualifications: 'Information Technology or related field',
        postedDate: getCurrentDate(1),
        applicationDeadline: getFutureDate(30),
        skills: ['Troubleshooting', 'Network Administration', 'Hardware Support'],
        benefits: ['Government benefits', 'Job security'],
        matchScore: 80
      },
      {
        id: 'job-004',
        title: 'Marketing Assistant',
        company: 'Retail Solutions Ltd',
        location: 'Maseru',
        type: 'Part-time',
        salary: 'M5,000 - M7,000',
        experienceLevel: 'entry',
        description: 'Support marketing team with campaign execution, social media management, and market research.',
        requirements: 'Marketing knowledge, Social media skills, Communication skills',
        qualifications: 'Marketing, Business or related field',
        postedDate: getCurrentDate(3),
        applicationDeadline: getFutureDate(40),
        skills: ['Social Media', 'Market Research', 'Communication'],
        benefits: ['Flexible schedule', 'Commission bonuses'],
        matchScore: 45
      },
      {
        id: 'job-005',
        title: 'Data Analyst Intern',
        company: 'Tech Solutions Lesotho',
        location: 'Remote',
        type: 'Internship',
        salary: 'M4,000 - M6,000',
        experienceLevel: 'entry',
        description: 'Internship opportunity for data analysis. Work with real business data and learn data visualization techniques.',
        requirements: 'Mathematics/Statistics background, Excel skills, Analytical mindset',
        qualifications: 'Mathematics, Statistics, Computer Science',
        postedDate: getCurrentDate(7),
        applicationDeadline: getFutureDate(35),
        skills: ['Excel', 'Data Analysis', 'Statistics'],
        benefits: ['Training', 'Remote work', 'Potential full-time offer'],
        matchScore: 70
      },
      {
        id: 'job-006',
        title: 'Network Administrator',
        company: 'Lesotho Telecom',
        location: 'Maseru',
        type: 'Full-time',
        salary: 'M12,000 - M18,000',
        experienceLevel: 'mid',
        description: 'Manage and maintain network infrastructure, ensure network security and optimal performance.',
        requirements: 'CCNA certification, Network security, Troubleshooting skills',
        qualifications: 'Computer Science, Information Technology',
        postedDate: getCurrentDate(4),
        applicationDeadline: getFutureDate(25),
        skills: ['Network Security', 'Cisco', 'Troubleshooting'],
        benefits: ['Health insurance', 'Professional development'],
        matchScore: 55
      }
    ];
  };

  // Safe date formatting function
  const formatDate = (date) => {
    if (!date) return 'Not specified';
    
    try {
      const dateObj = new Date(date);
      if (isNaN(dateObj.getTime())) return 'Invalid Date';
      
      return dateObj.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (error) {
      console.error('Date formatting error:', error);
      return 'Date Error';
    }
  };

  // Calculate days remaining until deadline
  const getDaysRemaining = (deadline) => {
    if (!deadline) return null;
    
    try {
      const deadlineDate = new Date(deadline);
      const today = new Date();
      const diffTime = deadlineDate - today;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays;
    } catch (error) {
      console.error('Days calculation error:', error);
      return null;
    }
  };

  const calculateJobMatch = (job) => {
    if (!studentProfile) return { ...job, matchScore: 50, isGoodMatch: false, isAverageMatch: true };

    let score = 0;
    let totalPossible = 0;

    // Match based on qualifications
    if (studentProfile.qualifications && job.qualifications) {
      const qualMatches = job.qualifications.toLowerCase().split(',').some(qual => 
        studentProfile.qualifications.toLowerCase().includes(qual.trim())
      );
      if (qualMatches) score += 30;
      totalPossible += 30;
    }

    // Match based on career interests
    if (studentProfile.careerInterests && job.description) {
      const interestMatches = studentProfile.careerInterests.toLowerCase().split(',').some(interest => 
        job.description.toLowerCase().includes(interest.trim()) ||
        job.title.toLowerCase().includes(interest.trim())
      );
      if (interestMatches) score += 25;
      totalPossible += 25;
    }

    // Match based on experience level
    if (job.experienceLevel === 'entry') {
      score += 20; // Entry level is good for students
      totalPossible += 20;
    } else if (job.experienceLevel === 'junior') {
      score += 15;
      totalPossible += 20;
    }

    // Match based on job type (students prefer full-time/part-time)
    if (job.type === 'Full-time' || job.type === 'Part-time') {
      score += 15;
      totalPossible += 15;
    }

    // Match based on location
    if (job.location === 'Maseru' || job.location === 'Remote') {
      score += 10;
      totalPossible += 10;
    }

    // Calculate percentage score
    const finalScore = totalPossible > 0 ? Math.round((score / totalPossible) * 100) : 50;
    
    // Add to job object
    return {
      ...job,
      matchScore: finalScore,
      isGoodMatch: finalScore >= 70,
      isAverageMatch: finalScore >= 50 && finalScore < 70
    };
  };

  const applyFiltersAndSort = () => {
    let filtered = [...(jobs || [])];

    // Calculate match scores for all jobs
    filtered = filtered.map(job => calculateJobMatch(job));

    // Separate matched jobs
    const goodMatches = filtered.filter(job => job.matchScore >= 70);
    setMatchedJobs(goodMatches);

    // Apply search filter
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      filtered = filtered.filter(job =>
        job.title?.toLowerCase().includes(searchTerm) ||
        job.company?.toLowerCase().includes(searchTerm) ||
        job.description?.toLowerCase().includes(searchTerm) ||
        job.requirements?.toLowerCase().includes(searchTerm) ||
        job.skills?.some(skill => skill.toLowerCase().includes(searchTerm))
      );
    }

    // Apply company filter
    if (filters.company) {
      filtered = filtered.filter(job => job.company === filters.company);
    }

    // Apply job type filter
    if (filters.jobType) {
      filtered = filtered.filter(job => job.type === filters.jobType);
    }

    // Apply location filter
    if (filters.location) {
      filtered = filtered.filter(job => job.location === filters.location);
    }

    // Apply salary range filter
    if (filters.salaryRange) {
      filtered = filtered.filter(job => {
        const salary = job.salary || '';
        if (!salary) return false;
        
        switch (filters.salaryRange) {
          case '0-5000':
            return salary.includes('M5,000') || parseInt(salary.replace(/[^0-9]/g, '')) < 5000;
          case '5000-10000':
            return salary.includes('M5,000') || salary.includes('M6,000') || salary.includes('M7,000') || 
                   salary.includes('M8,000') || salary.includes('M9,000') || salary.includes('M10,000');
          case '10000-15000':
            return salary.includes('M10,000') || salary.includes('M12,000') || salary.includes('M15,000');
          case '15000+':
            return salary.includes('M15,000') || parseInt(salary.replace(/[^0-9]/g, '')) > 15000;
          default:
            return true;
        }
      });
    }

    // Apply experience level filter
    if (filters.experienceLevel) {
      filtered = filtered.filter(job => job.experienceLevel === filters.experienceLevel);
    }

    // Apply view mode filter
    if (viewMode === 'matched') {
      filtered = filtered.filter(job => job.matchScore >= 70);
    } else if (viewMode === 'other') {
      filtered = filtered.filter(job => job.matchScore < 70);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'relevance':
          return (b.matchScore || 0) - (a.matchScore || 0);
        case 'date':
          return new Date(b.postedDate || 0) - new Date(a.postedDate || 0);
        case 'salary':
          const salaryA = parseInt((a.salary || '').replace(/[^0-9]/g, '')) || 0;
          const salaryB = parseInt((b.salary || '').replace(/[^0-9]/g, '')) || 0;
          return salaryB - salaryA;
        case 'company':
          return (a.company || '').localeCompare(b.company || '');
        case 'title':
          return (a.title || '').localeCompare(b.title || '');
        default:
          return 0;
      }
    });

    setFilteredJobs(filtered);
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const clearAllFilters = () => {
    setFilters({
      search: '',
      company: '',
      jobType: '',
      location: '',
      salaryRange: '',
      experienceLevel: ''
    });
    setSortBy('relevance');
    setViewMode('all');
  };

  const handleApply = async (jobId, jobTitle) => {
    try {
      setApplying(jobId);
      setMessage({ type: '', text: '' });

      console.log('Applying for job:', jobId, jobTitle);

      const response = await studentService.applyForJob({
        jobId,
        coverLetter: `I am excited to apply for the ${jobTitle} position. My qualifications and career interests align perfectly with this opportunity. I believe my skills and enthusiasm make me a strong candidate for this role.`
      });

      console.log('Job application response:', response);

      if (response?.success) {
        setMessage({ 
          type: 'success', 
          text: `Application for ${jobTitle} submitted successfully!` 
        });
      } else {
        setMessage({ 
          type: 'error', 
          text: response?.error || 'Failed to apply for job' 
        });
      }
    } catch (error) {
      console.error('Job application error details:', error);
      let errorMessage = 'Failed to apply for job. Please try again.';
      
      if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setMessage({ 
        type: 'error', 
        text: errorMessage 
      });
    } finally {
      setApplying(null);
    }
  };

  const getJobTypeBadge = (type) => {
    const types = {
      'Full-time': 'bg-success',
      'Part-time': 'bg-warning text-dark',
      'Contract': 'bg-info',
      'Internship': 'bg-primary',
      'Remote': 'bg-secondary'
    };
    return types[type] || 'bg-secondary';
  };

  const getExperienceBadge = (level) => {
    const levels = {
      'entry': { class: 'bg-success', label: 'Entry Level' },
      'junior': { class: 'bg-info', label: 'Junior' },
      'mid': { class: 'bg-warning', label: 'Mid Level' },
      'senior': { class: 'bg-danger', label: 'Senior' }
    };
    const config = levels[level] || { class: 'bg-secondary', label: level };
    return <span className={`badge ${config.class}`}>{config.label}</span>;
  };

  const getMatchBadge = (score) => {
    if (score >= 80) return <span className="badge bg-success">Perfect Match</span>;
    if (score >= 70) return <span className="badge bg-primary">Good Match</span>;
    if (score >= 50) return <span className="badge bg-warning">Average Match</span>;
    return <span className="badge bg-secondary">Low Match</span>;
  };

  const getMatchScoreColor = (score) => {
    if (score >= 80) return 'text-success';
    if (score >= 70) return 'text-primary';
    if (score >= 50) return 'text-warning';
    return 'text-secondary';
  };

  const getDaysRemainingBadge = (days) => {
    if (days === null || days === undefined) return null;
    
    if (days < 0) {
      return <span className="badge bg-danger">Expired</span>;
    } else if (days <= 7) {
      return <span className="badge bg-warning text-dark">{days} days left</span>;
    } else if (days <= 14) {
      return <span className="badge bg-info">{days} days left</span>;
    } else {
      return <span className="badge bg-success">{days} days left</span>;
    }
  };

  const activeFilterCount = Object.values(filters).filter(value => 
    value !== '' && value !== null && value !== undefined
  ).length;

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '400px' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid p-4">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="h4 text-primary mb-1">Job Opportunities</h2>
          <p className="text-muted mb-0">
            Discover career opportunities matching your qualifications
            {filteredJobs.length !== jobs.length && (
              <span className="text-primary fw-semibold">
                {' '}({filteredJobs.length} of {jobs.length} jobs)
              </span>
            )}
          </p>
        </div>
        <div className="badge bg-primary fs-6">
          {filteredJobs.length} {filteredJobs.length === 1 ? 'Job' : 'Jobs'}
        </div>
      </div>

      {/* Message Alert */}
      {message.text && (
        <div className={`alert ${message.type === 'success' ? 'alert-success' : 'alert-danger'} alert-dismissible fade show`} role="alert">
          <div className="d-flex align-items-center">
            <i className={`fas ${message.type === 'success' ? 'fa-check-circle' : 'fa-exclamation-triangle'} me-2`}></i>
            <span>{message.text}</span>
          </div>
          <button type="button" className="btn-close" onClick={() => setMessage({ type: '', text: '' })}></button>
        </div>
      )}

      {/* Smart Matching Alert */}
      {matchedJobs.length > 0 && viewMode === 'all' && (
        <div className="alert alert-success mb-4">
          <div className="d-flex align-items-center">
            <i className="fas fa-star fa-2x me-3"></i>
            <div>
              <h6 className="alert-heading mb-1">Great News! We found {matchedJobs.length} jobs that match your profile</h6>
              <p className="mb-0">
                These positions align with your qualifications and career interests. 
                <button 
                  className="btn btn-success btn-sm ms-2"
                  onClick={() => setViewMode('matched')}
                >
                  View Matched Jobs
                </button>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Search and Filter Bar */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            {/* Search Input */}
            <div className="col-md-3">
              <SearchFilters.SearchInput
                value={filters.search}
                onChange={(value) => handleFilterChange('search', value)}
                placeholder="Search jobs, companies, or skills..."
              />
            </div>

            {/* Quick Filters */}
            <div className="col-md-2">
              <SearchFilters.FilterDropdown
                label="Job Type"
                value={filters.jobType}
                options={filterOptions.jobTypes}
                onChange={(value) => handleFilterChange('jobType', value)}
              />
            </div>

            <div className="col-md-2">
              <SearchFilters.FilterDropdown
                label="Location"
                value={filters.location}
                options={filterOptions.locations}
                onChange={(value) => handleFilterChange('location', value)}
              />
            </div>

            {/* View Mode */}
            <div className="col-md-2">
              <SearchFilters.FilterDropdown
                label="View"
                value={viewMode}
                options={[
                  { value: 'all', label: 'All Jobs' },
                  { value: 'matched', label: 'Best Matches' },
                  { value: 'other', label: 'Other Jobs' }
                ]}
                onChange={setViewMode}
              />
            </div>

            {/* Sort Dropdown */}
            <div className="col-md-2">
              <SearchFilters.SortDropdown
                value={sortBy}
                options={filterOptions.sortOptions}
                onChange={setSortBy}
              />
            </div>

            {/* Actions */}
            <div className="col-md-1">
              <div className="d-flex gap-2">
                <button
                  className="btn btn-outline-primary btn-sm"
                  onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                  title="Advanced Filters"
                >
                  <i className="fas fa-filter"></i>
                  {activeFilterCount > 0 && (
                    <span className="badge bg-danger ms-1">{activeFilterCount}</span>
                  )}
                </button>
                {activeFilterCount > 0 && (
                  <button
                    className="btn btn-outline-secondary btn-sm"
                    onClick={clearAllFilters}
                    title="Clear Filters"
                  >
                    <i className="fas fa-times"></i>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Advanced Filters Panel */}
          {showAdvancedFilters && (
            <div className="row mt-4">
              <div className="col-12">
                <SearchFilters.AdvancedSearchPanel
                  filters={filters}
                  onFiltersChange={handleFilterChange}
                  searchFields={advancedSearchFields}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Jobs Grid */}
      <div className="row">
        {filteredJobs.length === 0 ? (
          <div className="col-12 text-center py-5">
            <i className="fas fa-search fa-4x text-muted mb-3"></i>
            <h5 className="text-muted">No jobs found</h5>
            <p className="text-muted">
              {activeFilterCount > 0 
                ? 'Try adjusting your search criteria or clear some filters.'
                : 'No job opportunities available at the moment.'
              }
            </p>
            {activeFilterCount > 0 && (
              <button className="btn btn-primary" onClick={clearAllFilters}>
                Clear All Filters
              </button>
            )}
          </div>
        ) : (
          filteredJobs.map(job => {
            const daysRemaining = getDaysRemaining(job.applicationDeadline);
            
            return (
              <div key={job.id} className="col-lg-6 col-xl-4 mb-4">
                <div className={`card h-100 shadow-sm border-0 ${job.isGoodMatch ? 'border-success' : ''}`}>
                  <div className="card-header bg-white border-0">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <div>
                        <span className={`badge ${getJobTypeBadge(job.type)} me-1`}>
                          {job.type}
                        </span>
                        {getExperienceBadge(job.experienceLevel)}
                      </div>
                      {getMatchBadge(job.matchScore)}
                    </div>
                    <h5 className="card-title text-primary mb-1">{job.title}</h5>
                    <div className="d-flex justify-content-between align-items-center">
                      <h6 className="card-subtitle text-muted mb-0">
                        <i className="fas fa-building me-1"></i>
                        {job.company}
                      </h6>
                      <div className={`fw-bold ${getMatchScoreColor(job.matchScore)}`}>
                        {job.matchScore}% Match
                      </div>
                    </div>
                  </div>
                  
                  <div className="card-body">
                    <div className="row mb-3">
                      <div className="col-6">
                        <small className="text-muted">
                          <i className="fas fa-map-marker-alt me-1"></i>
                          {job.location}
                        </small>
                      </div>
                      <div className="col-6 text-end">
                        <small className="text-success fw-bold">
                          <i className="fas fa-money-bill-wave me-1"></i>
                          {job.salary}
                        </small>
                      </div>
                    </div>

                    <p className="card-text small text-muted mb-3">
                      {job.description?.length > 120 
                        ? `${job.description.substring(0, 120)}...` 
                        : job.description
                      }
                    </p>

                    {job.requirements && (
                      <div className="mb-3">
                        <h6 className="small fw-semibold mb-2">Requirements:</h6>
                        <p className="small text-muted mb-0">
                          {job.requirements.length > 100 
                            ? `${job.requirements.substring(0, 100)}...` 
                            : job.requirements
                          }
                        </p>
                      </div>
                    )}

                    {job.skills && job.skills.length > 0 && (
                      <div className="mb-3">
                        <h6 className="small fw-semibold mb-2">Skills:</h6>
                        <div className="d-flex flex-wrap gap-1">
                          {job.skills.slice(0, 4).map((skill, index) => (
                            <span key={index} className="badge bg-light text-dark small">
                              {skill}
                            </span>
                          ))}
                          {job.skills.length > 4 && (
                            <span className="badge bg-light text-dark small">
                              +{job.skills.length - 4} more
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {job.applicationDeadline && (
                      <div className="alert alert-warning small mb-3">
                        <div className="d-flex justify-content-between align-items-center">
                          <div>
                            <i className="fas fa-clock me-1"></i>
                            Apply before: {formatDate(job.applicationDeadline)}
                          </div>
                          {getDaysRemainingBadge(daysRemaining)}
                        </div>
                      </div>
                    )}

                    <div className="mt-auto">
                      <div className="d-flex justify-content-between align-items-center">
                        <small className="text-muted">
                          <i className="fas fa-calendar me-1"></i>
                          Posted {formatDate(job.postedDate)}
                        </small>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleApply(job.id, job.title)}
                          disabled={applying === job.id || (daysRemaining !== null && daysRemaining < 0)}
                        >
                          {applying === job.id ? (
                            <>
                              <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                              Applying...
                            </>
                          ) : (
                            <>
                              <i className="fas fa-paper-plane me-2"></i>
                              {daysRemaining !== null && daysRemaining < 0 ? 'Expired' : 'Apply Now'}
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Career Guidance Info */}
      <div className="row mt-4">
        <div className="col-12">
          <div className="alert alert-info">
            <h6><i className="fas fa-graduation-cap me-2"></i>Smart Job Matching</h6>
            <div className="row">
              <div className="col-md-6">
                <ul className="mb-2">
                  <li>Jobs are automatically matched based on your qualifications and profile</li>
                  <li>Perfect matches (80%+) align closely with your skills and interests</li>
                  <li>Good matches (70%+) are strong opportunities worth considering</li>
                </ul>
              </div>
              <div className="col-md-6">
                <ul className="mb-0">
                  <li>Update your profile regularly for better job recommendations</li>
                  <li>Focus on jobs with higher match scores for better success rates</li>
                  <li>Even lower-scoring jobs might be good opportunities to explore</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobBrowser;