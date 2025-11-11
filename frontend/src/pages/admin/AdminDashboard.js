import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { collection, getDocs, query, where, doc, updateDoc, deleteDoc, addDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import AddInstitutionForm from '../../components/admin/AddInstitutionForm';
import InstitutionsList from '../../components/admin/InstitutionsList';
import AddFacultyForm from '../../components/admin/AddFacultyForm';
import AddCourseForm from '../../components/admin/AddCourseForm';
import FacultiesList from '../../components/admin/FacultiesList';
import CoursesList from '../../components/admin/CoursesList';
import AdmissionsManagement from '../../components/admin/AdmissionsManagement';
import UserManagement from '../../components/admin/UserManagement';
// ADDED: Import SystemReports component
import SystemReports from '../../components/admin/SystemReports';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const { currentUser, logout } = useAuth();
  const [activeSection, setActiveSection] = useState('overview');
  const [systemStats, setSystemStats] = useState({});
  const [recentActivities, setRecentActivities] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedInstitution, setSelectedInstitution] = useState(null);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [showInstitutionModal, setShowInstitutionModal] = useState(false);
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [showAddInstitutionModal, setShowAddInstitutionModal] = useState(false);
  const [showAddCompanyModal, setShowAddCompanyModal] = useState(false);
  const [newInstitutionData, setNewInstitutionData] = useState({
    name: '',
    email: '',
    phone: '',
    location: '',
    type: 'Public University',
    website: '',
    established: '',
    accreditation: 'Fully Accredited'
  });
  const [newCompanyData, setNewCompanyData] = useState({
    name: '',
    email: '',
    phone: '',
    industry: 'Technology',
    size: 'Small Enterprise',
    location: '',
    website: '',
    founded: '',
    description: '',
    contactPerson: '',
    contactPosition: ''
  });
  const [refreshInstitutions, setRefreshInstitutions] = useState(0);
  // ADDED: Refresh states for faculties and courses
  const [refreshFaculties, setRefreshFaculties] = useState(0);
  const [refreshCourses, setRefreshCourses] = useState(0);
  // ADDED: Refresh states for admissions and users
  const [refreshAdmissions, setRefreshAdmissions] = useState(0);
  const [refreshUsers, setRefreshUsers] = useState(0);
  // ADDED: Refresh state for system reports
  const [refreshReports, setRefreshReports] = useState(0);
  const [notification, setNotification] = useState({ show: false, type: '', message: '' });

  useEffect(() => {
    loadDashboardData();
  }, []);

  const showNotification = (type, message) => {
    setNotification({ show: true, type, message });
    setTimeout(() => setNotification({ show: false, type: '', message: '' }), 5000);
  };

  const setLoadingState = (action, isLoading) => {
    setActionLoading(prev => ({
      ...prev,
      [action]: isLoading
    }));
  };

  // REAL DATA LOADING FROM FIRESTORE
  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load real institutions from Firestore
      const institutionsSnapshot = await getDocs(collection(db, 'institutions'));
      const institutionsData = institutionsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setInstitutions(institutionsData);

      // Load real companies from Firestore
      const companiesSnapshot = await getDocs(collection(db, 'companies'));
      const companiesData = companiesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setCompanies(companiesData);

      // Load real students from Firestore
      const studentsSnapshot = await getDocs(collection(db, 'students'));
      const studentsData = studentsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setStudents(studentsData);

      // ADDED: Load faculties and courses for statistics
      const facultiesSnapshot = await getDocs(collection(db, 'faculties'));
      const coursesSnapshot = await getDocs(collection(db, 'courses'));

      // Calculate real statistics
      const totalUsers = studentsData.length;
      const totalInstitutions = institutionsData.length;
      const totalCompanies = companiesData.length;
      const totalFaculties = facultiesSnapshot.size;
      const totalCourses = coursesSnapshot.size;
      const totalApplications = studentsData.reduce((acc, student) => 
        acc + (student.applications ? student.applications.length : 0), 0
      );

      // Load job postings for active jobs count
      const jobsSnapshot = await getDocs(collection(db, 'jobPostings'));
      const activeJobs = jobsSnapshot.docs.filter(doc => doc.data().status === 'active').length;

      setSystemStats({
        totalUsers,
        totalInstitutions,
        totalCompanies,
        totalFaculties,
        totalCourses,
        totalApplications,
        activeJobs,
        systemUptime: '99.8%',
        serverLoad: '24%',
        databasePerformance: '96%'
      });

      // Load real activities from Firestore
      const activitiesSnapshot = await getDocs(collection(db, 'activities'));
      const activitiesData = activitiesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setRecentActivities(activitiesData.slice(0, 5));

    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      showNotification('error', 'Failed to load dashboard data from database.');
      
      setSystemStats({
        totalUsers: 0, totalInstitutions: 0, totalCompanies: 0, 
        totalApplications: 0, activeJobs: 0, systemUptime: '0%'
      });
      setInstitutions([]);
      setCompanies([]);
      setStudents([]);
      setRecentActivities([]);
    } finally {
      setLoading(false);
    }
  };

  // REAL INSTITUTION MANAGEMENT FUNCTIONS
  const handleManageInstitution = async (institutionId, action) => {
    try {
      setLoadingState(`inst-${action}-${institutionId}`, true);
      
      const institutionRef = doc(db, 'institutions', institutionId);
      
      if (action === 'delete') {
        await deleteDoc(institutionRef);
        showNotification('success', 'Institution deleted successfully!');
        setInstitutions(prev => prev.filter(inst => inst.id !== institutionId));
      } else {
        await updateDoc(institutionRef, { 
          status: action === 'approve' ? 'active' : 
                 action === 'suspend' ? 'suspended' : 'pending'
        });
        
        showNotification('success', `Institution ${action} successfully!`);
        setInstitutions(prev => 
          prev.map(inst => 
            inst.id === institutionId 
              ? { ...inst, status: action === 'approve' ? 'active' : 
                         action === 'suspend' ? 'suspended' : inst.status }
              : inst
          )
        );
      }

      // Log activity
      const institution = institutions.find(inst => inst.id === institutionId);
      await addDoc(collection(db, 'activities'), {
        action: `Institution ${action.charAt(0).toUpperCase() + action.slice(1)}`,
        user: institution?.name || 'Unknown Institution',
        time: new Date().toISOString(),
        status: 'Completed',
        details: `Institution ${institution?.name} has been ${action} by administrator.`,
        timestamp: new Date()
      });

    } catch (error) {
      showNotification('error', error.message || `Failed to ${action} institution.`);
    } finally {
      setLoadingState(`inst-${action}-${institutionId}`, false);
    }
  };

  // REAL COMPANY MANAGEMENT FUNCTIONS
  const handleManageCompany = async (companyId, action) => {
    try {
      setLoadingState(`comp-${action}-${companyId}`, true);
      
      const companyRef = doc(db, 'companies', companyId);
      
      if (action === 'delete') {
        await deleteDoc(companyRef);
        showNotification('success', 'Company deleted successfully!');
        setCompanies(prev => prev.filter(comp => comp.id !== companyId));
      } else {
        await updateDoc(companyRef, { 
          status: action === 'approve' ? 'approved' : 
                 action === 'suspend' ? 'suspended' : 'pending'
        });
        
        showNotification('success', `Company ${action} successfully!`);
        setCompanies(prev => 
          prev.map(comp => 
            comp.id === companyId 
              ? { ...comp, status: action === 'approve' ? 'approved' : 
                         action === 'suspend' ? 'suspended' : comp.status }
              : comp
          )
        );
      }

      // Log activity
      const company = companies.find(comp => comp.id === companyId);
      await addDoc(collection(db, 'activities'), {
        action: `Company ${action.charAt(0).toUpperCase() + action.slice(1)}`,
        user: company?.name || 'Unknown Company',
        time: new Date().toISOString(),
        status: 'Completed',
        details: `Company ${company?.name} has been ${action} by administrator.`,
        timestamp: new Date()
      });

    } catch (error) {
      showNotification('error', error.message || `Failed to ${action} company.`);
    } finally {
      setLoadingState(`comp-${action}-${companyId}`, false);
    }
  };

  // ADD REAL INSTITUTION TO FIRESTORE
  const handleAddInstitution = async (e) => {
    e.preventDefault();
    try {
      setLoadingState('add-institution', true);

      if (!newInstitutionData.name || !newInstitutionData.email || !newInstitutionData.phone) {
        throw new Error('Name, email, and phone are required fields');
      }

      // Add to Firestore
      const docRef = await addDoc(collection(db, 'institutions'), {
        ...newInstitutionData,
        courses: 0,
        students: 0,
        status: 'pending',
        established: newInstitutionData.established || new Date().getFullYear().toString(),
        createdAt: new Date(),
        updatedAt: new Date()
      });

      // Update local state
      const newInstitution = {
        id: docRef.id,
        ...newInstitutionData,
        courses: 0,
        students: 0,
        status: 'pending'
      };

      setInstitutions(prev => [newInstitution, ...prev]);
      setShowAddInstitutionModal(false);
      setNewInstitutionData({
        name: '', email: '', phone: '', location: '', type: 'Public University',
        website: '', established: '', accreditation: 'Fully Accredited'
      });

      showNotification('success', 'Institution added successfully!');

      // Log activity
      await addDoc(collection(db, 'activities'), {
        action: 'New Institution Added',
        user: newInstitutionData.name,
        time: new Date().toISOString(),
        status: 'Pending',
        details: `New institution "${newInstitutionData.name}" has been added and is pending approval.`,
        timestamp: new Date()
      });

    } catch (error) {
      showNotification('error', error.message || 'Failed to add institution.');
    } finally {
      setLoadingState('add-institution', false);
    }
  };

  // ADD REAL COMPANY TO FIRESTORE
  const handleAddCompany = async (e) => {
    e.preventDefault();
    try {
      setLoadingState('add-company', true);

      if (!newCompanyData.name || !newCompanyData.email || !newCompanyData.phone) {
        throw new Error('Company name, email, and phone are required fields');
      }

      // Add to Firestore
      const docRef = await addDoc(collection(db, 'companies'), {
        ...newCompanyData,
        jobs: 0,
        employees: 0,
        status: 'pending',
        founded: newCompanyData.founded || new Date().getFullYear().toString(),
        createdAt: new Date(),
        updatedAt: new Date()
      });

      // Update local state
      const newCompany = {
        id: docRef.id,
        ...newCompanyData,
        jobs: 0,
        employees: 0,
        status: 'pending'
      };

      setCompanies(prev => [newCompany, ...prev]);
      setShowAddCompanyModal(false);
      setNewCompanyData({
        name: '', email: '', phone: '', industry: 'Technology', size: 'Small Enterprise',
        location: '', website: '', founded: '', description: '', contactPerson: '', contactPosition: ''
      });

      showNotification('success', 'Company added successfully!');

      // Log activity
      await addDoc(collection(db, 'activities'), {
        action: 'New Company Registration',
        user: newCompanyData.name,
        time: new Date().toISOString(),
        status: 'Pending',
        details: `New company "${newCompanyData.name}" has been registered and is pending approval.`,
        timestamp: new Date()
      });

    } catch (error) {
      showNotification('error', error.message || 'Failed to add company.');
    } finally {
      setLoadingState('add-company', false);
    }
  };

  // Handle institution added from form component
  const handleInstitutionAdded = () => {
    setRefreshInstitutions(prev => prev + 1);
    showNotification('success', 'Institution added successfully!');
    loadDashboardData();
  };

  // ADDED: Handle faculty added from form component
  const handleFacultyAdded = () => {
    setRefreshFaculties(prev => prev + 1);
    showNotification('success', 'Faculty added successfully!');
    loadDashboardData();
  };

  // ADDED: Handle course added from form component
  const handleCourseAdded = () => {
    setRefreshCourses(prev => prev + 1);
    showNotification('success', 'Course added successfully!');
    loadDashboardData();
  };

  // ADDED: Handle admissions published
  const handleAdmissionsPublished = () => {
    setRefreshAdmissions(prev => prev + 1);
    showNotification('success', 'Admissions published successfully!');
    loadDashboardData();
  };

  // ADDED: Handle users updated
  const handleUsersUpdated = () => {
    setRefreshUsers(prev => prev + 1);
    showNotification('success', 'Users updated successfully!');
    loadDashboardData();
  };

  // ADDED: Handle reports refreshed
  const handleReportsRefreshed = () => {
    setRefreshReports(prev => prev + 1);
    showNotification('success', 'Reports refreshed successfully!');
    loadDashboardData();
  };

  // REAL DATA FILTERING
  const filteredInstitutions = institutions.filter(inst => {
    const matchesSearch = inst.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         inst.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         inst.location?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || inst.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredCompanies = companies.filter(comp => {
    const matchesSearch = comp.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         comp.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         comp.industry?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || comp.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // UTILITY FUNCTIONS
  const getStatusBadge = (status) => {
    const statusConfig = {
      active: 'bg-success', approved: 'bg-success', pending: 'bg-warning text-dark',
      suspended: 'bg-danger', completed: 'bg-success', rejected: 'bg-secondary'
    };
    const config = statusConfig[status] || 'bg-secondary';
    return <span className={`badge ${config}`}>{status}</span>;
  };

  // RENDER INSTITUTIONS MANAGEMENT SECTION
  const renderInstitutions = () => (
    <div className="row mt-4">
      {notification.show && (
        <div className="col-12 mb-4">
          <div className={`alert ${notification.type === 'success' ? 'alert-success' : notification.type === 'error' ? 'alert-danger' : 'alert-info'} alert-dismissible fade show`}>
            {notification.message}
            <button type="button" className="btn-close" onClick={() => setNotification({ show: false, type: '', message: '' })}></button>
          </div>
        </div>
      )}

      {/* Search and Filter Section */}
      <div className="col-12 mb-4">
        <div className="card">
          <div className="card-body">
            <div className="row">
              <div className="col-md-6">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search institutions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="col-md-4">
                <select
                  className="form-select"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="pending">Pending</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
              <div className="col-md-2">
                <button
                  className="btn btn-primary w-100"
                  onClick={() => setShowAddInstitutionModal(true)}
                >
                  Add Institution
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Institution Form */}
      <div className="col-12 mb-4">
        <AddInstitutionForm onInstitutionAdded={handleInstitutionAdded} />
      </div>

      {/* Institutions List */}
      <div className="col-12">
        <InstitutionsList refresh={refreshInstitutions} />
      </div>

      {/* Add Institution Modal */}
      {showAddInstitutionModal && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Add New Institution</h5>
                <button type="button" className="btn-close" onClick={() => setShowAddInstitutionModal(false)}></button>
              </div>
              <div className="modal-body">
                <form onSubmit={handleAddInstitution}>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Institution Name *</label>
                      <input
                        type="text"
                        className="form-control"
                        value={newInstitutionData.name}
                        onChange={(e) => setNewInstitutionData({...newInstitutionData, name: e.target.value})}
                        required
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Email *</label>
                      <input
                        type="email"
                        className="form-control"
                        value={newInstitutionData.email}
                        onChange={(e) => setNewInstitutionData({...newInstitutionData, email: e.target.value})}
                        required
                      />
                    </div>
                  </div>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Phone *</label>
                      <input
                        type="tel"
                        className="form-control"
                        value={newInstitutionData.phone}
                        onChange={(e) => setNewInstitutionData({...newInstitutionData, phone: e.target.value})}
                        required
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Location</label>
                      <input
                        type="text"
                        className="form-control"
                        value={newInstitutionData.location}
                        onChange={(e) => setNewInstitutionData({...newInstitutionData, location: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="mb-3">
                    <button type="submit" className="btn btn-primary" disabled={actionLoading['add-institution']}>
                      {actionLoading['add-institution'] ? 'Adding...' : 'Add Institution'}
                    </button>
                    <button type="button" className="btn btn-secondary ms-2" onClick={() => setShowAddInstitutionModal(false)}>
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // ADDED: RENDER FACULTIES & COURSES MANAGEMENT SECTION
  const renderFacultiesCourses = () => (
    <div className="row mt-4">
      {notification.show && (
        <div className="col-12 mb-4">
          <div className={`alert ${notification.type === 'success' ? 'alert-success' : notification.type === 'error' ? 'alert-danger' : 'alert-info'} alert-dismissible fade show`}>
            {notification.message}
            <button type="button" className="btn-close" onClick={() => setNotification({ show: false, type: '', message: '' })}></button>
          </div>
        </div>
      )}

      {/* Faculties Section */}
      <div className="col-12 mb-4">
        <AddFacultyForm onFacultyAdded={handleFacultyAdded} />
      </div>

      <div className="col-12 mb-4">
        <FacultiesList refresh={refreshFaculties} />
      </div>

      {/* Courses Section */}
      <div className="col-12 mb-4">
        <AddCourseForm onCourseAdded={handleCourseAdded} />
      </div>

      <div className="col-12">
        <CoursesList refresh={refreshCourses} />
      </div>
    </div>
  );

  // ADDED: RENDER ADMISSIONS MANAGEMENT SECTION
  const renderAdmissions = () => (
    <div className="row mt-4">
      {notification.show && (
        <div className="col-12 mb-4">
          <div className={`alert ${notification.type === 'success' ? 'alert-success' : notification.type === 'error' ? 'alert-danger' : 'alert-info'} alert-dismissible fade show`}>
            {notification.message}
            <button type="button" className="btn-close" onClick={() => setNotification({ show: false, type: '', message: '' })}></button>
          </div>
        </div>
      )}

      <div className="col-12">
        <AdmissionsManagement refresh={refreshAdmissions} />
      </div>
    </div>
  );

  // ADDED: RENDER USER MANAGEMENT SECTION
  const renderUsers = () => (
    <div className="row mt-4">
      {notification.show && (
        <div className="col-12 mb-4">
          <div className={`alert ${notification.type === 'success' ? 'alert-success' : notification.type === 'error' ? 'alert-danger' : 'alert-info'} alert-dismissible fade show`}>
            {notification.message}
            <button type="button" className="btn-close" onClick={() => setNotification({ show: false, type: '', message: '' })}></button>
          </div>
        </div>
      )}

      <div className="col-12">
        <UserManagement refresh={refreshUsers} />
      </div>
    </div>
  );

  // ADDED: RENDER SYSTEM REPORTS SECTION
  const renderSystemReports = () => (
    <div className="row mt-4">
      {notification.show && (
        <div className="col-12 mb-4">
          <div className={`alert ${notification.type === 'success' ? 'alert-success' : notification.type === 'error' ? 'alert-danger' : 'alert-info'} alert-dismissible fade show`}>
            {notification.message}
            <button type="button" className="btn-close" onClick={() => setNotification({ show: false, type: '', message: '' })}></button>
          </div>
        </div>
      )}

      <div className="col-12">
        <SystemReports refresh={refreshReports} onReportsRefreshed={handleReportsRefreshed} />
      </div>
    </div>
  );

  // UPDATED: RENDER COMPANIES MANAGEMENT SECTION
  const renderCompanies = () => (
    <div className="row mt-4">
      {notification.show && (
        <div className="col-12 mb-4">
          <div className={`alert ${notification.type === 'success' ? 'alert-success' : notification.type === 'error' ? 'alert-danger' : 'alert-info'} alert-dismissible fade show`}>
            {notification.message}
            <button type="button" className="btn-close" onClick={() => setNotification({ show: false, type: '', message: '' })}></button>
          </div>
        </div>
      )}

      <div className="col-12">
        <div className="card">
          <div className="card-header d-flex justify-content-between align-items-center">
            <h5 className="card-title mb-0">Company Management</h5>
            <div className="d-flex gap-2">
              <input
                type="text"
                className="form-control"
                placeholder="Search companies..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{width: '250px'}}
              />
              <select
                className="form-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{width: '150px'}}
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="suspended">Suspended</option>
              </select>
              <button
                className="btn btn-primary"
                onClick={() => setShowAddCompanyModal(true)}
              >
                Add Company
              </button>
            </div>
          </div>
          <div className="card-body">
            {filteredCompanies.length === 0 ? (
              <div className="text-center text-muted py-4">
                <p>No companies found matching your criteria.</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-striped">
                  <thead>
                    <tr>
                      <th>Company Name</th>
                      <th>Contact Email</th>
                      <th>Industry</th>
                      <th>Location</th>
                      <th>Status</th>
                      <th>Registration Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCompanies.map((company) => (
                      <tr key={company.id}>
                        <td>
                          <strong>{company.name}</strong>
                          {company.website && (
                            <div>
                              <small>
                                <a href={company.website} target="_blank" rel="noopener noreferrer">
                                  {company.website}
                                </a>
                              </small>
                            </div>
                          )}
                          {company.contactPerson && (
                            <div>
                              <small className="text-muted">
                                Contact: {company.contactPerson}
                                {company.contactPosition && ` (${company.contactPosition})`}
                              </small>
                            </div>
                          )}
                        </td>
                        <td>{company.email}</td>
                        <td>
                          <span className="text-capitalize">{company.industry || 'Not specified'}</span>
                        </td>
                        <td>{company.location || 'Not specified'}</td>
                        <td>
                          <span className={`badge ${
                            company.status === 'approved' ? 'bg-success' :
                            company.status === 'suspended' ? 'bg-danger' : 
                            company.status === 'pending' ? 'bg-warning text-dark' : 'bg-secondary'
                          }`}>
                            {company.status || 'pending'}
                          </span>
                        </td>
                        <td>
                          {company.createdAt ? 
                            new Date(company.createdAt.toDate()).toLocaleDateString() : 
                            'N/A'
                          }
                        </td>
                        <td>
                          <div className="btn-group">
                            {/* Approve Button - Show for pending companies */}
                            {company.status === 'pending' && (
                              <button
                                className="btn btn-success btn-sm me-1"
                                onClick={() => handleManageCompany(company.id, 'approve')}
                                disabled={actionLoading[`comp-approve-${company.id}`]}
                                title="Approve Company"
                              >
                                {actionLoading[`comp-approve-${company.id}`] ? (
                                  <span className="spinner-border spinner-border-sm" />
                                ) : 'Approve'}
                              </button>
                            )}
                            
                            {/* Suspend Button - Show for approved companies */}
                            {company.status === 'approved' && (
                              <button
                                className="btn btn-warning btn-sm me-1"
                                onClick={() => handleManageCompany(company.id, 'suspend')}
                                disabled={actionLoading[`comp-suspend-${company.id}`]}
                                title="Suspend Company"
                              >
                                {actionLoading[`comp-suspend-${company.id}`] ? (
                                  <span className="spinner-border spinner-border-sm" />
                                ) : 'Suspend'}
                              </button>
                            )}
                            
                            {/* Reactivate Button - Show for suspended companies */}
                            {company.status === 'suspended' && (
                              <button
                                className="btn btn-info btn-sm me-1"
                                onClick={() => handleManageCompany(company.id, 'approve')}
                                disabled={actionLoading[`comp-approve-${company.id}`]}
                                title="Reactivate Company"
                              >
                                {actionLoading[`comp-approve-${company.id}`] ? (
                                  <span className="spinner-border spinner-border-sm" />
                                ) : 'Reactivate'}
                              </button>
                            )}
                            
                            {/* Delete Button - Show for all companies */}
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleManageCompany(company.id, 'delete')}
                              disabled={actionLoading[`comp-delete-${company.id}`]}
                              title="Delete Company"
                            >
                              {actionLoading[`comp-delete-${company.id}`] ? (
                                <span className="spinner-border spinner-border-sm" />
                              ) : 'Delete'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Company Modal */}
      {showAddCompanyModal && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Add New Company</h5>
                <button type="button" className="btn-close" onClick={() => setShowAddCompanyModal(false)}></button>
              </div>
              <div className="modal-body">
                <form onSubmit={handleAddCompany}>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Company Name *</label>
                      <input
                        type="text"
                        className="form-control"
                        value={newCompanyData.name}
                        onChange={(e) => setNewCompanyData({...newCompanyData, name: e.target.value})}
                        required
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Email *</label>
                      <input
                        type="email"
                        className="form-control"
                        value={newCompanyData.email}
                        onChange={(e) => setNewCompanyData({...newCompanyData, email: e.target.value})}
                        required
                      />
                    </div>
                  </div>
                  <div className="mb-3">
                    <button type="submit" className="btn btn-primary" disabled={actionLoading['add-company']}>
                      {actionLoading['add-company'] ? 'Adding...' : 'Add Company'}
                    </button>
                    <button type="button" className="btn btn-secondary ms-2" onClick={() => setShowAddCompanyModal(false)}>
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // RENDER OVERVIEW SECTION
  const renderOverview = () => (
    <div className="row mt-4">
      {notification.show && (
        <div className="col-12 mb-4">
          <div className={`alert ${notification.type === 'success' ? 'alert-success' : notification.type === 'error' ? 'alert-danger' : 'alert-info'} alert-dismissible fade show`}>
            {notification.message}
            <button type="button" className="btn-close" onClick={() => setNotification({ show: false, type: '', message: '' })}></button>
          </div>
        </div>
      )}

      {/* Real Statistics Cards */}
      <div className="col-xl-2 col-md-4 col-sm-6 mb-4">
        <div className="card border-0 bg-primary text-white shadow-sm h-100">
          <div className="card-body text-center">
            <h3 className="mb-0">{systemStats.totalUsers || 0}</h3>
            <small>Total Users</small>
          </div>
        </div>
      </div>
      <div className="col-xl-2 col-md-4 col-sm-6 mb-4">
        <div className="card border-0 bg-success text-white shadow-sm h-100">
          <div className="card-body text-center">
            <h3 className="mb-0">{systemStats.totalInstitutions || 0}</h3>
            <small>Institutions</small>
          </div>
        </div>
      </div>
      <div className="col-xl-2 col-md-4 col-sm-6 mb-4">
        <div className="card border-0 bg-info text-white shadow-sm h-100">
          <div className="card-body text-center">
            <h3 className="mb-0">{systemStats.totalCompanies || 0}</h3>
            <small>Companies</small>
          </div>
        </div>
      </div>
      {/* ADDED: Faculties and Courses Statistics */}
      <div className="col-xl-2 col-md-4 col-sm-6 mb-4">
        <div className="card border-0 bg-warning text-dark shadow-sm h-100">
          <div className="card-body text-center">
            <h3 className="mb-0">{systemStats.totalFaculties || 0}</h3>
            <small>Faculties</small>
          </div>
        </div>
      </div>
      <div className="col-xl-2 col-md-4 col-sm-6 mb-4">
        <div className="card border-0 bg-secondary text-white shadow-sm h-100">
          <div className="card-body text-center">
            <h3 className="mb-0">{systemStats.totalCourses || 0}</h3>
            <small>Courses</small>
          </div>
        </div>
      </div>
      <div className="col-xl-2 col-md-4 col-sm-6 mb-4">
        <div className="card border-0 bg-danger text-white shadow-sm h-100">
          <div className="card-body text-center">
            <h3 className="mb-0">{systemStats.activeJobs || 0}</h3>
            <small>Active Jobs</small>
          </div>
        </div>
      </div>

      {/* Real Recent Activities */}
      <div className="col-lg-8 mb-4">
        <div className="card border-0 shadow-sm h-100">
          <div className="card-header bg-white border-0">
            <h5 className="mb-0">Recent System Activities</h5>
          </div>
          <div className="card-body">
            {recentActivities.length > 0 ? (
              <div className="table-responsive">
                <table className="table table-hover">
                  <thead className="table-light">
                    <tr>
                      <th>Activity</th>
                      <th>User/Entity</th>
                      <th>Time</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentActivities.map(activity => (
                      <tr key={activity.id}>
                        <td>{activity.action}</td>
                        <td className="text-muted">{activity.user}</td>
                        <td className="text-muted">{new Date(activity.timestamp?.toDate()).toLocaleString()}</td>
                        <td>{getStatusBadge(activity.status?.toLowerCase())}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-4">
                <p className="text-muted">No recent activities found</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pending Approvals with Real Data */}
      <div className="col-12">
        <div className="card border-0 shadow-sm">
          <div className="card-header bg-white border-0">
            <h5 className="mb-0">Pending Approvals</h5>
            <span className="badge bg-warning">
              {institutions.filter(i => i.status === 'pending').length + companies.filter(c => c.status === 'pending').length} Pending
            </span>
          </div>
          <div className="card-body">
            <div className="row">
              {/* Real Pending Institutions */}
              {institutions.filter(i => i.status === 'pending').slice(0, 2).map(institution => (
                <div className="col-md-6 mb-3" key={institution.id}>
                  <div className="card border">
                    <div className="card-body">
                      <h6 className="card-title">New Institution Registration</h6>
                      <p className="card-text small text-muted mb-2">{institution.name}</p>
                      <div className="d-flex justify-content-between align-items-center">
                        {getStatusBadge('pending')}
                        <div>
                          <button 
                            className="btn btn-sm btn-outline-success me-1"
                            onClick={() => handleManageInstitution(institution.id, 'approve')}
                            disabled={actionLoading[`inst-approve-${institution.id}`]}
                          >
                            {actionLoading[`inst-approve-${institution.id}`] ? 'Processing...' : 'Approve'}
                          </button>
                          <button 
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleManageInstitution(institution.id, 'delete')}
                            disabled={actionLoading[`inst-delete-${institution.id}`]}
                          >
                            {actionLoading[`inst-delete-${institution.id}`] ? 'Processing...' : 'Reject'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              
              {/* Real Pending Companies */}
              {companies.filter(c => c.status === 'pending').slice(0, 2).map(company => (
                <div className="col-md-6 mb-3" key={company.id}>
                  <div className="card border">
                    <div className="card-body">
                      <h6 className="card-title">Company Verification</h6>
                      <p className="card-text small text-muted mb-2">{company.name}</p>
                      <div className="d-flex justify-content-between align-items-center">
                        {getStatusBadge('pending')}
                        <div>
                          <button 
                            className="btn btn-sm btn-outline-success me-1"
                            onClick={() => handleManageCompany(company.id, 'approve')}
                            disabled={actionLoading[`comp-approve-${company.id}`]}
                          >
                            {actionLoading[`comp-approve-${company.id}`] ? 'Processing...' : 'Approve'}
                          </button>
                          <button 
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleManageCompany(company.id, 'delete')}
                            disabled={actionLoading[`comp-delete-${company.id}`]}
                          >
                            {actionLoading[`comp-delete-${company.id}`] ? 'Processing...' : 'Reject'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              
              {institutions.filter(i => i.status === 'pending').length === 0 && 
               companies.filter(c => c.status === 'pending').length === 0 && (
                <div className="col-12 text-center py-3">
                  <p className="text-muted">No pending approvals</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // ADDED: FOOTER COMPONENT
  const Footer = () => (
    <footer className="bg-dark text-white mt-5 py-4">
      <div className="container-fluid">
        <div className="row">
          <div className="col-md-6">
            <h6 className="fw-bold">Career Guidance Lesotho</h6>
            <p className="mb-0 small">
              Empowering students and connecting institutions with opportunities in Lesotho.
            </p>
          </div>
          <div className="col-md-3">
            <h6 className="fw-bold">Quick Links</h6>
            <ul className="list-unstyled small">
              <li><a href="#overview" className="text-white text-decoration-none">System Overview</a></li>
              <li><a href="#institutions" className="text-white text-decoration-none">Institutions</a></li>
              <li><a href="#reports" className="text-white text-decoration-none">Reports</a></li>
            </ul>
          </div>
          <div className="col-md-3">
            <h6 className="fw-bold">Contact Info</h6>
            <ul className="list-unstyled small">
              <li>Email: admin@careerguidancels.org</li>
              <li>Phone: +266 1234 5678</li>
              <li>Support: support@careerguidancels.org</li>
            </ul>
          </div>
        </div>
        <div className="row mt-3 pt-3 border-top border-secondary">
          <div className="col-12 text-center">
            <p className="small mb-0">
              &copy; {new Date().getFullYear()} Career Guidance Lesotho. All rights reserved. | 
              Admin Portal v1.0 | 
              Last Updated: {new Date().toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100">
        <div className="text-center">
          <div className="spinner-border text-primary mb-3" style={{width: '3rem', height: '3rem'}}>
            <span className="visually-hidden">Loading...</span>
          </div>
          <h5 className="text-primary">Loading Admin Dashboard...</h5>
        </div>
      </div>
    );
  }

  return (
    <div className="min-vh-100 bg-light d-flex flex-column">
      <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow">
        <div className="container-fluid">
          <span className="navbar-brand fw-bold">Career Guidance Lesotho - Admin Portal</span>
          <div className="navbar-nav ms-auto">
            {/* ADDED: 'admissions', 'users', and 'system-reports' to navigation */}
            {['overview', 'institutions', 'faculties-courses', 'admissions', 'users', 'companies', 'system-reports'].map(section => (
              <button
                key={section}
                className={`nav-link btn btn-link text-white me-2 ${activeSection === section ? 'active fw-bold' : ''}`}
                onClick={() => setActiveSection(section)}
              >
                {section === 'faculties-courses' ? 'Faculties & Courses' : 
                 section === 'admissions' ? 'Admissions' :
                 section === 'users' ? 'User Management' :
                 section === 'system-reports' ? 'System Reports' :
                 section.charAt(0).toUpperCase() + section.slice(1)}
              </button>
            ))}
            <div className="nav-item dropdown">
              <button className="btn btn-outline-light dropdown-toggle" data-bs-toggle="dropdown">
                {currentUser ? currentUser.email : 'System Administrator'}
              </button>
              <ul className="dropdown-menu">
                <li><button className="dropdown-item" onClick={logout}>Logout</button></li>
              </ul>
            </div>
          </div>
        </div>
      </nav>

      <div className="container-fluid p-4 flex-grow-1">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h2 className="h4 text-primary mb-1">
              {activeSection === 'overview' && 'System Overview'}
              {activeSection === 'institutions' && 'Institution Management'}
              {/* ADDED: Faculties & Courses title */}
              {activeSection === 'faculties-courses' && 'Faculties & Courses Management'}
              {/* ADDED: Admissions, Users, and System Reports titles */}
              {activeSection === 'admissions' && 'Admissions Management'}
              {activeSection === 'users' && 'User Management'}
              {activeSection === 'companies' && 'Company Management'}
              {activeSection === 'system-reports' && 'System Reports'}
            </h2>
            <p className="text-muted mb-0">Real data from Firestore database</p>
          </div>
          <div className="text-muted small">Logged in as: {currentUser?.email}</div>
        </div>

        {activeSection === 'overview' && renderOverview()}
        {activeSection === 'institutions' && renderInstitutions()}
        {/* ADDED: Faculties & Courses section */}
        {activeSection === 'faculties-courses' && renderFacultiesCourses()}
        {/* ADDED: Admissions, Users, and System Reports sections */}
        {activeSection === 'admissions' && renderAdmissions()}
        {activeSection === 'users' && renderUsers()}
        {activeSection === 'companies' && renderCompanies()}
        {activeSection === 'system-reports' && renderSystemReports()}
      </div>

      {/* ADDED: FOOTER */}
      <Footer />
    </div>
  );
};

export default AdminDashboard;