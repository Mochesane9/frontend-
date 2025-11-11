import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, getDocs, doc, updateDoc, deleteDoc, query, where } from 'firebase/firestore';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [userType, setUserType] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [users, searchTerm, userType, statusFilter]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      
      // Load all user types
      const [studentsSnapshot, institutionsSnapshot, companiesSnapshot] = await Promise.all([
        getDocs(collection(db, 'students')),
        getDocs(collection(db, 'institutions')),
        getDocs(collection(db, 'companies'))
      ]);

      const studentsData = studentsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        type: 'student',
        displayName: doc.data().fullName || doc.data().email,
        registrationDate: doc.data().createdAt
      }));

      const institutionsData = institutionsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        type: 'institution',
        displayName: doc.data().name,
        registrationDate: doc.data().createdAt
      }));

      const companiesData = companiesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        type: 'company',
        displayName: doc.data().name,
        registrationDate: doc.data().createdAt
      }));

      const allUsers = [...studentsData, ...institutionsData, ...companiesData];
      setUsers(allUsers);

    } catch (error) {
      console.error('Error loading users:', error);
      setMessage('Error loading users data');
    } finally {
      setLoading(false);
    }
  };

  const filterUsers = () => {
    let filtered = users;

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(user =>
        user.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.type?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by user type
    if (userType !== 'all') {
      filtered = filtered.filter(user => user.type === userType);
    }

    // Filter by status
    if (statusFilter !== 'all') {
      filtered = filtered.filter(user => user.status === statusFilter);
    }

    setFilteredUsers(filtered);
  };

  const handleStatusUpdate = async (userId, userType, newStatus) => {
    try {
      let collectionName;
      switch (userType) {
        case 'student':
          collectionName = 'students';
          break;
        case 'institution':
          collectionName = 'institutions';
          break;
        case 'company':
          collectionName = 'companies';
          break;
        default:
          return;
      }

      const userRef = doc(db, collectionName, userId);
      await updateDoc(userRef, {
        status: newStatus,
        updatedAt: new Date()
      });

      setMessage(`User status updated to ${newStatus}`);
      loadUsers(); // Reload users
    } catch (error) {
      console.error('Error updating user status:', error);
      setMessage('Error updating user status');
    }
  };

  const handleDeleteUser = async (userId, userType) => {
    if (!window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      return;
    }

    try {
      let collectionName;
      switch (userType) {
        case 'student':
          collectionName = 'students';
          break;
        case 'institution':
          collectionName = 'institutions';
          break;
        case 'company':
          collectionName = 'companies';
          break;
        default:
          return;
      }

      await deleteDoc(doc(db, collectionName, userId));
      setMessage('User deleted successfully');
      loadUsers(); // Reload users
    } catch (error) {
      console.error('Error deleting user:', error);
      setMessage('Error deleting user');
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      active: 'bg-success',
      approved: 'bg-success',
      pending: 'bg-warning text-dark',
      suspended: 'bg-danger',
      rejected: 'bg-secondary'
    };
    const config = statusConfig[status] || 'bg-secondary';
    return <span className={`badge ${config}`}>{status || 'active'}</span>;
  };

  const getUserTypeBadge = (type) => {
    const typeConfig = {
      student: 'bg-primary',
      institution: 'bg-success',
      company: 'bg-info'
    };
    const config = typeConfig[type] || 'bg-secondary';
    return <span className={`badge ${config}`}>{type}</span>;
  };

  const getStatusOptions = (userType) => {
    const baseOptions = ['active', 'suspended'];
    if (userType === 'institution' || userType === 'company') {
      return ['pending', 'approved', ...baseOptions];
    }
    return baseOptions;
  };

  if (loading) {
    return <div className="text-center">Loading users...</div>;
  }

  return (
    <div className="card">
      <div className="card-header">
        <h5 className="card-title mb-0">User Management</h5>
        <span className="badge bg-primary">{users.length} total users</span>
      </div>
      <div className="card-body">
        {message && (
          <div className={`alert ${message.includes('Error') ? 'alert-danger' : 'alert-success'}`}>
            {message}
          </div>
        )}

        {/* Filters */}
        <div className="row mb-4">
          <div className="col-md-4">
            <input
              type="text"
              className="form-control"
              placeholder="Search users by name, email, or type..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="col-md-3">
            <select
              className="form-select"
              value={userType}
              onChange={(e) => setUserType(e.target.value)}
            >
              <option value="all">All User Types</option>
              <option value="student">Students</option>
              <option value="institution">Institutions</option>
              <option value="company">Companies</option>
            </select>
          </div>
          <div className="col-md-3">
            <select
              className="form-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
          <div className="col-md-2">
            <button className="btn btn-outline-secondary w-100" onClick={loadUsers}>
              Refresh
            </button>
          </div>
        </div>

        {/* Users Table */}
        <div className="table-responsive">
          <table className="table table-striped">
            <thead>
              <tr>
                <th>User</th>
                <th>Type</th>
                <th>Email</th>
                <th>Status</th>
                <th>Registration Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center text-muted py-4">
                    No users found matching your criteria
                  </td>
                </tr>
              ) : (
                filteredUsers.map(user => (
                  <tr key={`${user.type}-${user.id}`}>
                    <td>
                      <strong>{user.displayName}</strong>
                      {user.location && (
                        <div>
                          <small className="text-muted">{user.location}</small>
                        </div>
                      )}
                    </td>
                    <td>
                      {getUserTypeBadge(user.type)}
                    </td>
                    <td>{user.email}</td>
                    <td>
                      {getStatusBadge(user.status)}
                    </td>
                    <td>
                      {user.registrationDate ? 
                        new Date(user.registrationDate.toDate()).toLocaleDateString() : 
                        'N/A'
                      }
                    </td>
                    <td>
                      <div className="btn-group">
                        <select
                          className="form-select form-select-sm"
                          value={user.status || 'active'}
                          onChange={(e) => handleStatusUpdate(user.id, user.type, e.target.value)}
                        >
                          {getStatusOptions(user.type).map(status => (
                            <option key={status} value={status}>
                              {status.charAt(0).toUpperCase() + status.slice(1)}
                            </option>
                          ))}
                        </select>
                        <button
                          className="btn btn-danger btn-sm ms-2"
                          onClick={() => handleDeleteUser(user.id, user.type)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* User Statistics */}
        <div className="row mt-4">
          <div className="col-md-3">
            <div className="card bg-primary text-white">
              <div className="card-body text-center">
                <h4>{users.filter(u => u.type === 'student').length}</h4>
                <small>Students</small>
              </div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="card bg-success text-white">
              <div className="card-body text-center">
                <h4>{users.filter(u => u.type === 'institution').length}</h4>
                <small>Institutions</small>
              </div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="card bg-info text-white">
              <div className="card-body text-center">
                <h4>{users.filter(u => u.type === 'company').length}</h4>
                <small>Companies</small>
              </div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="card bg-warning text-dark">
              <div className="card-body text-center">
                <h4>{users.filter(u => u.status === 'pending').length}</h4>
                <small>Pending Approval</small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserManagement;