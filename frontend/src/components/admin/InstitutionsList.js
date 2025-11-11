import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';

const InstitutionsList = ({ refresh }) => {
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadInstitutions();
  }, [refresh]);

  const loadInstitutions = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, 'institutions'));
      const institutionsData = [];
      querySnapshot.forEach((doc) => {
        institutionsData.push({ id: doc.id, ...doc.data() });
      });
      setInstitutions(institutionsData);
    } catch (error) {
      console.error('Error loading institutions:', error);
      setMessage('Error loading institutions');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (institution) => {
    setEditingId(institution.id);
    setEditForm(institution);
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
      const institutionRef = doc(db, 'institutions', editingId);
      await updateDoc(institutionRef, {
        ...editForm,
        updatedAt: new Date()
      });
      
      setMessage('Institution updated successfully!');
      setEditingId(null);
      loadInstitutions();
    } catch (error) {
      console.error('Error updating institution:', error);
      setMessage('Error updating institution');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this institution?')) {
      try {
        await deleteDoc(doc(db, 'institutions', id));
        setMessage('Institution deleted successfully!');
        loadInstitutions();
      } catch (error) {
        console.error('Error deleting institution:', error);
        setMessage('Error deleting institution');
      }
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({});
  };

  if (loading) {
    return <div className="text-center">Loading institutions...</div>;
  }

  return (
    <div className="card">
      <div className="card-header d-flex justify-content-between align-items-center">
        <h5 className="card-title mb-0">Manage Institutions</h5>
        <span className="badge bg-primary">{institutions.length} institutions</span>
      </div>
      <div className="card-body">
        {message && (
          <div className={`alert ${message.includes('Error') ? 'alert-danger' : 'alert-success'}`}>
            {message}
          </div>
        )}

        {institutions.length === 0 ? (
          <div className="text-center text-muted py-4">
            <p>No institutions found.</p>
            <p>Add your first institution using the form above.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-striped">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {institutions.map((institution) => (
                  <tr key={institution.id}>
                    {editingId === institution.id ? (
                      <>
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
                            name="type"
                            value={editForm.type || ''}
                            onChange={handleEditChange}
                          >
                            <option value="university">University</option>
                            <option value="college">College</option>
                            <option value="institute">Institute</option>
                            <option value="polytechnic">Polytechnic</option>
                          </select>
                        </td>
                        <td>
                          <input
                            type="email"
                            className="form-control form-control-sm"
                            name="email"
                            value={editForm.email || ''}
                            onChange={handleEditChange}
                          />
                        </td>
                        <td>
                          <input
                            type="tel"
                            className="form-control form-control-sm"
                            name="phone"
                            value={editForm.phone || ''}
                            onChange={handleEditChange}
                          />
                        </td>
                        <td>
                          <select
                            className="form-select form-select-sm"
                            name="status"
                            value={editForm.status || ''}
                            onChange={handleEditChange}
                          >
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                            <option value="pending">Pending</option>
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
                          <strong>{institution.name}</strong>
                          {institution.website && (
                            <div>
                              <small>
                                <a href={institution.website} target="_blank" rel="noopener noreferrer">
                                  {institution.website}
                                </a>
                              </small>
                            </div>
                          )}
                        </td>
                        <td>
                          <span className="text-capitalize">{institution.type}</span>
                        </td>
                        <td>{institution.email}</td>
                        <td>{institution.phone}</td>
                        <td>
                          <span className={`badge ${
                            institution.status === 'active' ? 'bg-success' :
                            institution.status === 'inactive' ? 'bg-danger' : 'bg-warning'
                          }`}>
                            {institution.status}
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn btn-primary btn-sm me-1"
                            onClick={() => handleEdit(institution)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(institution.id)}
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

export default InstitutionsList;