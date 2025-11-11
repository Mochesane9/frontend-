import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, addDoc, getDocs } from 'firebase/firestore';

const AddFacultyForm = ({ onFacultyAdded }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    institutionId: '',
    dean: '',
    email: '',
    phone: ''
  });
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadInstitutions();
  }, []);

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
      if (!formData.name || !formData.institutionId) {
        throw new Error('Faculty name and institution are required');
      }

      // Add faculty to Firestore
      const docRef = await addDoc(collection(db, 'faculties'), {
        ...formData,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      setMessage('Faculty added successfully!');
      setFormData({
        name: '',
        description: '',
        institutionId: '',
        dean: '',
        email: '',
        phone: ''
      });

      // Notify parent component
      if (onFacultyAdded) {
        onFacultyAdded();
      }

    } catch (error) {
      console.error('Error adding faculty:', error);
      setMessage('Error adding faculty: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <h5 className="card-title mb-0">Add New Faculty</h5>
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
              <label className="form-label">Faculty Name *</label>
              <input
                type="text"
                className="form-control"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                placeholder="e.g., Faculty of Science and Technology"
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
              placeholder="Brief description of the faculty..."
            />
          </div>

          <div className="row">
            <div className="col-md-4 mb-3">
              <label className="form-label">Dean Name</label>
              <input
                type="text"
                className="form-control"
                name="dean"
                value={formData.dean}
                onChange={handleChange}
                placeholder="e.g., Dr. Lebohang Tsita"
              />
            </div>

            <div className="col-md-4 mb-3">
              <label className="form-label">Faculty Email</label>
              <input
                type="email"
                className="form-control"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="e.g., science@university.ls"
              />
            </div>

            <div className="col-md-4 mb-3">
              <label className="form-label">Faculty Phone</label>
              <input
                type="tel"
                className="form-control"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="e.g., +266 1234 5678"
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
          >
            {loading ? 'Adding Faculty...' : 'Add Faculty'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddFacultyForm;