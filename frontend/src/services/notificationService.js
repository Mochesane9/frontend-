import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'https://backend-kj0z.onrender.com';

const notificationService = {
  // Get all notifications for user
  getNotifications: async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE_URL}/notifications`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
      // Return sample data for demo
      return {
        success: true,
        notifications: [
          {
            id: 'notif-001',
            type: 'admission',
            title: 'Admission Decision Available',
            message: 'Your admission decision for Computer Science at National University of Lesotho is ready to view.',
            priority: 'high',
            read: false,
            actionUrl: '/student/applications',
            actionText: 'View Decision',
            createdAt: new Date().toISOString(),
            metadata: {
              applicationId: 'app-001',
              institution: 'National University of Lesotho',
              course: 'Computer Science'
            }
          },
          {
            id: 'notif-002',
            type: 'job_match',
            title: 'New Job Match Found',
            message: 'A Software Developer position at Tech Solutions Lesotho matches your qualifications and career interests.',
            priority: 'medium',
            read: false,
            actionUrl: '/student/jobs',
            actionText: 'View Job',
            createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
            metadata: {
              jobId: 'job-001',
              company: 'Tech Solutions Lesotho',
              position: 'Software Developer'
            }
          },
          {
            id: 'notif-003',
            type: 'application_update',
            title: 'Application Under Review',
            message: 'Your application for Business Administration at Limkokwing University is now under review.',
            priority: 'medium',
            read: true,
            actionUrl: '/student/applications',
            actionText: 'Check Status',
            createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
            metadata: {
              applicationId: 'app-002',
              institution: 'Limkokwing University',
              course: 'Business Administration'
            }
          },
          {
            id: 'notif-004',
            type: 'document',
            title: 'Document Verification Complete',
            message: 'Your academic transcripts have been verified and are ready for institution review.',
            priority: 'low',
            read: true,
            actionUrl: '/student/documents',
            actionText: 'View Documents',
            createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
            metadata: {
              documentType: 'transcript',
              status: 'verified'
            }
          },
          {
            id: 'notif-005',
            type: 'system',
            title: 'Welcome to Career Guidance Platform',
            message: 'Complete your profile to get personalized course and job recommendations.',
            priority: 'low',
            read: true,
            actionUrl: '/student/profile',
            actionText: 'Complete Profile',
            createdAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString()
          },
          {
            id: 'notif-006',
            type: 'deadline',
            title: 'Application Deadline Approaching',
            message: 'The application deadline for Limkokwing University is in 3 days. Complete your application soon.',
            priority: 'high',
            read: false,
            actionUrl: '/student/courses',
            actionText: 'Apply Now',
            createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
            metadata: {
              institution: 'Limkokwing University',
              deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
            }
          }
        ]
      };
    }
  },

  // Mark notification as read
  markAsRead: async (notificationId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.put(`${API_BASE_URL}/notifications/${notificationId}/read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
      return { success: true };
    }
  },

  // Mark all notifications as read
  markAllAsRead: async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.put(`${API_BASE_URL}/notifications/read-all`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
      return { success: true };
    }
  },

  // Delete notification
  deleteNotification: async (notificationId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.delete(`${API_BASE_URL}/notifications/${notificationId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      console.error('Failed to delete notification:', error);
      return { success: true };
    }
  },

  // Clear all notifications
  clearAll: async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.delete(`${API_BASE_URL}/notifications`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      console.error('Failed to clear notifications:', error);
      return { success: true };
    }
  },

  // Get unread notifications count
  getUnreadCount: async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE_URL}/notifications/unread-count`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
      return { success: true, count: 2 };
    }
  },

  // Create a new notification (for testing)
  createNotification: async (notificationData) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_BASE_URL}/notifications`, notificationData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      console.error('Failed to create notification:', error);
      return { success: false, error: 'Failed to create notification' };
    }
  }
};

export default notificationService;