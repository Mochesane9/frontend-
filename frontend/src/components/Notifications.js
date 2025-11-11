import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, orderBy, updateDoc, doc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';

const Notifications = () => {
  const { currentUser } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!currentUser) return;

    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notifs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setNotifications(notifs);
      setUnreadCount(notifs.filter(n => !n.read).length);
    });

    return () => unsubscribe();
  }, [currentUser]);

  const markAsRead = async (notificationId) => {
    try {
      const notifRef = doc(db, 'notifications', notificationId);
      await updateDoc(notifRef, { read: true });
    } catch (error) {
      console.error('Mark as read error:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const unreadNotifs = notifications.filter(n => !n.read);
      for (const notif of unreadNotifs) {
        const notifRef = doc(db, 'notifications', notif.id);
        await updateDoc(notifRef, { read: true });
      }
    } catch (error) {
      console.error('Mark all as read error:', error);
    }
  };

  return (
    <div className="notifications-dropdown">
      <div className="notifications-header">
        <h6>Notifications ({unreadCount})</h6>
        {unreadCount > 0 && (
          <button className="btn btn-sm btn-outline-primary" onClick={markAllAsRead}>
            Mark all read
          </button>
        )}
      </div>
      <div className="notifications-list">
        {notifications.slice(0, 5).map(notification => (
          <div
            key={notification.id}
            className={`notification-item ${!notification.read ? 'unread' : ''}`}
            onClick={() => markAsRead(notification.id)}
          >
            <div className="notification-content">
              <p className="notification-message">{notification.message}</p>
              <small className="notification-time">
                {new Date(notification.createdAt?.toDate()).toLocaleString()}
              </small>
            </div>
          </div>
        ))}
        {notifications.length === 0 && (
          <div className="text-center text-muted py-3">
            No notifications
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;