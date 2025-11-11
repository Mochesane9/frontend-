import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';

const CoursesList = ({ refresh }) => {
  const [courses, setCourses] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [faculties, setFaculties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadData();
  }, [refresh]);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load institutions and faculties for display
      const institutionsSnapshot = await getDocs(collection(db, 'institutions'));
      const institutionsData = institutionsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setInstitutions(institutionsData);

      const facultiesSnapshot = await getDocs(collection(db, 'faculties'));
      const facultiesData = facultiesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setFaculties(facultiesData);

      // Load courses
      const coursesSnapshot = await getDocs(collection(db, 'courses'));
      const coursesData = [];
      coursesSnapshot.forEach((doc) => {
        coursesData.push({ id: doc.id, ...doc.data() });
      });
      setCourses(coursesData);
    } catch (error) {
      console.error('Error loading data:', error);
      setMessage('Error loading courses');
    } finally {
      setLoading(false);
    }
  };

  const getInstitutionName = (institutionId) => {
    const institution = institutions.find(inst => inst.id === institutionId);
    return institution ? institution.name : 'Unknown Institution';
  };

  const getFacultyName = (facultyId) => {
    const faculty = faculties.find(f => f.id === facultyId);
    return faculty ? faculty.name : 'Unknown Faculty';
  };

  const handleEdit = (course) => {
    setEditingId(course.id);
    setEditForm(course);
  };

  const handleEditChange = (e) => {
    setEditForm({
      ...editForm,
      [e.target.name]: e.target.value
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      const courseRef = doc(db, 'courses', editingId);
      await updateDoc(courseRef, {
        ...editForm,
        updatedAt: new Date()
      });
      
      setMessage('Course updated successfully!');
      setEditingId(null);
      loadData();
    } catch (error) {
      console.error('Error updating course:', error);
      setMessage('Error updating course');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this course?')) {
      try {
        await deleteDoc(doc(db, 'courses', id));
        setMessage('Course deleted successfully!');
        loadData();
      } catch (error) {
        console.error('Error deleting course:', error);
        setMessage('Error deleting course');
      }
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({});
  };

  if (loading) {
    return <div className="text-center">Loading courses...</div>;
  }

  return (
    <div className="card">
      <div className="card-header d-flex justify-content-between align-items-center">
        <h5 className="card-title mb-0">Manage Courses</h5>
        <span className="badge bg-primary">{courses.length} courses</span>
      </div>
      <div className="card-body">
        {message && (
          <div className={`alert ${message.includes('Error') ? 'alert-danger' : 'alert-success'}`}>
            {message}
          </div>
        )}

        {courses.length === 0 ? (
          <div className="text-center text-muted py-4">
            <p>No courses found.</p>
            <p>Add your first course using the form above.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-striped">
              <thead>
                <tr>
                  <th>Course Code</th>
                  <th>Course Name</th>
                  <th>Institution</th>
                  <th>Faculty</th>
                  <th>Level</th>
                  <th>Duration</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {courses.map((course) => (
                  <tr key={course.id}>
                    {editingId === course.id ? (
                      <>
                        <td>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            name="code"
                            value={editForm.code || ''}
                            onChange={handleEditChange}
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            name="name"
                            value={editForm.name || ''}
                            onChange={handleEditChange}
                          />
                        </td>
                        <td>
                          <select
                            className="form-select form-select-sm"
                            name="institutionId"
                            value={editForm.institutionId || ''}
                            onChange={handleEditChange}
                          >
                            {institutions.map(institution => (
                              <option key={institution.id} value={institution.id}>
                                {institution.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <select
                            className="form-select form-select-sm"
                            name="facultyId"
                            value={editForm.facultyId || ''}
                            onChange={handleEditChange}
                          >
                            {faculties.filter(f => f.institutionId === editForm.institutionId).map(faculty => (
                              <option key={faculty.id} value={faculty.id}>
                                {faculty.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <select
                            className="form-select form-select-sm"
                            name="level"
                            value={editForm.level || ''}
                            onChange={handleEditChange}
                          >
                            <option value="certificate">Certificate</option>
                            <option value="diploma">Diploma</option>
                            <option value="undergraduate">Undergraduate</option>
                            <option value="postgraduate">Postgraduate</option>
                            <option value="masters">Masters</option>
                            <option value="phd">PhD</option>
                          </select>
                        </td>
                        <td>
                          <select
                            className="form-select form-select-sm"
                            name="duration"
                            value={editForm.duration || ''}
                            onChange={handleEditChange}
                          >
                            <option value="1">1 Year</option>
                            <option value="2">2 Years</option>
                            <option value="3">3 Years</option>
                            <option value="4">4 Years</option>
                            <option value="5">5 Years</option>
                          </select>
                        </td>
                        <td>
                          <button
                            className="btn btn-success btn-sm me-1"
                            onClick={handleUpdate}
                          >
                            Save
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={cancelEdit}
                          >
                            Cancel
                          </button>
                        </td>
                      </>
                    ) : (
                      <>
                        <td>
                          <strong>{course.code}</strong>
                        </td>
                        <td>
                          <strong>{course.name}</strong>
                          {course.description && (
                            <div>
                              <small className="text-muted">{course.description.substring(0, 50)}...</small>
                            </div>
                          )}
                        </td>
                        <td>{getInstitutionName(course.institutionId)}</td>
                        <td>{getFacultyName(course.facultyId)}</td>
                        <td>
                          <span className="badge bg-info text-capitalize">
                            {course.level}
                          </span>
                        </td>
                        <td>{course.duration} years</td>
                        <td>
                          <button
                            className="btn btn-primary btn-sm me-1"
                            onClick={() => handleEdit(course)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(course.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default CoursesList;