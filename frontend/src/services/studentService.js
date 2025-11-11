import axios from 'axios';

const API_URL = 'https://backend-kj0z.onrender.com';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
  timeout: 10000, // 10 second timeout
});

// Add request interceptor to include token in every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    config.headers['Content-Type'] = 'application/json';
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor to handle common errors
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

const studentService = {
  // Get student profile
  getProfile: async () => {
    try {
      const response = await api.get('/student/profile');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to fetch profile');
    }
  },

  // Update student profile
  updateProfile: async (profileData) => {
    try {
      const response = await api.put('/student/profile', profileData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to update profile');
    }
  },

  // Apply for a course
  applyForCourse: async (courseData) => {
    try {
      const response = await api.post('/student/apply', courseData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to apply for course');
    }
  },

  // Get student's applications
  getApplications: async () => {
    try {
      const response = await api.get('/student/applications');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to fetch applications');
    }
  },

  // Get admission results
  getAdmissionResults: async () => {
    try {
      const response = await api.get('/student/admissions');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to fetch admission results');
    }
  },

  // Select admission
  selectAdmission: async (applicationId) => {
    try {
      const response = await api.post('/student/admissions/select', {
        selectedApplicationId: applicationId
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to select admission');
    }
  },

  // Upload documents
  uploadDocuments: async (documents) => {
    try {
      const response = await api.post('/student/documents', { documents });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to upload documents');
    }
  },

  // Upload transcripts
  uploadTranscripts: async (transcripts, certificates) => {
    try {
      const response = await api.post('/student/transcripts', {
        transcripts,
        certificates
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to upload transcripts');
    }
  },

  // Get available courses
  getAvailableCourses: async () => {
    try {
      const response = await api.get('/student/courses');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to fetch courses');
    }
  },

  // Search courses with filters
  searchCourses: async (filters) => {
    try {
      const response = await api.get('/student/courses/search', { params: filters });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to search courses');
    }
  },

  // Get course details by ID
  getCourseDetails: async (courseId) => {
    try {
      const response = await api.get(`/student/courses/${courseId}`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to fetch course details');
    }
  },

  // Get job postings
  getJobPostings: async () => {
    try {
      const response = await api.get('/student/jobs');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to fetch job postings');
    }
  },

  // Search jobs with filters
  searchJobs: async (filters) => {
    try {
      const response = await api.get('/student/jobs/search', { params: filters });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to search jobs');
    }
  },

  // Apply for job
  applyForJob: async (jobData) => {
    try {
      const response = await api.post('/student/jobs/apply', jobData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to apply for job');
    }
  },

  // Get job application status
  getJobApplications: async () => {
    try {
      const response = await api.get('/student/jobs/applications');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to fetch job applications');
    }
  },

  // Get notifications
  getNotifications: async () => {
    try {
      const response = await api.get('/student/notifications');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to fetch notifications');
    }
  },

  // Mark notification as read
  markNotificationAsRead: async (notificationId) => {
    try {
      const response = await api.patch(`/student/notifications/${notificationId}/read`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to mark notification as read');
    }
  },

  // Get dashboard statistics
  getDashboardStats: async () => {
    try {
      const response = await api.get('/student/dashboard/stats');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to fetch dashboard statistics');
    }
  }
};

export default studentService;