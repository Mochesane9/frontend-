import React, { useState, useEffect } from 'react';
import studentService from '../../services/studentService';
import SearchFilters from '../../components/SearchFilters';

const Applications = () => {
  const [applications, setApplications] = useState([]);
  const [filteredApplications, setFilteredApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAdmission, setSelectedAdmission] = useState(null);
  const [showAdmissionModal, setShowAdmissionModal] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Advanced filters state
  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    institution: '',
    courseType: '',
    applicationDateFrom: '',
    applicationDateTo: '',
    decisionDateFrom: '',
    decisionDateTo: ''
  });

  const [sortBy, setSortBy] = useState('date-desc');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Filter options
  const filterOptions = {
    statuses: [
      { value: 'all', label: 'All Statuses' },
      { value: 'pending', label: 'Pending Review' },
      { value: 'under_review', label: 'Under Review' },
      { value: 'admitted', label: 'Admitted' },
      { value: 'confirmed', label: 'Confirmed' },
      { value: 'rejected', label: 'Not Admitted' },
      { value: 'withdrawn', label: 'Withdrawn' }
    ],
    institutions: [
      { value: '', label: 'All Institutions' },
      { value: 'National University of Lesotho', label: 'National University of Lesotho' },
      { value: 'Limkokwing University', label: 'Limkokwing University' },
      { value: 'Lesotho College of Education', label: 'Lesotho College of Education' },
      { value: 'Botho University', label: 'Botho University' }
    ],
    courseTypes: [
      { value: '', label: 'All Course Types' },
      { value: 'undergraduate', label: 'Undergraduate' },
      { value: 'postgraduate', label: 'Postgraduate' },
      { value: 'diploma', label: 'Diploma' },
      { value: 'certificate', label: 'Certificate' }
    ],
    sortOptions: [
      { value: 'date-desc', label: 'Newest First' },
      { value: 'date-asc', label: 'Oldest First' },
      { value: 'institution', label: 'Institution (A-Z)' },
      { value: 'course', label: 'Course (A-Z)' },
      { value: 'status', label: 'Status' },
      { value: 'decision-desc', label: 'Recent Decisions' }
    ]
  };

  const advancedSearchFields = [
    {
      key: 'institution',
      type: 'select',
      label: 'Institution',
      options: filterOptions.institutions,
      colSize: 6
    },
    {
      key: 'courseType',
      type: 'select',
      label: 'Course Type',
      options: filterOptions.courseTypes,
      colSize: 6
    },
    {
      key: 'applicationDateFrom',
      type: 'date-range',
      label: 'Application Date Range',
      colSize: 12
    }
  ];

  useEffect(() => {
    loadApplications();
    loadAdmissionResults();
  }, []);

  useEffect(() => {
    applyFiltersAndSort();
  }, [applications, filters, sortBy]);

  const loadApplications = async () => {
    try {
      setLoading(true);
      const response = await studentService.getApplications();
      console.log('Applications response:', response);
      setApplications(response.applications || []);
    } catch (error) {
      console.error('Failed to load applications:', error);
      // For demo purposes, create sample data
      const sampleApplications = createSampleApplications();
      setApplications(sampleApplications);
    } finally {
      setLoading(false);
    }
  };

  const loadAdmissionResults = async () => {
    try {
      const response = await studentService.getAdmissionResults();
      if (response.success && response.admissions) {
        // Check for multiple admissions
        const admittedApplications = response.admissions.filter(app => app.status === 'admitted');
        if (admittedApplications.length > 1) {
          setMessage({
            type: 'info',
            text: `You have been admitted to ${admittedApplications.length} institutions! Please select one.`
          });
        }
      }
    } catch (error) {
      console.error('Failed to load admission results:', error);
    }
  };

  const createSampleApplications = () => {
    return [
      {
        id: 'app-001',
        courseName: 'Computer Science',
        institutionName: 'National University of Lesotho',
        applicationDate: new Date('2024-01-15'),
        status: 'admitted',
        decisionDate: new Date('2024-02-01'),
        courseType: 'undergraduate',
        courseDetails: {
          duration: '4 years',
          requirements: 'Mathematics, English, Science',
          studyMode: 'Full-time'
        },
        institution: {
          name: 'National University of Lesotho',
          location: 'Roma, Lesotho',
          contact: 'admissions@nul.ls'
        },
        admissionOffer: {
          deadline: new Date('2024-03-01'),
          conditions: 'Submit final transcripts by June 2024'
        }
      },
      {
        id: 'app-002',
        courseName: 'Business Administration',
        institutionName: 'Limkokwing University',
        applicationDate: new Date('2024-01-10'),
        status: 'under_review',
        courseType: 'undergraduate',
        courseDetails: {
          duration: '3 years',
          requirements: 'Mathematics, English, Commerce',
          studyMode: 'Full-time'
        },
        institution: {
          name: 'Limkokwing University',
          location: 'Maseru, Lesotho',
          contact: 'info@limkokwing.ls'
        }
      },
      {
        id: 'app-003',
        courseName: 'Information Technology',
        institutionName: 'Lesotho College of Education',
        applicationDate: new Date('2024-01-05'),
        status: 'rejected',
        decisionDate: new Date('2024-01-25'),
        courseType: 'diploma',
        rejectionReason: 'Limited space available. Consider applying for our next intake.',
        courseDetails: {
          duration: '2 years',
          requirements: 'Mathematics, English, Computer Studies',
          studyMode: 'Full-time'
        },
        institution: {
          name: 'Lesotho College of Education',
          location: 'Maseru, Lesotho',
          contact: 'admissions@lce.ac.ls'
        }
      },
      {
        id: 'app-004',
        courseName: 'Electrical Engineering',
        institutionName: 'National University of Lesotho',
        applicationDate: new Date('2024-01-20'),
        status: 'admitted',
        decisionDate: new Date('2024-02-05'),
        courseType: 'undergraduate',
        courseDetails: {
          duration: '5 years',
          requirements: 'Mathematics, Physics, Chemistry',
          studyMode: 'Full-time'
        },
        institution: {
          name: 'National University of Lesotho',
          location: 'Roma, Lesotho',
          contact: 'admissions@nul.ls'
        },
        admissionOffer: {
          deadline: new Date('2024-03-15'),
          conditions: 'Submit medical certificate and final results'
        }
      },
      {
        id: 'app-005',
        courseName: 'Master of Business Administration',
        institutionName: 'Limkokwing University',
        applicationDate: new Date('2024-01-25'),
        status: 'pending',
        courseType: 'postgraduate',
        courseDetails: {
          duration: '2 years',
          requirements: 'Bachelor degree, 2 years work experience',
          studyMode: 'Part-time'
        },
        institution: {
          name: 'Limkokwing University',
          location: 'Maseru, Lesotho',
          contact: 'info@limkokwing.ls'
        }
      },
      {
        id: 'app-006',
        courseName: 'Accounting',
        institutionName: 'Botho University',
        applicationDate: new Date('2024-01-08'),
        status: 'confirmed',
        decisionDate: new Date('2024-01-30'),
        confirmedAt: new Date('2024-02-02'),
        courseType: 'undergraduate',
        courseDetails: {
          duration: '4 years',
          requirements: 'Mathematics, English, Accounting',
          studyMode: 'Full-time'
        },
        institution: {
          name: 'Botho University',
          location: 'Maseru, Lesotho',
          contact: 'admissions@botho.ls'
        }
      },
      {
        id: 'app-007',
        courseName: 'Computer Programming Certificate',
        institutionName: 'Lesotho College of Education',
        applicationDate: new Date('2024-01-12'),
        status: 'withdrawn',
        decisionDate: new Date('2024-01-28'),
        withdrawalDate: new Date('2024-01-20'),
        withdrawalReason: 'Accepted another offer',
        courseType: 'certificate',
        courseDetails: {
          duration: '1 year',
          requirements: 'Basic computer knowledge',
          studyMode: 'Part-time'
        },
        institution: {
          name: 'Lesotho College of Education',
          location: 'Maseru, Lesotho',
          contact: 'admissions@lce.ac.ls'
        }
      }
    ];
  };

  const applyFiltersAndSort = () => {
    let filtered = [...applications];

    // Apply search filter
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      filtered = filtered.filter(app =>
        app.courseName.toLowerCase().includes(searchTerm) ||
        app.institutionName.toLowerCase().includes(searchTerm) ||
        app.courseDetails?.requirements.toLowerCase().includes(searchTerm)
      );
    }

    // Apply status filter
    if (filters.status !== 'all') {
      filtered = filtered.filter(app => app.status === filters.status);
    }

    // Apply institution filter
    if (filters.institution) {
      filtered = filtered.filter(app => app.institutionName === filters.institution);
    }

    // Apply course type filter
    if (filters.courseType) {
      filtered = filtered.filter(app => app.courseType === filters.courseType);
    }

    // Apply application date range filter
    if (filters.applicationDateFrom) {
      const fromDate = new Date(filters.applicationDateFrom);
      filtered = filtered.filter(app => new Date(app.applicationDate) >= fromDate);
    }

    if (filters.applicationDateTo) {
      const toDate = new Date(filters.applicationDateTo);
      toDate.setHours(23, 59, 59, 999); // End of day
      filtered = filtered.filter(app => new Date(app.applicationDate) <= toDate);
    }

    // Apply decision date range filter
    if (filters.decisionDateFrom && filters.decisionDateTo) {
      const fromDate = new Date(filters.decisionDateFrom);
      const toDate = new Date(filters.decisionDateTo);
      toDate.setHours(23, 59, 59, 999);
      
      filtered = filtered.filter(app => 
        app.decisionDate && 
        new Date(app.decisionDate) >= fromDate && 
        new Date(app.decisionDate) <= toDate
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'date-desc':
          return new Date(b.applicationDate) - new Date(a.applicationDate);
        case 'date-asc':
          return new Date(a.applicationDate) - new Date(b.applicationDate);
        case 'institution':
          return a.institutionName.localeCompare(b.institutionName);
        case 'course':
          return a.courseName.localeCompare(b.courseName);
        case 'status':
          return a.status.localeCompare(b.status);
        case 'decision-desc':
          const dateA = a.decisionDate ? new Date(a.decisionDate) : new Date(0);
          const dateB = b.decisionDate ? new Date(b.decisionDate) : new Date(0);
          return dateB - dateA;
        default:
          return 0;
      }
    });

    setFilteredApplications(filtered);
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
      status: 'all',
      institution: '',
      courseType: '',
      applicationDateFrom: '',
      applicationDateTo: '',
      decisionDateFrom: '',
      decisionDateTo: ''
    });
    setSortBy('date-desc');
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { class: 'bg-warning', label: 'Pending Review', icon: 'fa-clock' },
      under_review: { class: 'bg-info', label: 'Under Review', icon: 'fa-search' },
      admitted: { class: 'bg-success', label: 'Admitted', icon: 'fa-check' },
      confirmed: { class: 'bg-primary', label: 'Confirmed', icon: 'fa-user-check' },
      rejected: { class: 'bg-danger', label: 'Not Admitted', icon: 'fa-times' },
      withdrawn: { class: 'bg-secondary', label: 'Withdrawn', icon: 'fa-undo' }
    };
    
    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span className={`badge ${config.class}`}>
        <i className={`fas ${config.icon} me-1`}></i>
        {config.label}
      </span>
    );
  };

  const getCourseTypeBadge = (type) => {
    const types = {
      undergraduate: { class: 'bg-primary', label: 'Undergraduate' },
      postgraduate: { class: 'bg-success', label: 'Postgraduate' },
      diploma: { class: 'bg-info', label: 'Diploma' },
      certificate: { class: 'bg-warning', label: 'Certificate' }
    };
    const config = types[type] || { class: 'bg-secondary', label: type };
    return <span className={`badge ${config.class}`}>{config.label}</span>;
  };

  const getStatusTimeline = (application) => {
    const steps = [
      { 
        status: 'submitted', 
        label: 'Application Submitted', 
        date: application.applicationDate,
        icon: 'fa-paper-plane'
      },
      { 
        status: 'review', 
        label: 'Under Review', 
        date: application.status !== 'pending' ? application.decisionDate : null,
        icon: 'fa-search'
      },
      { 
        status: 'decision', 
        label: application.status === 'admitted' ? 'Admission Offered' : 
               application.status === 'rejected' ? 'Decision Made' : 
               application.status === 'confirmed' ? 'Admission Confirmed' :
               application.status === 'withdrawn' ? 'Application Withdrawn' : 'Decision Pending',
        date: application.decisionDate || application.confirmedAt || application.withdrawalDate,
        icon: application.status === 'admitted' ? 'fa-trophy' : 
              application.status === 'confirmed' ? 'fa-user-check' :
              application.status === 'rejected' ? 'fa-times' : 
              application.status === 'withdrawn' ? 'fa-undo' : 'fa-clock'
      }
    ];

    return (
      <div className="timeline mt-3">
        {steps.map((step, index) => {
          const isCompleted = application.status !== 'pending' || index < 2;
          const isCurrent = (application.status === 'pending' && index === 1) || 
                           (application.status !== 'pending' && index === 2);
          
          return (
            <div key={step.status} className="timeline-item d-flex align-items-center mb-2">
              <div className={`timeline-marker ${isCompleted ? 'bg-primary' : 'bg-light border'} ${isCurrent ? 'current' : ''}`}>
                {isCompleted && <i className={`fas ${step.icon} text-white`}></i>}
              </div>
              <div className="timeline-content ms-3">
                <small className={`fw-semibold ${isCompleted ? 'text-dark' : 'text-muted'}`}>
                  {step.label}
                </small>
                {step.date && (
                  <small className="text-muted d-block">
                    {new Date(step.date).toLocaleDateString()}
                  </small>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const handleAdmissionSelection = (application) => {
    if (application.status === 'admitted') {
      setSelectedAdmission(application);
      setShowAdmissionModal(true);
    }
  };

  const confirmAdmissionSelection = async () => {
    try {
      setMessage({ type: '', text: '' });
      
      const response = await studentService.selectAdmission({
        selectedApplicationId: selectedAdmission.id
      });

      if (response.success) {
        setMessage({ 
          type: 'success', 
          text: `Admission confirmed for ${selectedAdmission.courseName} at ${selectedAdmission.institutionName}!` 
        });
        
        // Update the application status locally
        setApplications(prev => prev.map(app => 
          app.id === selectedAdmission.id 
            ? { ...app, status: 'confirmed', confirmedAt: new Date() }
            : app.status === 'admitted' 
              ? { ...app, status: 'rejected', rejectionReason: 'Student selected another institution' }
              : app
        ));
        
        setShowAdmissionModal(false);
        setSelectedAdmission(null);
      } else {
        setMessage({ type: 'error', text: response.error || 'Failed to confirm admission' });
      }
    } catch (error) {
      console.error('Admission selection error:', error);
      setMessage({ type: 'error', text: 'Failed to confirm admission selection' });
    }
  };

  const handleWithdrawApplication = async (applicationId) => {
    if (window.confirm('Are you sure you want to withdraw this application?')) {
      try {
        // In a real app, call API to withdraw
        const updatedApplications = applications.map(app => 
          app.id === applicationId 
            ? { ...app, status: 'withdrawn', withdrawalDate: new Date() }
            : app
        );
        setApplications(updatedApplications);
        setMessage({ type: 'success', text: 'Application withdrawn successfully' });
      } catch (error) {
        console.error('Withdraw error:', error);
        setMessage({ type: 'error', text: 'Failed to withdraw application' });
      }
    }
  };

  const getApplicationStats = () => {
    const stats = {
      total: applications.length,
      pending: applications.filter(app => app.status === 'pending').length,
      under_review: applications.filter(app => app.status === 'under_review').length,
      admitted: applications.filter(app => app.status === 'admitted').length,
      confirmed: applications.filter(app => app.status === 'confirmed').length,
      rejected: applications.filter(app => app.status === 'rejected').length,
      withdrawn: applications.filter(app => app.status === 'withdrawn').length
    };
    return stats;
  };

  const activeFilterCount = Object.values(filters).filter(value => 
    value !== '' && value !== null && value !== undefined && value !== 'all'
  ).length;

  const applicationStats = getApplicationStats();
  const admittedApplications = applications.filter(app => app.status === 'admitted');
  const hasMultipleAdmissions = admittedApplications.length > 1;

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
          <h2 className="h4 text-primary mb-1">My Course Applications</h2>
          <p className="text-muted mb-0">
            Track your course applications and admission status
            {filteredApplications.length !== applications.length && (
              <span className="text-primary fw-semibold">
                {' '}({filteredApplications.length} of {applications.length} applications)
              </span>
            )}
          </p>
        </div>
        <div className="badge bg-primary fs-6">
          {applications.length} {applications.length === 1 ? 'Application' : 'Applications'}
        </div>
      </div>

      {/* Message Alert */}
      {message.text && (
        <div className={`alert ${message.type === 'success' ? 'alert-success' : message.type === 'error' ? 'alert-danger' : 'alert-info'} alert-dismissible fade show`} role="alert">
          <div className="d-flex align-items-center">
            <i className={`fas ${message.type === 'success' ? 'fa-check-circle' : message.type === 'error' ? 'fa-exclamation-triangle' : 'fa-info-circle'} me-2`}></i>
            <span>{message.text}</span>
          </div>
          <button type="button" className="btn-close" onClick={() => setMessage({ type: '', text: '' })}></button>
        </div>
      )}

      {/* Multiple Admissions Warning */}
      {hasMultipleAdmissions && (
        <div className="alert alert-warning">
          <div className="d-flex align-items-center">
            <i className="fas fa-exclamation-triangle fa-2x me-3"></i>
            <div>
              <h6 className="alert-heading mb-1">Multiple Admissions Received!</h6>
              <p className="mb-0">
                You have been admitted to {admittedApplications.length} institutions. 
                Please select one institution to confirm your admission. This will automatically 
                decline other offers.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Statistics Cards */}
      <div className="row mb-4">
        <div className="col-md-2 col-6 mb-3">
          <div className="card border-0 bg-primary text-white text-center shadow-sm">
            <div className="card-body py-3">
              <h4 className="mb-0">{applicationStats.total}</h4>
              <small>Total</small>
            </div>
          </div>
        </div>
        <div className="col-md-2 col-6 mb-3">
          <div className="card border-0 bg-success text-white text-center shadow-sm">
            <div className="card-body py-3">
              <h4 className="mb-0">{applicationStats.admitted + applicationStats.confirmed}</h4>
              <small>Admitted</small>
            </div>
          </div>
        </div>
        <div className="col-md-2 col-6 mb-3">
          <div className="card border-0 bg-warning text-dark text-center shadow-sm">
            <div className="card-body py-3">
              <h4 className="mb-0">{applicationStats.pending + applicationStats.under_review}</h4>
              <small>In Review</small>
            </div>
          </div>
        </div>
        <div className="col-md-2 col-6 mb-3">
          <div className="card border-0 bg-info text-white text-center shadow-sm">
            <div className="card-body py-3">
              <h4 className="mb-0">{applicationStats.confirmed}</h4>
              <small>Confirmed</small>
            </div>
          </div>
        </div>
        <div className="col-md-2 col-6 mb-3">
          <div className="card border-0 bg-danger text-white text-center shadow-sm">
            <div className="card-body py-3">
              <h4 className="mb-0">{applicationStats.rejected}</h4>
              <small>Not Admitted</small>
            </div>
          </div>
        </div>
        <div className="col-md-2 col-6 mb-3">
          <div className="card border-0 bg-secondary text-white text-center shadow-sm">
            <div className="card-body py-3">
              <h4 className="mb-0">{applicationStats.withdrawn}</h4>
              <small>Withdrawn</small>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filter Bar */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            {/* Search Input */}
            <div className="col-md-3">
              <SearchFilters.SearchInput
                value={filters.search}
                onChange={(value) => handleFilterChange('search', value)}
                placeholder="Search courses or institutions..."
              />
            </div>

            {/* Status Filter */}
            <div className="col-md-2">
              <SearchFilters.FilterDropdown
                label="Status"
                value={filters.status}
                options={filterOptions.statuses}
                onChange={(value) => handleFilterChange('status', value)}
              />
            </div>

            {/* Institution Filter */}
            <div className="col-md-2">
              <SearchFilters.FilterDropdown
                label="Institution"
                value={filters.institution}
                options={filterOptions.institutions}
                onChange={(value) => handleFilterChange('institution', value)}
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
            <div className="col-md-3">
              <div className="d-flex gap-2 justify-content-end">
                <button
                  className="btn btn-outline-primary btn-sm"
                  onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                >
                  <i className="fas fa-filter me-1"></i>
                  Advanced Filters
                  {activeFilterCount > 0 && (
                    <span className="badge bg-danger ms-1">{activeFilterCount}</span>
                  )}
                </button>
                {activeFilterCount > 0 && (
                  <button
                    className="btn btn-outline-secondary btn-sm"
                    onClick={clearAllFilters}
                  >
                    <i className="fas fa-times me-1"></i>
                    Clear All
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
                
                {/* Date Range Filters */}
                <div className="row mt-3">
                  <div className="col-md-6">
                    <SearchFilters.DateRangeFilter
                      startDate={filters.applicationDateFrom}
                      endDate={filters.applicationDateTo}
                      onStartDateChange={(value) => handleFilterChange('applicationDateFrom', value)}
                      onEndDateChange={(value) => handleFilterChange('applicationDateTo', value)}
                    />
                  </div>
                  <div className="col-md-6">
                    <div className="card border-0 bg-light">
                      <div className="card-body">
                        <h6 className="card-title mb-3">Decision Date Range</h6>
                        <SearchFilters.DateRangeFilter
                          startDate={filters.decisionDateFrom}
                          endDate={filters.decisionDateTo}
                          onStartDateChange={(value) => handleFilterChange('decisionDateFrom', value)}
                          onEndDateChange={(value) => handleFilterChange('decisionDateTo', value)}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Applications List */}
      <div className="row">
        {filteredApplications.length === 0 ? (
          <div className="col-12 text-center py-5">
            <i className="fas fa-file-alt fa-4x text-muted mb-3"></i>
            <h5 className="text-muted">No applications found</h5>
            <p className="text-muted">
              {activeFilterCount > 0 
                ? 'Try adjusting your search criteria or clear some filters.'
                : "You haven't applied for any courses yet."
              }
            </p>
            {activeFilterCount > 0 && (
              <button className="btn btn-primary" onClick={clearAllFilters}>
                Clear All Filters
              </button>
            )}
          </div>
        ) : (
          filteredApplications.map(application => (
            <div key={application.id} className="col-12 mb-4">
              <div className={`card shadow-sm border-0 ${application.status === 'admitted' ? 'border-success' : ''}`}>
                <div className="card-header bg-white border-0">
                  <div className="row align-items-center">
                    <div className="col-md-8">
                      <div className="d-flex align-items-center mb-2">
                        <h5 className="card-title text-primary mb-0 me-3">{application.courseName}</h5>
                        {getCourseTypeBadge(application.courseType)}
                      </div>
                      <div className="d-flex flex-wrap gap-2">
                        <span className="text-muted">
                          <i className="fas fa-university me-1"></i>
                          {application.institutionName}
                        </span>
                        <span className="text-muted">
                          <i className="fas fa-calendar me-1"></i>
                          Applied: {new Date(application.applicationDate).toLocaleDateString()}
                        </span>
                        {application.decisionDate && (
                          <span className="text-muted">
                            <i className="fas fa-gavel me-1"></i>
                            Decided: {new Date(application.decisionDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="col-md-4 text-md-end">
                      {getStatusBadge(application.status)}
                      {application.status === 'admitted' && hasMultipleAdmissions && (
                        <div className="mt-2">
                          <small className="text-warning">
                            <i className="fas fa-exclamation-circle me-1"></i>
                            Action Required
                          </small>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="card-body">
                  <div className="row">
                    <div className="col-md-8">
                      <h6 className="fw-semibold mb-2">Application Progress</h6>
                      {getStatusTimeline(application)}
                      
                      <div className="row mt-3">
                        <div className="col-md-6">
                          <h6 className="fw-semibold mb-2">Course Details</h6>
                          <ul className="list-unstyled small text-muted">
                            <li><i className="fas fa-clock me-2"></i>Duration: {application.courseDetails?.duration}</li>
                            <li><i className="fas fa-graduation-cap me-2"></i>Study Mode: {application.courseDetails?.studyMode}</li>
                            <li><i className="fas fa-list me-2"></i>Requirements: {application.courseDetails?.requirements}</li>
                          </ul>
                        </div>
                        <div className="col-md-6">
                          <h6 className="fw-semibold mb-2">Institution</h6>
                          <ul className="list-unstyled small text-muted">
                            <li><i className="fas fa-map-marker-alt me-2"></i>{application.institution?.location}</li>
                            <li><i className="fas fa-envelope me-2"></i>{application.institution?.contact}</li>
                          </ul>
                        </div>
                      </div>

                      {application.rejectionReason && (
                        <div className="alert alert-danger mt-3">
                          <h6 className="alert-heading mb-2">
                            <i className="fas fa-info-circle me-2"></i>
                            Admission Not Offered
                          </h6>
                          <p className="mb-0 small">{application.rejectionReason}</p>
                        </div>
                      )}

                      {application.admissionOffer && (
                        <div className="alert alert-success mt-3">
                          <h6 className="alert-heading mb-2">
                            <i className="fas fa-trophy me-2"></i>
                            Admission Offer
                          </h6>
                          <p className="mb-1 small">
                            <strong>Acceptance Deadline:</strong> {new Date(application.admissionOffer.deadline).toLocaleDateString()}
                          </p>
                          {application.admissionOffer.conditions && (
                            <p className="mb-0 small">
                              <strong>Conditions:</strong> {application.admissionOffer.conditions}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                    
                    <div className="col-md-4">
                      <div className="d-grid gap-2">
                        {application.status === 'admitted' && (
                          <button 
                            className="btn btn-success btn-sm"
                            onClick={() => handleAdmissionSelection(application)}
                          >
                            <i className="fas fa-check me-2"></i>
                            Confirm Admission
                          </button>
                        )}
                        {(application.status === 'pending' || application.status === 'under_review') && (
                          <button 
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => handleWithdrawApplication(application.id)}
                          >
                            <i className="fas fa-times me-2"></i>
                            Withdraw Application
                          </button>
                        )}
                        {(application.status === 'admitted' || application.status === 'confirmed') && (
                          <button className="btn btn-outline-primary btn-sm">
                            <i className="fas fa-download me-2"></i>
                            Download Offer Letter
                          </button>
                        )}
                        <button className="btn btn-outline-info btn-sm">
                          <i className="fas fa-eye me-2"></i>
                          View Details
                        </button>
                      </div>
                      
                      {application.status === 'confirmed' && (
                        <div className="alert alert-success mt-3">
                          <small>
                            <i className="fas fa-check-circle me-2"></i>
                            <strong>Confirmed!</strong> You have accepted this admission offer.
                          </small>
                        </div>
                      )}

                      {application.status === 'withdrawn' && (
                        <div className="alert alert-secondary mt-3">
                          <small>
                            <i className="fas fa-info-circle me-2"></i>
                            <strong>Withdrawn:</strong> {application.withdrawalReason || 'Application withdrawn by student'}
                          </small>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Admission Selection Modal */}
      {showAdmissionModal && selectedAdmission && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header bg-success text-white">
                <h5 className="modal-title">
                  <i className="fas fa-trophy me-2"></i>
                  Confirm Your Admission
                </h5>
                <button 
                  type="button" 
                  className="btn-close btn-close-white"
                  onClick={() => setShowAdmissionModal(false)}
                ></button>
              </div>
              <div className="modal-body">
                <div className="alert alert-warning">
                  <i className="fas fa-exclamation-triangle me-2"></i>
                  <strong>Important:</strong> Selecting this admission will automatically decline all other admission offers.
                </div>
                
                <h6 className="fw-bold text-primary">{selectedAdmission.courseName}</h6>
                <p className="mb-2">
                  <i className="fas fa-university me-2 text-muted"></i>
                  {selectedAdmission.institutionName}
                </p>
                <p className="mb-2">
                  <i className="fas fa-map-marker-alt me-2 text-muted"></i>
                  {selectedAdmission.institution?.location}
                </p>
                <p className="mb-2">
                  <i className="fas fa-clock me-2 text-muted"></i>
                  Duration: {selectedAdmission.courseDetails?.duration}
                </p>
                <p className="mb-0">
                  <i className="fas fa-graduation-cap me-2 text-muted"></i>
                  Study Mode: {selectedAdmission.courseDetails?.studyMode}
                </p>
                
                {selectedAdmission.admissionOffer && (
                  <div className="mt-3 p-3 bg-light rounded">
                    <h6 className="fw-semibold mb-2">Admission Offer Details:</h6>
                    <p className="mb-1 small">
                      <strong>Acceptance Deadline:</strong> {new Date(selectedAdmission.admissionOffer.deadline).toLocaleDateString()}
                    </p>
                    {selectedAdmission.admissionOffer.conditions && (
                      <p className="mb-0 small">
                        <strong>Conditions:</strong> {selectedAdmission.admissionOffer.conditions}
                      </p>
                    )}
                  </div>
                )}
                
                <div className="mt-3">
                  <small className="text-muted">
                    By confirming, you accept this admission offer and decline all other pending offers.
                    This action cannot be undone.
                  </small>
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowAdmissionModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="button" 
                  className="btn btn-success"
                  onClick={confirmAdmissionSelection}
                >
                  <i className="fas fa-check me-2"></i>
                  Confirm Admission
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .timeline-marker {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .timeline-marker.current {
          border: 2px solid #0d6efd;
          background-color: white !important;
        }
        .timeline-marker.current i {
          color: #0d6efd !important;
        }
      `}</style>
    </div>
  );
};

export default Applications;