import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, addDoc, getDocs, query, where } from 'firebase/firestore';

const AddCourseForm = ({ onCourseAdded }) => {
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    duration: '4',
    level: 'undergraduate',
    facultyId: '',
    institutionId: '',
    requirements: '',
    careerOpportunities: '',
    tuitionFee: '',
    intake: 'January'
  });
  const [institutions, setInstitutions] = useState([]);
  const [faculties, setFaculties] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadInstitutions();
  }, []);

  useEffect(() => {
    if (formData.institutionId) {
      loadFaculties(formData.institutionId);
    } else {
      setFaculties([]);
    }
  }, [formData.institutionId]);

  const loadInstitutions = async () => {
    try {
      const institutionsSnapshot = await getDocs(collection(db, 'institutions'));
      const institutionsData = institutionsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setInstitutions(institutionsData);
    } catch (error) {
      console.error('Error loading institutions:', error);
      setMessage('Error loading institutions');
    }
  };

  const loadFaculties = async (institutionId) => {
    try {
      const facultiesQuery = query(
        collection(db, 'faculties'), 
        where('institutionId', '==', institutionId)
      );
      const facultiesSnapshot = await getDocs(facultiesQuery);
      const facultiesData = facultiesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setFaculties(facultiesData);
    } catch (error) {
      console.error('Error loading faculties:', error);
      setMessage('Error loading faculties');
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      if (!formData.name || !formData.code || !formData.facultyId) {
        throw new Error('Course name, code, and faculty are required');
      }

      // Get faculty and institution details
      const selectedFaculty = faculties.find(f => f.id === formData.facultyId);
      const selectedInstitution = institutions.find(i => i.id === formData.institutionId);

      // Add course to Firestore
      const docRef = await addDoc(collection(db, 'courses'), {
        ...formData,
        facultyName: selectedFaculty?.name || '',
        institutionName: selectedInstitution?.name || '',
        createdAt: new Date(),
        updatedAt: new Date()
      });

      setMessage('Course added successfully!');
      setFormData({
        name: '',
        code: '',
        description: '',
        duration: '4',
        level: 'undergraduate',
        facultyId: '',
        institutionId: '',
        requirements: '',
        careerOpportunities: '',
        tuitionFee: '',
        intake: 'January'
      });

      // Notify parent component
      if (onCourseAdded) {
        onCourseAdded();
      }

    } catch (error) {
      console.error('Error adding course:', error);
      setMessage('Error adding course: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <h5 className="card-title mb-0">Add New Course</h5>
      </div>
      <div className="card-body">
        {message && (
          <div className={`alert ${message.includes('Error') ? 'alert-danger' : 'alert-success'}`}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="row">
            <div className="col-md-6 mb-3">
              <label className="form-label">Institution *</label>
              <select
                className="form-select"
                name="institutionId"
                value={formData.institutionId}
                onChange={handleChange}
                required
              >
                <option value="">Select Institution</option>
                {institutions.map(institution => (
                  <option key={institution.id} value={institution.id}>
                    {institution.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-6 mb-3">
              <label className="form-label">Faculty *</label>
              <select
                className="form-select"
                name="facultyId"
                value={formData.facultyId}
                onChange={handleChange}
                required
                disabled={!formData.institutionId}
              >
                <option value="">Select Faculty</option>
                {faculties.map(faculty => (
                  <option key={faculty.id} value={faculty.id}>
                    {faculty.name}
                  </option>
                ))}
              </select>
              {!formData.institutionId && (
                <div className="form-text">Please select an institution first</div>
              )}
            </div>
          </div>

          <div className="row">
            <div className="col-md-6 mb-3">
              <label className="form-label">Course Name *</label>
              <input
                type="text"
                className="form-control"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                placeholder="e.g., Bachelor of Science in Computer Science"
              />
            </div>

            <div className="col-md-6 mb-3">
              <label className="form-label">Course Code *</label>
              <input
                type="text"
                className="form-control"
                name="code"
                value={formData.code}
                onChange={handleChange}
                required
                placeholder="e.g., BSC-CS"
              />
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label">Description</label>
            <textarea
              className="form-control"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="3"
              placeholder="Course description and overview..."
            />
          </div>

          <div className="row">
            <div className="col-md-4 mb-3">
              <label className="form-label">Duration (Years) *</label>
              <select
                className="form-select"
                name="duration"
                value={formData.duration}
                onChange={handleChange}
                required
              >
                <option value="1">1 Year</option>
                <option value="2">2 Years</option>
                <option value="3">3 Years</option>
                <option value="4">4 Years</option>
                <option value="5">5 Years</option>
              </select>
            </div>

            <div className="col-md-4 mb-3">
              <label className="form-label">Level *</label>
              <select
                className="form-select"
                name="level"
                value={formData.level}
                onChange={handleChange}
                required
              >
                <option value="certificate">Certificate</option>
                <option value="diploma">Diploma</option>
                <option value="undergraduate">Undergraduate</option>
                <option value="postgraduate">Postgraduate</option>
                <option value="masters">Masters</option>
                <option value="phd">PhD</option>
              </select>
            </div>

            <div className="col-md-4 mb-3">
              <label className="form-label">Intake Period</label>
              <select
                className="form-select"
                name="intake"
                value={formData.intake}
                onChange={handleChange}
              >
                <option value="January">January</option>
                <option value="May">May</option>
                <option value="September">September</option>
                <option value="Rolling">Rolling Admission</option>
              </select>
            </div>
          </div>

          <div className="row">
            <div className="col-md-6 mb-3">
              <label className="form-label">Tuition Fee (M)</label>
              <input
                type="text"
                className="form-control"
                name="tuitionFee"
                value={formData.tuitionFee}
                onChange={handleChange}
                placeholder="e.g., 15,000 per year"
              />
            </div>

            <div className="col-md-6 mb-3">
              <label className="form-label">Entry Requirements</label>
              <input
                type="text"
                className="form-control"
                name="requirements"
                value={formData.requirements}
                onChange={handleChange}
                placeholder="e.g., LGCSE with 5 credits including Mathematics"
              />
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label">Career Opportunities</label>
            <textarea
              className="form-control"
              name="careerOpportunities"
              value={formData.careerOpportunities}
              onChange={handleChange}
              rows="2"
              placeholder="Potential career paths after graduation..."
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
          >
            {loading ? 'Adding Course...' : 'Add Course'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddCourseForm;