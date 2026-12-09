import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import PageHeader from "@/components/PageHeader";
import { CheckCheck, Trash2, Bell } from "lucide-react";
import { apiUrl } from "@/lib/api";

/**
 * @typedef {Object} Notification
 * @property {string} id
 * @property {string} title
 * @property {string} description
 * @property {string} type
 * @property {boolean} read
 * @property {string} createdAt
 */

export default function Notifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState(/** @type {Notification[]} */ ([]));
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetchNotifications();
    fetchUnreadCount();
  }, []);

  const fetchNotifications = async () => {
    try {
      const response = await fetch(apiUrl(`/api/notifications`), { credentials: "include" });
      if (response.ok) {
        const data = await response.json();
        setNotifications(data);
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
      // Fallback to empty array on error
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchUnreadCount = async () => {
    try {
      const response = await fetch(apiUrl(`/api/notifications/unread-count`), { credentials: "include" });
      if (response.ok) {
        const data = await response.json();
        setUnreadCount(data.count);
      }
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
      setUnreadCount(0);
    }
  };

  const markAsRead = async (/** @type {string} */ id) => {
    try {
      const response = await fetch(apiUrl(`/api/notifications/${id}/read`), {
        method: 'PATCH',
        credentials: "include",
      });
      if (response.ok) {
        const updatedNotification = /** @type {Notification} */ (await response.json());
        setNotifications((/** @type {Notification[]} */ prev) =>
          prev.map((n) => n.id === id ? updatedNotification : n)
        );
        setUnreadCount((/** @type {number} */ prev) => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const response = await fetch(apiUrl(`/api/notifications/read-all`), {
        method: 'PATCH',
        credentials: "include",
      });
      if (response.ok) {
        const updatedNotifications = await response.json();
        setNotifications((/** @type {Notification[]} */ prev) =>
          prev.map((n) => ({ ...n, read: true, ...updatedNotifications }))
        );
        setUnreadCount(0);
      }
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
    }
  };

  const deleteNotification = async (/** @type {string} */ id) => {
    try {
      const response = await fetch(apiUrl(`/api/notifications/${id}`), {
        method: 'DELETE',
        credentials: "include",
      });
      if (response.ok) {
        setNotifications((/** @type {Notification[]} */ prev) => prev.filter((n) => n.id !== id));
        const deletedNotif = /** @type {Notification | undefined} */ (notifications.find((n) => n.id === id));
        if (deletedNotif && !deletedNotif.read) {
          setUnreadCount((/** @type {number} */ prev) => Math.max(0, prev - 1));
        }
      }
    } catch (error) {
      console.error('Failed to delete notification:', error);
    }
  };

  const getTypeColor = (/** @type {string} */ type) => {
    /** @type {{ [key: string]: string }} */
    const colors = {
      exam: 'from-red-500 to-rose-500',
      announcement: 'from-amber-500 to-orange-500',
      timetable: 'from-sky-500 to-cyan-500',
      placement: 'from-emerald-500 to-green-500',
      document: 'from-amber-500 to-yellow-500'
    };
    return colors[type] || 'from-gray-500 to-slate-500';
  };

  const getTypeIcon = (/** @type {string} */ type) => {
    /** @type {{ [key: string]: string }} */
    const icons = {
      exam: '📝',
      announcement: '📢',
      timetable: '📅',
      placement: '💼',
      document: '📄'
    };
    return icons[type] || '🔔';
  };

  return (
    <div className="px-4 md:px-8 py-6 md:py-8 max-w-4xl mx-auto">
      <PageHeader
        icon={Bell}
        title="Notifications"
        subtitle="Manage your app notifications and alerts"
        action={
          <button
            onClick={() => navigate("/dashboard")}
            className="inline-flex items-center gap-2 rounded-xl bg-primary text-white text-sm font-medium px-4 py-2.5 shadow-sm"
          >
            View Dashboard
          </button>
        }
      />

      {/* Stats and Actions Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'} • {notifications.length} total
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-muted hover:bg-muted/80 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <CheckCheck className="w-4 h-4" />
            Mark all as read
          </button>
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-2xl border border-border p-6 bg-card animate-pulse">
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-xl bg-muted" />
                <div className="flex-1 space-y-3">
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        /* Empty State */
        <div className="rounded-2xl border border-dashed border-border p-12 text-center bg-card">
          <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
            <Bell className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="font-display text-lg font-semibold mb-2">No notifications yet</h3>
          <p className="text-muted-foreground mb-4">You're all caught up! New notifications will appear here.</p>
          <button
            onClick={() => navigate("/dashboard")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            View Dashboard for notices
          </button>
        </div>
      ) : (
        /* Notifications List */
        <div className="space-y-4">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className={`group relative rounded-2xl border transition-all duration-200 hover:shadow-md ${notification.read 
                ? 'border-border bg-card' 
                : 'border-primary/20 bg-primary/5 shadow-sm'}
              `}
            >
              <div className="p-6">
                <div className="flex gap-4">
                  {/* Icon */}
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${getTypeColor(notification.type)} flex items-center justify-center text-white text-xl shrink-0`}
                  >
                    {getTypeIcon(notification.type)}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-1">
                      <h3 className={`font-display text-base font-semibold truncate ${notification.read ? 'text-foreground' : 'text-foreground'}`}
                      >
                        {notification.title}
                      </h3>
                      <div className="flex items-center gap-2 ml-4 shrink-0">
                        {!notification.read && (
                          <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                        )}
                        <span className="text-xs text-muted-foreground">
                          {new Date(notification.createdAt).toLocaleDateString('en-US', { 
                            month: 'short', 
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                    </div>

                    <p className={`text-sm mt-1 line-clamp-2 ${notification.read ? 'text-muted-foreground' : 'text-foreground'}`}
                    >
                      {notification.description}
                    </p>

                    <div className="flex items-center gap-3 mt-3">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-${getTypeColor(notification.type).split(' ')[0].replace('from-', '')}/10 text-${getTypeColor(notification.type).split(' ')[1].replace('to-', '')}/70`}
                      >
                        {notification.type}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-2 ml-4 shrink-0">
                    {!notification.read && (
                      <button
                        onClick={() => markAsRead(notification.id)}
                        className="p-2 rounded-lg bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                        title="Mark as read"
                      >
                        <CheckCheck className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => deleteNotification(notification.id)}
                      className="p-2 rounded-lg bg-muted/50 hover:bg-destructive/10 hover:text-destructive text-muted-foreground transition-colors"
                      title="Delete notification"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Footer Actions */}
       {notifications.length > 0 && (
         <div className="mt-8 flex justify-center">
           <button
             onClick={() => {
               if (window.confirm('Are you sure you want to delete all notifications? This cannot be undone.')) {
                 notifications.forEach(n => fetch(apiUrl(`/api/notifications/${n.id}`), { method: 'DELETE', credentials: "include" }));
               }
             }}
           >
             Clear all notifications
           </button>
           
           {/* Login Button */}
           <button
             onClick={() => navigate('/login')}
             className="ml-4 px-4 py-2 rounded-md bg-primary text-white font-medium hover:bg-primary/90 transition-colors"
           >
             Sign In
           </button>
         </div>
       )}
    </div>
  );
}