// ===== AppNotification Entity Support =====
// This file provides backend support for the AppNotification entity defined in client/src/entities/AppNotification.jsonc

// Export the notification types for validation
exports.NOTIFICATION_TYPES = ['exam', 'announcement', 'timetable', 'placement', 'document'];

// Helper functions for notification management
exports.createNotification = (title, type, description, userId) => {
  if (!title || !type) throw new Error('Title and type are required');
  if (!exports.NOTIFICATION_TYPES.includes(type)) throw new Error('Invalid notification type');
  
  const notification = {
    id: crypto.randomUUID(),
    title,
    type,
    description,
    read: false,
    createdAt: new Date().toISOString(),
    userId
  };
  
  notifications.set(notification.id, notification);
  saveNotifications();
  return notification;
};

exports.getNotifications = (userId) => {
  return [...notifications.values()].filter(n => n.userId === userId);
};

exports.markAsRead = (id, userId) => {
  const notification = notifications.get(id);
  if (!notification) throw new Error('Notification not found');
  if (notification.userId !== userId) throw new Error('Not authorized');
  notification.read = true;
  saveNotifications();
  return notification;
};

exports.markAllAsRead = (userId) => {
  const userNotifications = [...notifications.values()].filter(n => n.userId === userId);
  userNotifications.forEach(n => n.read = true);
  saveNotifications();
  return userNotifications;
};

exports.deleteNotification = (id, userId) => {
  const notification = notifications.get(id);
  if (!notification) throw new Error('Notification not found');
  if (notification.userId !== userId) throw new Error('Not authorized');
  notifications.delete(id);
  saveNotifications();
  return { message: 'Notification deleted.' };
};

exports.getUnreadCount = (userId) => {
  return [...notifications.values()].filter(n => n.userId === userId && !n.read).length;
};