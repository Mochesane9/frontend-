import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, getDocs, doc, updateDoc, query, where, orderBy } from 'firebase/firestore';

const AdmissionsManagement = () => {
  const [admissions, setAdmissions] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [courses, setCourses] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedInstitution, setSelectedInstitution] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load institutions
      const institutionsSnapshot = await getDocs(collection(db, 'institutions'));
      const institutionsData = institutionsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setInstitutions(institutionsData);

      // Load courses
      const coursesSnapshot = await getDocs(collection(db, 'courses'));
      const coursesData = coursesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setCourses(coursesData);

      // Load students with applications
      const studentsSnapshot = await getDocs(collection(db, 'students'));
      const studentsData = studentsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setStudents(studentsData);

      // Process admissions data from student applications
      const admissionsData = [];
      studentsData.forEach(student => {
        if (student.applications && student.applications.length > 0) {
          student.applications.forEach(application => {
            admissionsData.push({
              id: `${student.id}_${application.courseId}`,
              studentId: student.id,
              studentName: student.fullName || student.email,
              studentEmail: student.email,
              institutionId: application.institutionId,
              courseId: application.courseId,
              status: application.status || 'pending',
              appliedAt: application.appliedAt,
              ...application
            });
          });
        }
      });

      setAdmissions(admissionsData);

    } catch (error) {
      console.error('Error loading admissions data:', error);
      setMessage('Error loading admissions data');
    } finally {
      setLoading(false);
    }
  };

  const getInstitutionName = (institutionId) => {
    const institution = institutions.find(inst => inst.id === institutionId);
    return institution ? institution.name : 'Unknown Institution';
  };

  const getCourseName = (courseId) => {
    const course = courses.find(c => c.id === courseId);
    return course ? course.name : 'Unknown Course';
  };

  const handleStatusUpdate = async (admissionId, newStatus) => {
    try {
      // Find the admission
      const admission = admissions.find(a => a.id === admissionId);
      if (!admission) return;

      // Update student's application status
      const studentRef = doc(db, 'students', admission.studentId);
      const student = students.find(s => s.id === admission.studentId);
      
      if (student && student.applications) {
        const updatedApplications = student.applications.map(app => 
          app.courseId === admission.courseId ? { ...app, status: newStatus } : app
        );

        await updateDoc(studentRef, {
          applications: updatedApplications,
          updatedAt: new Date()
        });

        setMessage(`Application status updated to ${newStatus}`);
        loadData(); // Reload data
      }
    } catch (error) {
      console.error('Error updating admission status:', error);
      setMessage('Error updating admission status');
    }
  };

  const publishAdmissions = async (institutionId, courseId, status) => {
    try {
      // Update all applications for the specified institution and course
      const updates = [];
      
      students.forEach(student => {
        if (student.applications) {
          student.applications.forEach(async (application) => {
            if (application.institutionId === institutionId && 
                application.courseId === courseId && 
                application.status === 'pending') {
              
              const studentRef = doc(db, 'students', student.id);
              const updatedApplications = student.applications.map(app => 
                app.courseId === courseId ? { ...app, status: status } : app
              );

              updates.push(
                updateDoc(studentRef, {
                  applications: updatedApplications,
                  updatedAt: new Date()
                })
              );
            }
          });
        }
      });

      await Promise.all(updates);
      setMessage(`Admissions published for selected criteria. Status: ${status}`);
      loadData();
    } catch (error) {
      console.error('Error publishing admissions:', error);
      setMessage('Error publishing admissions');
    }
  };

  const filteredAdmissions = admissions.filter(admission => {
    const matchesInstitution = !selectedInstitution || admission.institutionId === selectedInstitution;
    const matchesCourse = !selectedCourse || admission.courseId === selectedCourse;
    const matchesStatus = selectedStatus === 'all' || admission.status === selectedStatus;
    
    return matchesInstitution && matchesCourse && matchesStatus;
  });

  const getStatusBadge = (status) => {
    const statusConfig = {
      admitted: 'bg-success',
      rejected: 'bg-danger',
      pending: 'bg-warning text-dark',
      waitlisted: 'bg-info'
    };
    const config = statusConfig[status] || 'bg-secondary';
    return <span className={`badge ${config}`}>{status}</span>;
  };

  if (loading) {
    return <div className="text-center">Loading admissions data...</div>;
  }

  return (
    <div className="card">
      <div className="card-header">
        <h5 className="card-title mb-0">Admissions Management</h5>
      </div>
      <div className="card-body">
        {message && (
          <div className={`alert ${message.includes('Error') ? 'alert-danger' : 'alert-success'}`}>
            {message}
          </div>
        )}

        {/* Filters */}
        <div className="row mb-4">
          <div className="col-md-3">
            <label className="form-label">Institution</label>
            <select
              className="form-select"
              value={selectedInstitution}
              onChange={(e) => setSelectedInstitution(e.target.value)}
            >
              <option value="">All Institutions</option>
              {institutions.map(institution => (
                <option key={institution.id} value={institution.id}>
                  {institution.name}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label">Course</label>
            <select
              className="form-select"
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
            >
              <option value="">All Courses</option>
              {courses.map(course => (
                <option key={course.id} value={course.id}>
                  {course.name}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="admitted">Admitted</option>
              <option value="rejected">Rejected</option>
              <option value="waitlisted">Waitlisted</option>
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label">Quick Actions</label>
            <div className="btn-group w-100">
              <button
                className="btn btn-success btn-sm"
                onClick={() => publishAdmissions(selectedInstitution, selectedCourse, 'admitted')}
                disabled={!selectedInstitution || !selectedCourse}
              >
                Admit All
              </button>
              <button
                className="btn btn-danger btn-sm"
                onClick={() => publishAdmissions(selectedInstitution, selectedCourse, 'rejected')}
                disabled={!selectedInstitution || !selectedCourse}
              >
                Reject All
              </button>
            </div>
          </div>
        </div>

        {/* Admissions List */}
        <div className="table-responsive">
          <table className="table table-striped">
            <thead>
              <tr>
                <th>Student</th>
                <th>Institution</th>
                <th>Course</th>
                <th>Applied Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAdmissions.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center text-muted py-4">
                    No admissions found matching your criteria
                  </td>
                </tr>
              ) : (
                filteredAdmissions.map(admission => (
                  <tr key={admission.id}>
                    <td>
                      <strong>{admission.studentName}</strong>
                      <div>
                        <small className="text-muted">{admission.studentEmail}</small>
                      </div>
                    </td>
                    <td>{getInstitutionName(admission.institutionId)}</td>
                    <td>{getCourseName(admission.courseId)}</td>
                    <td>
                      {admission.appliedAt ? new Date(admission.appliedAt.toDate()).toLocaleDateString() : 'N/A'}
                    </td>
                    <td>
                      {getStatusBadge(admission.status)}
                    </td>
                    <td>
                      <div className="btn-group">
                        <button
                          className="btn btn-success btn-sm me-1"
                          onClick={() => handleStatusUpdate(admission.id, 'admitted')}
                          disabled={admission.status === 'admitted'}
                        >
                          Admit
                        </button>
                        <button
                          className="btn btn-danger btn-sm me-1"
                          onClick={() => handleStatusUpdate(admission.id, 'rejected')}
                          disabled={admission.status === 'rejected'}
                        >
                          Reject
                        </button>
                        <button
                          className="btn btn-info btn-sm"
                          onClick={() => handleStatusUpdate(admission.id, 'waitlisted')}
                          disabled={admission.status === 'waitlisted'}
                        >
                          Waitlist
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Statistics */}
        <div className="row mt-4">
          <div className="col-md-3">
            <div className="card bg-primary text-white">
              <div className="card-body text-center">
                <h4>{admissions.length}</h4>
                <small>Total Applications</small>
              </div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="card bg-success text-white">
              <div className="card-body text-center">
                <h4>{admissions.filter(a => a.status === 'admitted').length}</h4>
                <small>Admitted</small>
              </div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="card bg-warning text-dark">
              <div className="card-body text-center">
                <h4>{admissions.filter(a => a.status === 'pending').length}</h4>
                <small>Pending</small>
              </div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="card bg-danger text-white">
              <div className="card-body text-center">
                <h4>{admissions.filter(a => a.status === 'rejected').length}</h4>
                <small>Rejected</small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdmissionsManagement;