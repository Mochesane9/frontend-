import api from './api';

const instituteService = {
  // Get institute profile
  getProfile: async () => {
    try {
      const response = await api.get('/institute/profile');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to fetch profile');
    }
  },

  // Update institute profile
  updateProfile: async (profileData) => {
    try {
      const response = await api.put('/institute/profile', profileData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to update profile');
    }
  },

  // Add new course
  addCourse: async (courseData) => {
    try {
      const response = await api.post('/institute/courses', courseData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to add course');
    }
  },

  // Add new faculty
  addFaculty: async (facultyData) => {
    try {
      const response = await api.post('/institute/faculties', facultyData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to add faculty');
    }
  },

  // Get applications
  getApplications: async () => {
    try {
      const response = await api.get('/institute/applications');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to fetch applications');
    }
  },

  // Update application status
  updateApplicationStatus: async (applicationId, status) => {
    try {
      const response = await api.put(`/institute/applications/${applicationId}/status`, { status });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to update application status');
    }
  },

  // Get courses
  getCourses: async () => {
    try {
      const response = await api.get('/institute/courses');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to fetch courses');
    }
  },

  // Get faculties
  getFaculties: async () => {
    try {
      const response = await api.get('/institute/faculties');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to fetch faculties');
    }
  },

  // Publish admissions
  publishAdmissions: async (admissionsData) => {
    try {
      const response = await api.post('/institute/admissions', admissionsData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Failed to publish admissions');
    }
  }
};

export default instituteService;