import React, { useState, useEffect } from 'react';
import studentService from '../../services/studentService';
import SearchFilters from '../../components/SearchFilters';

const CourseBrowser = () => {
  const [courses, setCourses] = useState([]);
  const [filteredCourses, setFilteredCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Advanced filters state
  const [filters, setFilters] = useState({
    search: '',
    institution: '',
    duration: '',
    studyMode: '',
    minRequirements: '',
    courseType: ''
  });

  const [sortBy, setSortBy] = useState('name');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Filter options
  const filterOptions = {
    institutions: [
      { value: '', label: 'All Institutions' },
      { value: 'National University of Lesotho', label: 'National University of Lesotho' },
      { value: 'Limkokwing University', label: 'Limkokwing University' },
      { value: 'Lesotho College of Education', label: 'Lesotho College of Education' },
      { value: 'Botho University', label: 'Botho University' }
    ],
    durations: [
      { value: '', label: 'Any Duration' },
      { value: '1', label: '1 Year' },
      { value: '2', label: '2 Years' },
      { value: '3', label: '3 Years' },
      { value: '4', label: '4 Years' },
      { value: '5', label: '5+ Years' }
    ],
    studyModes: [
      { value: '', label: 'Any Study Mode' },
      { value: 'Full-time', label: 'Full-time' },
      { value: 'Part-time', label: 'Part-time' },
      { value: 'Distance', label: 'Distance Learning' }
    ],
    courseTypes: [
      { value: '', label: 'All Course Types' },
      { value: 'undergraduate', label: 'Undergraduate' },
      { value: 'postgraduate', label: 'Postgraduate' },
      { value: 'diploma', label: 'Diploma' },
      { value: 'certificate', label: 'Certificate' }
    ],
    sortOptions: [
      { value: 'name', label: 'Course Name (A-Z)' },
      { value: 'name-desc', label: 'Course Name (Z-A)' },
      { value: 'duration', label: 'Duration (Shortest)' },
      { value: 'duration-desc', label: 'Duration (Longest)' },
      { value: 'institution', label: 'Institution (A-Z)' }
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
      key: 'duration',
      type: 'select',
      label: 'Duration',
      options: filterOptions.durations,
      colSize: 6
    },
    {
      key: 'studyMode',
      type: 'select',
      label: 'Study Mode',
      options: filterOptions.studyModes,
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
      key: 'minRequirements',
      type: 'search',
      placeholder: 'Filter by requirements...',
      colSize: 12
    }
  ];

  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    applyFiltersAndSort();
  }, [courses, filters, sortBy]);

  const loadCourses = async () => {
    try {
      setLoading(true);
      const response = await studentService.getCourses();
      console.log('Courses response:', response);
      setCourses(response.courses || []);
    } catch (error) {
      console.error('Failed to load courses:', error);
      setMessage({ type: 'error', text: 'Failed to load courses' });
      // Sample data for demo
      setCourses(getSampleCourses());
    } finally {
      setLoading(false);
    }
  };

  const getSampleCourses = () => {
    return [
      {
        id: 'cs-001',
        name: 'Computer Science',
        code: 'CS101',
        description: 'Bachelor of Science in Computer Science focusing on software development, algorithms, and computer systems.',
        duration: '4 years',
        studyMode: 'Full-time',
        courseType: 'undergraduate',
        requirements: 'Mathematics, English, Science, Computer Studies',
        institution: { name: 'National University of Lesotho', id: 'nu-001', location: 'Roma' },
        status: 'active',
        tuitionFee: 'M25,000 per year',
        intake: 'January, August',
        deadline: '2024-03-15'
      },
      {
        id: 'ba-001',
        name: 'Business Administration',
        code: 'BA201',
        description: 'Bachelor of Business Administration with focus on management, marketing, and entrepreneurship.',
        duration: '3 years',
        studyMode: 'Full-time',
        courseType: 'undergraduate',
        requirements: 'Mathematics, English, Commerce, Economics',
        institution: { name: 'Limkokwing University', id: 'lim-001', location: 'Maseru' },
        status: 'active',
        tuitionFee: 'M22,000 per year',
        intake: 'January, May, September',
        deadline: '2024-04-20'
      },
      {
        id: 'it-001',
        name: 'Information Technology',
        code: 'IT301',
        description: 'Diploma in Information Technology covering networking, database management, and web development.',
        duration: '2 years',
        studyMode: 'Full-time',
        courseType: 'diploma',
        requirements: 'Mathematics, English, Computer Studies',
        institution: { name: 'Lesotho College of Education', id: 'lce-001', location: 'Maseru' },
        status: 'active',
        tuitionFee: 'M18,000 per year',
        intake: 'January, July',
        deadline: '2024-02-28'
      },
      {
        id: 'eng-001',
        name: 'Electrical Engineering',
        code: 'EE401',
        description: 'Bachelor of Engineering in Electrical Engineering with specialization in power systems and electronics.',
        duration: '5 years',
        studyMode: 'Full-time',
        courseType: 'undergraduate',
        requirements: 'Mathematics, Physics, Chemistry, Technical Drawing',
        institution: { name: 'National University of Lesotho', id: 'nu-001', location: 'Roma' },
        status: 'active',
        tuitionFee: 'M28,000 per year',
        intake: 'January',
        deadline: '2024-03-30'
      },
      {
        id: 'acc-001',
        name: 'Accounting',
        code: 'ACC501',
        description: 'Bachelor of Commerce in Accounting preparing students for professional accounting qualifications.',
        duration: '4 years',
        studyMode: 'Part-time',
        courseType: 'undergraduate',
        requirements: 'Mathematics, English, Accounting, Commerce',
        institution: { name: 'Botho University', id: 'botho-001', location: 'Maseru' },
        status: 'active',
        tuitionFee: 'M20,000 per year',
        intake: 'January, August',
        deadline: '2024-04-15'
      },
      {
        id: 'mba-001',
        name: 'Master of Business Administration',
        code: 'MBA601',
        description: 'Postgraduate degree focusing on advanced business management and leadership skills.',
        duration: '2 years',
        studyMode: 'Part-time',
        courseType: 'postgraduate',
        requirements: 'Bachelor degree, 2 years work experience',
        institution: { name: 'Limkokwing University', id: 'lim-001', location: 'Maseru' },
        status: 'active',
        tuitionFee: 'M35,000 per year',
        intake: 'January, September',
        deadline: '2024-05-30'
      }
    ];
  };

  const applyFiltersAndSort = () => {
    let filtered = [...courses];

    // Apply search filter
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      filtered = filtered.filter(course =>
        course.name.toLowerCase().includes(searchTerm) ||
        course.description.toLowerCase().includes(searchTerm) ||
        course.institution.name.toLowerCase().includes(searchTerm) ||
        course.requirements.toLowerCase().includes(searchTerm)
      );
    }

    // Apply institution filter
    if (filters.institution) {
      filtered = filtered.filter(course =>
        course.institution.name === filters.institution
      );
    }

    // Apply duration filter
    if (filters.duration) {
      filtered = filtered.filter(course =>
        course.duration.includes(filters.duration + ' year') ||
        course.duration.includes(filters.duration + ' years')
      );
    }

    // Apply study mode filter
    if (filters.studyMode) {
      filtered = filtered.filter(course => course.studyMode === filters.studyMode);
    }

    // Apply course type filter
    if (filters.courseType) {
      filtered = filtered.filter(course => course.courseType === filters.courseType);
    }

    // Apply requirements filter
    if (filters.minRequirements) {
      const reqTerm = filters.minRequirements.toLowerCase();
      filtered = filtered.filter(course =>
        course.requirements.toLowerCase().includes(reqTerm)
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'name-desc':
          return b.name.localeCompare(a.name);
        case 'duration':
          return extractDuration(a.duration) - extractDuration(b.duration);
        case 'duration-desc':
          return extractDuration(b.duration) - extractDuration(a.duration);
        case 'institution':
          return a.institution.name.localeCompare(b.institution.name);
        default:
          return 0;
      }
    });

    setFilteredCourses(filtered);
  };

  const extractDuration = (durationString) => {
    const match = durationString.match(/(\d+)/);
    return match ? parseInt(match[1]) : 0;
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
      institution: '',
      duration: '',
      studyMode: '',
      minRequirements: '',
      courseType: ''
    });
    setSortBy('name');
  };

  const handleApply = async (courseId, institutionId) => {
    try {
      setApplying(courseId);
      setMessage({ type: '', text: '' });

      const response = await studentService.applyForCourse({
        courseId,
        institutionId
      });

      if (response.success) {
        setMessage({ 
          type: 'success', 
          text: `Application submitted successfully for ${response.application?.courseName || 'the course'}!` 
        });
      } else {
        setMessage({ 
          type: 'error', 
          text: response.error || 'Failed to submit application' 
        });
      }
    } catch (error) {
      console.error('Application error:', error);
      setMessage({ 
        type: 'error', 
        text: 'Failed to submit application. Please try again.' 
      });
    } finally {
      setApplying(null);
    }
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

  const getStudyModeBadge = (mode) => {
    const modes = {
      'Full-time': 'bg-success',
      'Part-time': 'bg-info',
      'Distance': 'bg-secondary'
    };
    return <span className={`badge ${modes[mode] || 'bg-secondary'}`}>{mode}</span>;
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
          <h2 className="h4 text-primary mb-1">Browse Courses</h2>
          <p className="text-muted mb-0">
            Discover courses from higher learning institutions in Lesotho
            {filteredCourses.length !== courses.length && (
              <span className="text-primary fw-semibold">
                {' '}({filteredCourses.length} of {courses.length} courses)
              </span>
            )}
          </p>
        </div>
        <div className="badge bg-primary fs-6">
          {filteredCourses.length} {filteredCourses.length === 1 ? 'Course' : 'Courses'}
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

      {/* Search and Filter Bar */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            {/* Search Input */}
            <div className="col-md-4">
              <SearchFilters.SearchInput
                value={filters.search}
                onChange={(value) => handleFilterChange('search', value)}
                placeholder="Search courses, institutions, or requirements..."
              />
            </div>

            {/* Quick Filters */}
            <div className="col-md-3">
              <SearchFilters.FilterDropdown
                label="Institution"
                value={filters.institution}
                options={filterOptions.institutions}
                onChange={(value) => handleFilterChange('institution', value)}
              />
            </div>

            <div className="col-md-2">
              <SearchFilters.FilterDropdown
                label="Duration"
                value={filters.duration}
                options={filterOptions.durations}
                onChange={(value) => handleFilterChange('duration', value)}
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

      {/* Courses Grid */}
      <div className="row">
        {filteredCourses.length === 0 ? (
          <div className="col-12 text-center py-5">
            <i className="fas fa-search fa-4x text-muted mb-3"></i>
            <h5 className="text-muted">No courses found</h5>
            <p className="text-muted">
              {activeFilterCount > 0 
                ? 'Try adjusting your search criteria or clear some filters.'
                : 'No courses available at the moment.'
              }
            </p>
            {activeFilterCount > 0 && (
              <button className="btn btn-primary" onClick={clearAllFilters}>
                Clear All Filters
              </button>
            )}
          </div>
        ) : (
          filteredCourses.map(course => (
            <div key={course.id} className="col-lg-6 col-xl-4 mb-4">
              <div className="card h-100 shadow-sm border-0 course-card">
                <div className="card-header bg-white border-0 pb-0">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <div>
                      {getCourseTypeBadge(course.courseType)}
                      <span className="badge bg-light text-dark ms-2">
                        {getStudyModeBadge(course.studyMode)}
                      </span>
                    </div>
                    <small className="text-muted">{course.code}</small>
                  </div>
                  <h5 className="card-title text-primary mb-1">{course.name}</h5>
                  <h6 className="card-subtitle text-muted">
                    <i className="fas fa-university me-1"></i>
                    {course.institution.name}
                  </h6>
                </div>
                
                <div className="card-body">
                  <p className="card-text small text-muted mb-3">
                    {course.description}
                  </p>

                  <div className="course-details mb-3">
                    <div className="row small text-muted">
                      <div className="col-6">
                        <i className="fas fa-clock me-1"></i>
                        {course.duration}
                      </div>
                      <div className="col-6">
                        <i className="fas fa-money-bill-wave me-1"></i>
                        {course.tuitionFee}
                      </div>
                      <div className="col-6">
                        <i className="fas fa-calendar me-1"></i>
                        Intake: {course.intake}
                      </div>
                      <div className="col-6">
                        <i className="fas fa-map-marker-alt me-1"></i>
                        {course.institution.location}
                      </div>
                    </div>
                  </div>

                  {course.requirements && (
                    <div className="mb-3">
                      <h6 className="small fw-semibold mb-2">Entry Requirements:</h6>
                      <p className="small text-muted mb-0">{course.requirements}</p>
                    </div>
                  )}

                  {course.deadline && (
                    <div className="alert alert-warning small mb-3">
                      <i className="fas fa-exclamation-triangle me-1"></i>
                      Application deadline: {new Date(course.deadline).toLocaleDateString()}
                    </div>
                  )}

                  <div className="mt-auto">
                    <div className="d-grid">
                      <button
                        className="btn btn-primary"
                        onClick={() => handleApply(course.id, course.institution.id)}
                        disabled={applying === course.id}
                      >
                        {applying === course.id ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                            Applying...
                          </>
                        ) : (
                          <>
                            <i className="fas fa-paper-plane me-2"></i>
                            Apply Now
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Search Tips */}
      <div className="row mt-4">
        <div className="col-12">
          <div className="alert alert-info">
            <h6 className="alert-heading">
              <i className="fas fa-lightbulb me-2"></i>
              Search Tips
            </h6>
            <div className="row">
              <div className="col-md-6">
                <ul className="mb-2 small">
                  <li>Use the search bar to find courses by name, institution, or requirements</li>
                  <li>Filter by institution to see courses from specific universities</li>
                  <li>Use duration filter to find courses of specific length</li>
                </ul>
              </div>
              <div className="col-md-6">
                <ul className="mb-0 small">
                  <li>Check study mode for full-time, part-time, or distance learning options</li>
                  <li>Look at entry requirements to ensure you qualify</li>
                  <li>Note application deadlines for each course</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourseBrowser;