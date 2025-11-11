import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, getDocs, doc, getDoc, addDoc, query, where } from 'firebase/firestore';

const CourseBrowser = () => {
  const [courses, setCourses] = useState([]);
  const [filteredCourses, setFilteredCourses] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [showApplication, setShowApplication] = useState(false);
  const [filters, setFilters] = useState({
    institution: '',
    faculty: '',
    level: '',
    search: ''
  });

  useEffect(() => {
    loadCoursesAndInstitutions();
  }, []);

  useEffect(() => {
    filterCourses();
  }, [courses, filters]);

  const loadCoursesAndInstitutions = async () => {
    setLoading(true);
    try {
      // Load institutions first
      const institutionsSnapshot = await getDocs(collection(db, 'institutions'));
      const institutionsData = institutionsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setInstitutions(institutionsData);

      // Load courses with proper institution and faculty data
      const coursesSnapshot = await getDocs(collection(db, 'courses'));
      const coursesData = await Promise.all(
        coursesSnapshot.docs.map(async (doc) => {
          const courseData = doc.data();
          let institutionData = {};
          let facultyData = {};

          // Get institution details
          if (courseData.institutionId) {
            const institutionDoc = await getDoc(doc(db, 'institutions', courseData.institutionId));
            if (institutionDoc.exists()) {
              institutionData = institutionDoc.data();
            }
          }

          // Get faculty details
          if (courseData.facultyId) {
            const facultyDoc = await getDoc(doc(db, 'faculties', courseData.facultyId));
            if (facultyDoc.exists()) {
              facultyData = facultyDoc.data();
            }
          }

          return {
            id: doc.id,
            ...courseData,
            institutionName: institutionData.name || 'Institution not found',
            facultyName: facultyData.name || 'Faculty not found',
            institutionStatus: institutionData.status || 'unknown'
          };
        })
      );

      // Only show courses from approved institutions
      const approvedCourses = coursesData.filter(course => 
        course.institutionStatus === 'approved' && course.status === 'active'
      );

      setCourses(approvedCourses);
      setFilteredCourses(approvedCourses);

    } catch (error) {
      console.error('Error loading courses:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterCourses = () => {
    let filtered = courses;

    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      filtered = filtered.filter(course =>
        course.name.toLowerCase().includes(searchTerm) ||
        course.description.toLowerCase().includes(searchTerm) ||
        course.institutionName.toLowerCase().includes(searchTerm)
      );
    }

    if (filters.institution) {
      filtered = filtered.filter(course => course.institutionName === filters.institution);
    }

    if (filters.faculty) {
      filtered = filtered.filter(course => course.facultyName === filters.faculty);
    }

    if (filters.level) {
      filtered = filtered.filter(course => course.level === filters.level);
    }

    setFilteredCourses(filtered);
  };

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const resetFilters = () => {
    setFilters({
      institution: '',
      faculty: '',
      level: '',
      search: ''
    });
  };

  const checkStudentQualification = async (course) => {
    try {
      const currentUser = JSON.parse(localStorage.getItem('currentUser'));
      if (!currentUser) return false;

      const studentDoc = await getDoc(doc(db, 'students', currentUser.uid));
      if (!studentDoc.exists()) return false;

      const studentData = studentDoc.data();
      
      // Check if student meets minimum requirements
      if (course.requirements) {
        // Check academic level
        if (course.requirements.minLevel && studentData.education?.level !== course.requirements.minLevel) {
          return false;
        }

        // Check minimum GPA
        if (course.requirements.minGPA && studentData.gpa < course.requirements.minGPA) {
          return false;
        }

        // Check required subjects
        if (course.requirements.requiredSubjects && studentData.subjects) {
          const hasRequiredSubjects = course.requirements.requiredSubjects.every(subject =>
            studentData.subjects.includes(subject)
          );
          if (!hasRequiredSubjects) return false;
        }
      }

      return true;
    } catch (error) {
      console.error('Error checking qualification:', error);
      return false;
    }
  };

  const handleApplyForCourse = async (course) => {
    const isQualified = await checkStudentQualification(course);
    
    if (!isQualified) {
      alert('You do not meet the requirements for this course. Please check the course requirements and your qualifications.');
      return;
    }

    setSelectedCourse(course);
    setShowApplication(true);
  };

  const getInstitutionNames = () => {
    return [...new Set(courses.map(course => course.institutionName))];
  };

  const getFacultyNames = () => {
    return [...new Set(courses.map(course => course.facultyName))];
  };

  const getLevels = () => {
    return [...new Set(courses.map(course => course.level))];
  };

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white border-0">
        <h5 className="mb-0">Browse Courses</h5>
        <small className="text-muted">Discover available courses from higher learning institutions</small>
      </div>

      <div className="card-body">
        {/* Search and Filters */}
        <div className="row mb-4">
          <div className="col-md-3 mb-2">
            <label className="form-label">Search Courses</label>
            <input
              type="text"
              className="form-control"
              placeholder="Search by course name or description..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
          <div className="col-md-3 mb-2">
            <label className="form-label">Institution</label>
            <select
              className="form-control"
              value={filters.institution}
              onChange={(e) => handleFilterChange('institution', e.target.value)}
            >
              <option value="">All Institutions</option>
              {getInstitutionNames().map(institution => (
                <option key={institution} value={institution}>{institution}</option>
              ))}
            </select>
          </div>
          <div className="col-md-3 mb-2">
            <label className="form-label">Faculty</label>
            <select
              className="form-control"
              value={filters.faculty}
              onChange={(e) => handleFilterChange('faculty', e.target.value)}
            >
              <option value="">All Faculties</option>
              {getFacultyNames().map(faculty => (
                <option key={faculty} value={faculty}>{faculty}</option>
              ))}
            </select>
          </div>
          <div className="col-md-2 mb-2">
            <label className="form-label">Level</label>
            <select
              className="form-control"
              value={filters.level}
              onChange={(e) => handleFilterChange('level', e.target.value)}
            >
              <option value="">All Levels</option>
              {getLevels().map(level => (
                <option key={level} value={level}>{level}</option>
              ))}
            </select>
          </div>
          <div className="col-md-1 mb-2 d-flex align-items-end">
            <button className="btn btn-outline-secondary w-100" onClick={resetFilters}>
              Clear
            </button>
          </div>
        </div>

        {/* Results Summary */}
        {!loading && (
          <div className="alert alert-info mb-3">
            Found {filteredCourses.length} course(s) matching your criteria
          </div>
        )}

        {/* Courses List */}
        {loading ? (
          <div className="text-center py-4">
            <div className="spinner-border text-primary"></div>
            <p className="mt-2">Loading available courses...</p>
          </div>
        ) : (
          <div className="row">
            {filteredCourses.map(course => (
              <div key={course.id} className="col-md-6 mb-3">
                <div className="card h-100">
                  <div className="card-body">
                    <h6 className="card-title text-primary">{course.name}</h6>
                    
                    <p className="card-text mb-1">
                      <strong>Institution:</strong> {course.institutionName}
                    </p>
                    <p className="card-text mb-1">
                      <strong>Faculty:</strong> {course.facultyName}
                    </p>
                    <p className="card-text mb-1">
                      <strong>Level:</strong> 
                      <span className="badge bg-info ms-1">
                        {course.level}
                      </span>
                    </p>
                    <p className="card-text mb-1">
                      <strong>Duration:</strong> {course.duration}
                    </p>
                    {course.requirements?.minGPA && (
                      <p className="card-text mb-2">
                        <strong>Minimum GPA:</strong> {course.requirements.minGPA}
                      </p>
                    )}

                    <p className="card-text small text-muted mb-3">
                      {course.description.length > 150 
                        ? `${course.description.substring(0, 150)}...` 
                        : course.description
                      }
                    </p>

                    <div className="d-flex justify-content-between align-items-center">
                      <span className="badge bg-success">Open for Applications</span>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => handleApplyForCourse(course)}
                      >
                        Apply Now
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && filteredCourses.length === 0 && courses.length > 0 && (
          <div className="text-center py-4 text-muted">
            <p>No courses found matching your current filters</p>
            <button className="btn btn-primary" onClick={resetFilters}>
              Show All Courses
            </button>
          </div>
        )}

        {!loading && courses.length === 0 && (
          <div className="text-center py-4 text-muted">
            <p>No courses available at the moment</p>
            <small>Courses will appear here once institutions add them to the system</small>
          </div>
        )}
      </div>

      {/* Course Application Modal would go here */}
    </div>
  );
};

export default CourseBrowser;