import React, { useState } from 'react';
import { db } from '../../services/firebase';
import { collection, addDoc } from 'firebase/firestore';

const AddInstitutionForm = ({ onInstitutionAdded }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    website: '',
    description: '',
    type: 'university'
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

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
      // Add institution to Firestore
      const docRef = await addDoc(collection(db, 'institutions'), {
        ...formData,
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date()
      });

      setMessage('Institution added successfully!');
      setFormData({
        name: '',
        email: '',
        phone: '',
        address: '',
        website: '',
        description: '',
        type: 'university'
      });

      // Notify parent component
      if (onInstitutionAdded) {
        onInstitutionAdded();
      }

    } catch (error) {
      console.error('Error adding institution:', error);
      setMessage('Error adding institution: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <h5 className="card-title mb-0">Add New Institution</h5>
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
              <label className="form-label">Institution Name *</label>
              <input
                type="text"
                className="form-control"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                placeholder="e.g., National University of Lesotho"
              />
            </div>

            <div className="col-md-6 mb-3">
              <label className="form-label">Institution Type *</label>
              <select
                className="form-select"
                name="type"
                value={formData.type}
                onChange={handleChange}
                required
              >
                <option value="university">University</option>
                <option value="college">College</option>
                <option value="institute">Institute</option>
                <option value="polytechnic">Polytechnic</option>
              </select>
            </div>
          </div>

          <div className="row">
            <div className="col-md-6 mb-3">
              <label className="form-label">Email Address *</label>
              <input
                type="email"
                className="form-control"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                placeholder="e.g., info@nul.ls"
              />
            </div>

            <div className="col-md-6 mb-3">
              <label className="form-label">Phone Number *</label>
              <input
                type="tel"
                className="form-control"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                required
                placeholder="e.g., +266 2234 0000"
              />
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label">Address *</label>
            <input
              type="text"
              className="form-control"
              name="address"
              value={formData.address}
              onChange={handleChange}
              required
              placeholder="e.g., Roma, Maseru District, Lesotho"
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Website</label>
            <input
              type="url"
              className="form-control"
              name="website"
              value={formData.website}
              onChange={handleChange}
              placeholder="https://www.nul.ls"
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Description</label>
            <textarea
              className="form-control"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="3"
              placeholder="Brief description of the institution..."
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
          >
            {loading ? 'Adding Institution...' : 'Add Institution'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddInstitutionForm;