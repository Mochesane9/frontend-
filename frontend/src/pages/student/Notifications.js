import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import notificationService from '../../services/notificationService';

const Notifications = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const response = await notificationService.getNotifications();
      if (response.success) {
        setNotifications(response.notifications || []);
      }
    } catch (error) {
      console.error('Failed to load notifications:', error);
      setMessage({ type: 'error', text: 'Failed to load notifications' });
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      await notificationService.markAsRead(notificationId);
      setNotifications(prev => prev.map(notif => 
        notif.id === notificationId ? { ...notif, read: true } : notif
      ));
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications(prev => prev.map(notif => ({ ...notif, read: true })));
      setMessage({ type: 'success', text: 'All notifications marked as read' });
    } catch (error) {
      console.error('Failed to mark all as read:', error);
      setMessage({ type: 'error', text: 'Failed to mark all as read' });
    }
  };

  const deleteNotification = async (notificationId) => {
    try {
      await notificationService.deleteNotification(notificationId);
      setNotifications(prev => prev.filter(notif => notif.id !== notificationId));
      setMessage({ type: 'success', text: 'Notification deleted' });
    } catch (error) {
      console.error('Failed to delete notification:', error);
      setMessage({ type: 'error', text: 'Failed to delete notification' });
    }
  };

  const clearAllNotifications = async () => {
    if (window.confirm('Are you sure you want to clear all notifications?')) {
      try {
        await notificationService.clearAll();
        setNotifications([]);
        setMessage({ type: 'success', text: 'All notifications cleared' });
      } catch (error) {
        console.error('Failed to clear notifications:', error);
        setMessage({ type: 'error', text: 'Failed to clear notifications' });
      }
    }
  };

  const getNotificationIcon = (type) => {
    const icons = {
      admission: 'fa-graduation-cap text-success',
      job_match: 'fa-briefcase text-primary',
      application_update: 'fa-file-alt text-info',
      document: 'fa-file-certificate text-warning',
      system: 'fa-info-circle text-secondary',
      deadline: 'fa-clock text-danger'
    };
    return icons[type] || 'fa-bell text-muted';
  };

  const getPriorityBadge = (priority) => {
    const priorities = {
      high: { class: 'bg-danger', label: 'High' },
      medium: { class: 'bg-warning', label: 'Medium' },
      low: { class: 'bg-info', label: 'Low' }
    };
    const config = priorities[priority] || priorities.low;
    return <span className={`badge ${config.class} me-2`}>{config.label}</span>;
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const filteredNotifications = notifications.filter(notif => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !notif.read;
    return notif.type === filter;
  });

  const unreadCount = notifications.filter(notif => !notif.read).length;

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '400px' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid p-4">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="h4 text-primary mb-1">Notifications</h2>
          <p className="text-muted mb-0">
            Stay updated with your applications, job matches, and important announcements
          </p>
        </div>
        <div className="badge bg-primary fs-6">
          {notifications.length} {notifications.length === 1 ? 'Notification' : 'Notifications'}
        </div>
      </div>

      {/* Message Alert */}
      {message.text && (
        <div className={`alert ${message.type === 'success' ? 'alert-success' : 'alert-danger'} alert-dismissible fade show`} role="alert">
          <div className="d-flex align-items-center">
            <i className={`fas ${message.type === 'success' ? 'fa-check-circle' : 'fa-exclamation-triangle'} me-2`}></i>
            <span>{message.text}</span>
          </div>
          <button type="button" className="btn-close" onClick={() => setMessage({ type: '', text: '' })}></button>
        </div>
      )}

      {/* Statistics and Actions */}
      <div className="row mb-4">
        <div className="col-md-8">
          <div className="d-flex gap-2 flex-wrap">
            <button
              className={`btn ${filter === 'all' ? 'btn-primary' : 'btn-outline-primary'} btn-sm`}
              onClick={() => setFilter('all')}
            >
              All ({notifications.length})
            </button>
            <button
              className={`btn ${filter === 'unread' ? 'btn-warning' : 'btn-outline-warning'} btn-sm`}
              onClick={() => setFilter('unread')}
            >
              Unread ({unreadCount})
            </button>
            <button
              className={`btn ${filter === 'admission' ? 'btn-success' : 'btn-outline-success'} btn-sm`}
              onClick={() => setFilter('admission')}
            >
              Admissions
            </button>
            <button
              className={`btn ${filter === 'job_match' ? 'btn-info' : 'btn-outline-info'} btn-sm`}
              onClick={() => setFilter('job_match')}
            >
              Job Matches
            </button>
            <button
              className={`btn ${filter === 'deadline' ? 'btn-danger' : 'btn-outline-danger'} btn-sm`}
              onClick={() => setFilter('deadline')}
            >
              Deadlines
            </button>
          </div>
        </div>
        <div className="col-md-4 text-end">
          <div className="d-flex gap-2 justify-content-end">
            {unreadCount > 0 && (
              <button className="btn btn-outline-success btn-sm" onClick={markAllAsRead}>
                <i className="fas fa-check-double me-1"></i>
                Mark All Read
              </button>
            )}
            {notifications.length > 0 && (
              <button className="btn btn-outline-danger btn-sm" onClick={clearAllNotifications}>
                <i className="fas fa-trash me-1"></i>
                Clear All
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Notifications List */}
      <div className="row">
        <div className="col-12">
          {filteredNotifications.length === 0 ? (
            <div className="text-center py-5">
              <i className="fas fa-bell-slash fa-4x text-muted mb-3"></i>
              <h5 className="text-muted">No notifications found</h5>
              <p className="text-muted">
                {filter === 'all' 
                  ? "You're all caught up! No notifications at the moment." 
                  : `No ${filter} notifications found.`
                }
              </p>
            </div>
          ) : (
            <div className="card border-0 shadow-sm">
              <div className="card-body p-0">
                <div className="list-group list-group-flush">
                  {filteredNotifications.map(notification => (
                    <div
                      key={notification.id}
                      className={`list-group-item list-group-item-action border-0 ${
                        !notification.read ? 'bg-light' : ''
                      }`}
                    >
                      <div className="d-flex align-items-start">
                        {/* Notification Icon */}
                        <div className="flex-shrink-0 me-3">
                          <i className={`fas ${getNotificationIcon(notification.type)} fa-2x`}></i>
                        </div>
                        
                        {/* Notification Content */}
                        <div className="flex-grow-1">
                          <div className="d-flex justify-content-between align-items-start mb-1">
                            <div>
                              {getPriorityBadge(notification.priority)}
                              <h6 className="mb-0 d-inline">{notification.title}</h6>
                            </div>
                            <small className="text-muted">
                              {formatTime(notification.createdAt)}
                            </small>
                          </div>
                          
                          <p className="mb-2 text-muted">{notification.message}</p>
                          
                          {notification.metadata && (
                            <div className="mb-2">
                              <small className="text-muted">
                                {notification.metadata.institution && (
                                  <span className="me-3">
                                    <i className="fas fa-university me-1"></i>
                                    {notification.metadata.institution}
                                  </span>
                                )}
                                {notification.metadata.course && (
                                  <span className="me-3">
                                    <i className="fas fa-book me-1"></i>
                                    {notification.metadata.course}
                                  </span>
                                )}
                                {notification.metadata.company && (
                                  <span className="me-3">
                                    <i className="fas fa-building me-1"></i>
                                    {notification.metadata.company}
                                  </span>
                                )}
                              </small>
                            </div>
                          )}
                          
                          {/* Actions */}
                          <div className="d-flex gap-2">
                            {notification.actionUrl && (
                              <a 
                                href={notification.actionUrl}
                                className="btn btn-primary btn-sm"
                                onClick={() => markAsRead(notification.id)}
                              >
                                <i className="fas fa-external-link-alt me-1"></i>
                                {notification.actionText}
                              </a>
                            )}
                            {!notification.read && (
                              <button
                                className="btn btn-outline-success btn-sm"
                                onClick={() => markAsRead(notification.id)}
                              >
                                <i className="fas fa-check me-1"></i>
                                Mark Read
                              </button>
                            )}
                            <button
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => deleteNotification(notification.id)}
                            >
                              <i className="fas fa-trash me-1"></i>
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Notification Types Info */}
      <div className="row mt-4">
        <div className="col-12">
          <div className="alert alert-info">
            <h6 className="alert-heading">
              <i className="fas fa-info-circle me-2"></i>
              Notification Types
            </h6>
            <div className="row">
              <div className="col-md-6">
                <ul className="mb-2 small">
                  <li><i className="fas fa-graduation-cap text-success me-2"></i><strong>Admissions:</strong> Course application decisions</li>
                  <li><i className="fas fa-briefcase text-primary me-2"></i><strong>Job Matches:</strong> Relevant job opportunities</li>
                  <li><i className="fas fa-file-alt text-info me-2"></i><strong>Application Updates:</strong> Status changes</li>
                </ul>
              </div>
              <div className="col-md-6">
                <ul className="mb-0 small">
                  <li><i className="fas fa-file-certificate text-warning me-2"></i><strong>Documents:</strong> Verification status</li>
                  <li><i className="fas fa-clock text-danger me-2"></i><strong>Deadlines:</strong> Important dates</li>
                  <li><i className="fas fa-info-circle text-secondary me-2"></i><strong>System:</strong> Platform announcements</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Notifications;