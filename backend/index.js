const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(bodyParser.json());

const dataDirectory = path.join(__dirname, 'data');
fs.mkdirSync(dataDirectory, { recursive: true });

const usersFile = path.join(dataDirectory, 'users.json');
const notificationsFile = path.join(dataDirectory, 'notifications.json');

const savedUsers = fs.existsSync(usersFile) ? JSON.parse(fs.readFileSync(usersFile, 'utf8')) : [];
const notifications = fs.existsSync(notificationsFile) ? JSON.parse(fs.readFileSync(notificationsFile, 'utf8')) : [];
const users = new Map(savedUsers.map((user) => [user.id, user]));
const sessions = new Map();

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function publicUser(user) {
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

function saveUsers() {
  fs.writeFileSync(usersFile, JSON.stringify([...users.values()], null, 2));
}

function saveNotifications() {
  fs.writeFileSync(notificationsFile, JSON.stringify([...notifications.values()], null, 2));
}

function getSessionUser(req) {
  const token = req.headers.cookie?.match(/campusai_session=([^;]+)/)?.[1];
  const userId = token && sessions.get(token);
  return userId ? users.get(userId) : null;
}

function requireAuth(req, res, next) {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ message: 'Please log in to continue.' });
  req.user = user;
  next();
}

app.get('/api/hello', (req, res) => res.json({ message: 'Hello from CampusAI server!' }));

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const user = [...users.values()].find((candidate) => candidate.email === username || candidate.studentId === username);
  if (!user || user.passwordHash !== hashPassword(password || '')) return res.status(401).json({ message: 'Invalid email or password.' });
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, user.id);
  res.setHeader('Set-Cookie', `campusai_session=${token}; HttpOnly; SameSite=Lax; Path=/`);
  res.json({ message: 'Login successful', user: publicUser(user) });
});

app.post('/api/register', (req, res) => {
  const { name, studentId, department, email, password, role = 'student' } = req.body;
  if (!name || !studentId || !department || !email || !password) return res.status(400).json({ message: 'Complete all required fields.' });
  if ([...users.values()].some((user) => user.email === email) || [...users.values()].some((user) => user.studentId === studentId)) return res.status(409).json({ message: 'That email or student ID is already registered.' });
  const user = { id: crypto.randomUUID(), name, studentId, department, email, role: role.toLowerCase(), passwordHash: hashPassword(password) };
  users.set(user.id, user);
  saveUsers();
  res.status(201).json({ message: 'Account created. You can now log in.', user: publicUser(user) });
});

app.post('/api/logout', (req, res) => {
  const token = req.headers.cookie?.match(/campusai_session=([^;]+)/)?.[1];
  if (token) sessions.delete(token);
  res.setHeader('Set-Cookie', 'campusai_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
  res.json({ message: 'Logged out.' });
});

app.get('/api/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));
app.get('/api/resources', requireAuth, (req, res) => res.json({ resources }));

// ===== AppNotification API Routes =====

// Get all notifications for current user
app.get('/api/notifications', requireAuth, (req, res) => {
  const userNotifications = [...notifications.values()].filter(n => n.userId === req.user.id);
  res.json(userNotifications);
});

// Get unread notifications count for current user
app.get('/api/notifications/unread-count', requireAuth, (req, res) => {
  const unreadCount = [...notifications.values()].filter(n => n.userId === req.user.id && !n.read).length;
  res.json({ count: unreadCount });
});

// Mark notification as read
app.patch('/api/notifications/:id/read', requireAuth, (req, res) => {
  const { id } = req.params;
  const notification = notifications.get(id);
  if (!notification) return res.status(404).json({ message: 'Notification not found.' });
  if (notification.userId !== req.user.id) return res.status(403).json({ message: 'Not authorized to modify this notification.' });
  
  notification.read = true;
  saveNotifications();
  res.json(notification);
});

// Mark all notifications as read for current user
app.patch('/api/notifications/read-all', requireAuth, (req, res) => {
  const userNotifications = [...notifications.values()].filter(n => n.userId === req.user.id);
  userNotifications.forEach(n => n.read = true);
  saveNotifications();
  res.json({ message: 'All notifications marked as read.' });
});

// Delete notification
app.delete('/api/notifications/:id', requireAuth, (req, res) => {
  const { id } = req.params;
  const notification = notifications.get(id);
  if (!notification) return res.status(404).json({ message: 'Notification not found.' });
  if (notification.userId !== req.user.id) return res.status(403).json({ message: 'Not authorized to delete this notification.' });
  
  notifications.delete(id);
  saveNotifications();
  res.json({ message: 'Notification deleted.' });
});

// Create a new notification (admin/staff use)
app.post('/api/notifications', requireAuth, (req, res) => {
  const { title, type, description } = req.body;
  if (!title || !type) return res.status(400).json({ message: 'Title and type are required.' });
  if (!['exam', 'announcement', 'timetable', 'placement', 'document'].includes(type)) return res.status(400).json({ message: 'Invalid notification type.' });
  
  const notification = {
    id: crypto.randomUUID(),
    title,
    type,
    description,
    read: false,
    createdAt: new Date().toISOString(),
    userId: req.user.id // Could be extended to target specific users
  };
  
  notifications.set(notification.id, notification);
  saveNotifications();
  res.status(201).json(notification);
});

// ===== Mock Data for AppNotification =====

// Seed with some demo notifications
const demoNotifications = [
  {
    id: crypto.randomUUID(),
    title: 'New Placement Opportunity',
    type: 'placement',
    description: 'IT Solutions Corp is hiring for software engineering internships. Apply by next Friday.',
    read: false,
    createdAt: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
    userId: 'demo-student'
  },
  {
    id: crypto.randomUUID(),
    title: 'Exam Schedule Released',
    type: 'exam',
    description: 'Mid-semester exam schedule has been posted. Check your dashboard for details.',
    read: true,
    createdAt: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
    userId: 'demo-student'
  },
  {
    id: crypto.randomUUID(),
    title: 'Campus Maintenance Alert',
    type: 'announcement',
    description: 'Building A will be under maintenance tomorrow from 9 AM to 5 PM.',
    read: false,
    createdAt: new Date(Date.now() - 172800000).toISOString(), // 2 days ago
    userId: 'demo-student'
  }
];

if (notifications.size === 0) {
  demoNotifications.forEach(n => notifications.set(n.id, n));
  saveNotifications();
}

app.post('/api/chat', requireAuth, (req, res) => {
  const message = req.body.message?.trim();
  if (!message) return res.status(400).json({ reply: 'Tell me what you need help with.' });
  const lowerMessage = message.toLowerCase();
  let reply = 'I can help with schedules, campus resources, study planning, and student support. What would you like to explore?';
  if (lowerMessage.includes('library')) reply = 'The Digital Library is open until 10:00 PM today. I can also help you find a quiet study space.';
  if (lowerMessage.includes('event') || lowerMessage.includes('career')) reply = 'The Career Fair is this Friday at 10:00 AM in the central hall, with more than 40 employers attending.';
  if (lowerMessage.includes('wellness') || lowerMessage.includes('counsel')) reply = 'Student Wellness has confidential appointments available. You can find the booking link in Campus Resources.';
  res.json({ reply });
});

const demoUser = { id: 'demo-student', name: 'Alex Morgan', studentId: 'STU-2026-001', department: 'Computer Science', email: 'demo@college.edu', role: 'student', passwordHash: hashPassword('campus123') };
users.set(demoUser.id, demoUser);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});