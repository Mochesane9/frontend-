import api from './api';

const adminService = {
  // Get system statistics
  getStatistics: async () => {
    try {
      const response = await api.get('/admin/statistics');
      return response.data;
    } catch (error) {
      console.error('Error fetching statistics:', error);
      throw new Error(
        error.response?.data?.message || 
        'Failed to load system statistics. Please try again.'
      );
    }
  },

  // Get institutions with filtering
  getInstitutions: async (params = {}) => {
    try {
      const response = await api.get('/admin/institutions', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching institutions:', error);
      throw new Error(
        error.response?.data?.message || 
        'Failed to load institutions. Please check your connection.'
      );
    }
  },

  // Manage institution (approve, suspend, activate, delete)
  manageInstitution: async (data) => {
    try {
      if (!data.institutionId || !data.action) {
        throw new Error('Institution ID and action are required');
      }

      const response = await api.post('/admin/institutions/manage', data);
      return response.data;
    } catch (error) {
      console.error('Error managing institution:', error);
      throw new Error(
        error.response?.data?.message || 
        `Failed to ${data.action} institution. Please try again.`
      );
    }
  },

  // Get companies with filtering
  getCompanies: async (params = {}) => {
    try {
      const response = await api.get('/admin/companies', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching companies:', error);
      throw new Error(
        error.response?.data?.message || 
        'Failed to load companies. Please check your connection.'
      );
    }
  },

  // Manage company (approve, suspend, activate, delete)
  manageCompany: async (data) => {
    try {
      if (!data.companyId || !data.action) {
        throw new Error('Company ID and action are required');
      }

      const response = await api.post('/admin/companies/manage', data);
      return response.data;
    } catch (error) {
      console.error('Error managing company:', error);
      throw new Error(
        error.response?.data?.message || 
        `Failed to ${data.action} company. Please try again.`
      );
    }
  },

  // Get system reports
  getReports: async (params = {}) => {
    try {
      const response = await api.get('/admin/reports', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching reports:', error);
      throw new Error(
        error.response?.data?.message || 
        'Failed to load reports. Please try again.'
      );
    }
  },

  // Get system logs
  getSystemLogs: async (params = {}) => {
    try {
      const response = await api.get('/admin/logs/system', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching system logs:', error);
      throw new Error(
        error.response?.data?.message || 
        'Failed to load system logs. Please try again.'
      );
    }
  },

  // Get admin logs
  getAdminLogs: async (params = {}) => {
    try {
      const response = await api.get('/admin/logs/admin', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching admin logs:', error);
      throw new Error(
        error.response?.data?.message || 
        'Failed to load admin activity logs.'
      );
    }
  },

  // Get all admins
  getAdmins: async () => {
    try {
      const response = await api.get('/admin/admins');
      return response.data;
    } catch (error) {
      console.error('Error fetching admins:', error);
      throw new Error(
        error.response?.data?.message || 
        'Failed to load admin users. Please try again.'
      );
    }
  },

  // Create new admin
  createAdmin: async (adminData) => {
    try {
      // Validate required fields
      if (!adminData.email || !adminData.password || !adminData.fullName) {
        throw new Error('Email, password, and full name are required');
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(adminData.email)) {
        throw new Error('Please enter a valid email address');
      }

      // Validate password length
      if (adminData.password.length < 6) {
        throw new Error('Password must be at least 6 characters long');
      }

      const response = await api.post('/admin/admins/create', adminData);
      return response.data;
    } catch (error) {
      console.error('Error creating admin:', error);
      throw new Error(
        error.response?.data?.message || 
        'Failed to create admin account. Please check the information and try again.'
      );
    }
  },

  // Delete admin
  deleteAdmin: async (adminId) => {
    try {
      if (!adminId) {
        throw new Error('Admin ID is required');
      }

      const response = await api.post('/admin/admins/delete', { adminId });
      return response.data;
    } catch (error) {
      console.error('Error deleting admin:', error);
      throw new Error(
        error.response?.data?.message || 
        'Failed to delete admin account. Please try again.'
      );
    }
  },

  // Update admin
  updateAdmin: async (adminId, updates) => {
    try {
      if (!adminId || !updates) {
        throw new Error('Admin ID and updates are required');
      }

      const response = await api.post('/admin/admins/update', {
        adminId,
        updates
      });
      return response.data;
    } catch (error) {
      console.error('Error updating admin:', error);
      throw new Error(
        error.response?.data?.message || 
        'Failed to update admin account. Please try again.'
      );
    }
  },

  // Export data
  exportData: async (type, format = 'csv') => {
    try {
      const response = await api.get(`/admin/export/${type}`, {
        params: { format }
      });
      return response.data;
    } catch (error) {
      console.error('Error exporting data:', error);
      throw new Error(
        error.response?.data?.message || 
        `Failed to export ${type} data. Please try again.`
      );
    }
  },

  // System maintenance
  systemMaintenance: async (action) => {
    try {
      let endpoint = '';
      switch (action) {
        case 'backup':
          endpoint = '/admin/maintenance/backup';
          break;
        case 'clear-cache':
          endpoint = '/admin/maintenance/clear-cache';
          break;
        case 'optimize-db':
          endpoint = '/admin/maintenance/optimize-db';
          break;
        default:
          throw new Error('Invalid maintenance action');
      }

      const response = await api.post(endpoint);
      return response.data;
    } catch (error) {
      console.error('Error performing system maintenance:', error);
      throw new Error(
        error.response?.data?.message || 
        `Failed to perform ${action}. Please try again.`
      );
    }
  },

  // Health check
  healthCheck: async () => {
    try {
      const response = await api.get('/admin/health');
      return response.data;
    } catch (error) {
      console.error('Error checking system health:', error);
      throw new Error(
        error.response?.data?.message || 
        'Failed to check system health. Please try again.'
      );
    }
  },

  // Performance monitoring
  getPerformance: async () => {
    try {
      const response = await api.get('/admin/monitoring/performance');
      return response.data;
    } catch (error) {
      console.error('Error fetching performance data:', error);
      throw new Error(
        error.response?.data?.message || 
        'Failed to load performance metrics.'
      );
    }
  },

  // User management (placeholder)
  getUsers: async (params = {}) => {
    try {
      const response = await api.get('/admin/users', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching users:', error);
      throw new Error(
        error.response?.data?.message || 
        'User management feature will be available soon.'
      );
    }
  },

  // Course management (placeholder)
  getCourses: async (params = {}) => {
    try {
      const response = await api.get('/admin/courses', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching courses:', error);
      throw new Error(
        error.response?.data?.message || 
        'Course management feature will be available soon.'
      );
    }
  }
};

// Utility function for handling API errors
export const handleApiError = (error) => {
  if (error.response) {
    // Server responded with error status
    return {
      success: false,
      message: error.response.data.message || 'An error occurred',
      details: error.response.data.details,
      code: error.response.data.code
    };
  } else if (error.request) {
    // Request made but no response received
    return {
      success: false,
      message: 'Network error. Please check your connection and try again.',
      code: 'NETWORK_ERROR'
    };
  } else {
    // Something else happened
    return {
      success: false,
      message: error.message || 'An unexpected error occurred',
      code: 'UNKNOWN_ERROR'
    };
  }
};

// Utility function for success responses
export const handleSuccess = (data, customMessage = null) => {
  return {
    success: true,
    data: data,
    message: customMessage || data.message || 'Operation completed successfully'
  };
};

export default adminService;