import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import Layout from './Layout.jsx';
import Academics from './pages/Academics.jsx';
import AIChat from './pages/AIChat.jsx';
import Campus from './pages/Campus.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Documents from './pages/Documents.jsx';
import Exams from './pages/Exams.jsx';
import Notifications from './pages/Notifications.jsx';
import Settings from './pages/Settings.jsx';
import Timetable from './pages/Timetable.jsx';
import { apiUrl } from './lib/api.js';
import {
  BookOpen,
  ClipboardList,
  FileText,
  GraduationCap,
  MessageSquare,
  Megaphone,
  Star,
  Wallet,
} from 'lucide-react';

const STATIC_ONLY = import.meta.env.VITE_STATIC_ONLY === 'true';

const pageStyle = {
  minHeight: '100vh',
  background: 'hsl(var(--background))',
  color: 'hsl(var(--foreground))',
  padding: '32px',
  boxSizing: 'border-box',
};

const headerStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '16px',
  marginBottom: '28px',
};

const headingStyle = {
  margin: '4px 0 6px',
  fontSize: 'clamp(28px, 4vw, 42px)',
  lineHeight: '1.1',
  letterSpacing: '-1.2px',
};

const mutedStyle = {
  margin: 0,
  color: 'hsl(var(--muted-foreground))',
  fontSize: '14px',
};

const gridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
  gap: '14px',
};

const cardStyle = {
  padding: '20px',
  borderRadius: '14px',
  border: '1px solid hsl(var(--border))',
  background: 'hsl(var(--card))',
  boxShadow: '0 12px 28px rgba(0, 0, 0, 0.18)',
};

const iconStyle = {
  width: '38px',
  height: '38px',
  display: 'grid',
  placeItems: 'center',
  borderRadius: '11px',
  background: 'hsl(var(--accent))',
  color: 'hsl(var(--primary))',
  marginBottom: '14px',
};

const sectionStyle = {
  marginTop: '28px',
  padding: '24px',
  borderRadius: '16px',
  background: 'hsl(var(--primary))',
  color: 'hsl(var(--primary-foreground))',
};

function PlaceholderPage({ title, description, icon: Icon }) {
  return (
    <div style={pageStyle}>
      <div style={headerStyle}>
        <div>
          <p style={{ ...mutedStyle, color: 'hsl(var(--primary))', fontWeight: 700, textTransform: 'uppercase', fontSize: 12 }}>CampusAI</p>
          <h1 style={headingStyle}>{title}</h1>
          <p style={mutedStyle}>{description}</p>
        </div>
        {Icon && <Icon style={iconStyle} aria-hidden="true" />}
      </div>
      <div style={cardStyle}>
        <h2 style={{ margin: 0, fontSize: 20 }}>This page is ready to connect</h2>
        <p style={{ ...mutedStyle, marginTop: 8 }}>The CampusAI shell is running. Add your data and workflows to this section next.</p>
      </div>
    </div>
  );
}

function StaticOnlyPage() {
  return (
    <main style={{ ...pageStyle, display: 'grid', placeItems: 'center', textAlign: 'center' }}>
      <div style={{ maxWidth: 540 }}>
        <p style={{ ...mutedStyle, color: 'hsl(var(--primary))', fontWeight: 700, textTransform: 'uppercase', fontSize: 12 }}>CampusAI</p>
        <h1 style={headingStyle}>Static preview</h1>
        <p style={mutedStyle}>This GitHub Pages deployment does not include the CampusAI server. Sign-in and server-backed features are disabled here.</p>
      </div>
    </main>
  );
}

function AuthPage({ mode, onAuthenticate }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    studentId: '',
    department: '',
    email: '',
    identifier: '',
    password: '',
    role: 'student',
  });
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const isLogin = mode === 'login';

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setStatus('');

    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const payload = isLogin
        ? { email: form.identifier, password: form.password }
        : {
            ...form,
            email: form.email.trim(),
            name: form.name.trim(),
            studentId: form.studentId.trim(),
            department: form.department.trim(),
          };

      const response = await fetch(apiUrl(endpoint), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      const rawText = await response.text();
      let data = {};

      if (rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          data = { message: 'The backend did not return a valid API response. Check that this app is deployed with its API server.' };
        }
      }

      if (!response.ok) {
        throw new Error(data.message || `Authentication failed (${response.status}).`);
      }

      onAuthenticate?.(data.user || { email: payload.email, name: payload.name || payload.email });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setStatus(error.message || 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const updateField = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  return (
    <div style={{
      minHeight: '100vh',
      display: 'grid',
      placeItems: 'center',
      background: 'hsl(var(--background))',
      padding: '32px 20px',
    }}>
      <div style={{ width: '100%', maxWidth: 440 }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{
            width: 54,
            height: 54,
            margin: '0 auto 18px',
            borderRadius: 18,
            background: 'hsl(var(--primary))',
            display: 'grid',
            placeItems: 'center',
            color: 'hsl(var(--primary-foreground))',
            fontSize: 26,
            fontWeight: 700,
          }}>C</div>
          <h1 style={{ margin: 0, fontSize: 32, letterSpacing: '-0.8px' }}>{isLogin ? 'Welcome back' : 'Create account'}</h1>
          <p style={{ ...mutedStyle, marginTop: 8 }}>{isLogin ? 'Log in to your CampusAI account' : 'Set up your student profile'}</p>
        </div>

        <div style={{
          background: 'hsl(var(--card))',
          border: '1px solid hsl(var(--border))',
          borderRadius: 18,
          boxShadow: '0 16px 40px rgba(17, 16, 27, 0.08)',
          padding: 24,
        }}>
          <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
            {!isLogin && (
              <>
                <label style={{ display: 'grid', gap: 6, fontWeight: 600, color: 'hsl(var(--foreground))', fontSize: 13 }}>
                  Full name
                  <input value={form.name} onChange={(event) => updateField('name', event.target.value)} placeholder="Alex Morgan" style={inputStyle} required />
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <label style={{ display: 'grid', gap: 6, fontWeight: 600, color: 'hsl(var(--foreground))', fontSize: 13 }}>
                    Student ID
                    <input value={form.studentId} onChange={(event) => updateField('studentId', event.target.value)} placeholder="STU-2026-001" style={inputStyle} required />
                  </label>
                  <label style={{ display: 'grid', gap: 6, fontWeight: 600, color: 'hsl(var(--foreground))', fontSize: 13 }}>
                    Department
                    <input value={form.department} onChange={(event) => updateField('department', event.target.value)} placeholder="Computer Science" style={inputStyle} required />
                  </label>
                </div>
              </>
            )}

            <label style={{ display: 'grid', gap: 6, fontWeight: 600, color: 'hsl(var(--foreground))', fontSize: 13 }}>
              {isLogin ? 'Student ID / Email' : 'Email'}
              <input
                type={isLogin ? 'text' : 'email'}
                value={isLogin ? form.identifier : form.email}
                onChange={(event) => updateField(isLogin ? 'identifier' : 'email', event.target.value)}
                placeholder={isLogin ? 'you@college.edu or STU-2026-001' : 'you@college.edu'}
                style={inputStyle}
                required
              />
            </label>

            {!isLogin && (
              <label style={{ display: 'grid', gap: 6, fontWeight: 600, color: 'hsl(var(--foreground))', fontSize: 13 }}>
                Role
                <select value={form.role} onChange={(event) => updateField('role', event.target.value)} style={inputStyle}>
                  <option value="student">Student</option>
                  <option value="faculty">Faculty</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
            )}

            <label style={{ display: 'grid', gap: 6, fontWeight: 600, color: 'hsl(var(--foreground))', fontSize: 13 }}>
              Password
              <input type="password" value={form.password} onChange={(event) => updateField('password', event.target.value)} placeholder="••••••••" style={inputStyle} required />
            </label>

            {isLogin && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13, color: 'hsl(var(--muted-foreground))' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input type="checkbox" defaultChecked />
                  Remember me
                </label>
                <button type="button" style={{ background: 'transparent', border: 'none', color: 'hsl(var(--primary))', cursor: 'pointer', fontWeight: 600 }} onClick={() => navigate('/register')}>Create one</button>
              </div>
            )}

            <button type="submit" disabled={busy} style={{
              ...buttonStyle,
              opacity: busy ? 0.7 : 1,
            }}>
              {busy ? 'Please wait…' : (isLogin ? 'Log in' : 'Create account')}
            </button>

            {status && <div style={{ color: 'hsl(var(--destructive))', fontSize: 12, textAlign: 'center', marginTop: 4 }}>{status}</div>}
          </form>
        </div>

        <p style={{ textAlign: 'center', marginTop: 16, color: 'hsl(var(--muted-foreground))', fontSize: 13 }}>
          {isLogin ? 'Don’t have an account?' : 'Already have an account?'}{' '}
          <button type="button" onClick={() => navigate(isLogin ? '/register' : '/login')} style={{ background: 'transparent', border: 'none', color: 'hsl(var(--primary))', fontWeight: 700, cursor: 'pointer', padding: 0 }}>
            {isLogin ? 'Create one' : 'Log in'}
          </button>
        </p>
      </div>
    </div>
  );
}

const inputStyle = {
  width: '100%',
  boxSizing: 'border-box',
  border: '1px solid hsl(var(--input))',
  borderRadius: 10,
  height: 46,
  padding: '0 14px',
  fontSize: 14,
  outline: 'none',
  background: 'hsl(var(--card))',
  color: 'hsl(var(--foreground))',
};

const buttonStyle = {
  width: '100%',
  height: 46,
  border: 'none',
  borderRadius: 10,
  background: 'hsl(var(--primary))',
  color: 'hsl(var(--primary-foreground))',
  fontWeight: 700,
  cursor: 'pointer',
};

function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    if (STATIC_ONLY) return;

    let active = true;

    async function checkSession() {
      try {
        const response = await fetch(apiUrl('/api/me'), { credentials: 'include' });
        if (!active) return;
        if (response.ok) {
          const data = await response.json();
          setUser(data.user || null);
        } else {
          setUser(null);
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setCheckingAuth(false);
      }
    }

    checkSession();
    return () => { active = false; };
  }, []);

  if (STATIC_ONLY) return <StaticOnlyPage />;

  const handleLogout = async () => {
    await fetch(apiUrl('/api/logout'), { method: 'POST', credentials: 'include' });
    setUser(null);
  };

  if (checkingAuth) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'hsl(var(--primary))', fontWeight: 700, background: 'hsl(var(--background))' }}>
        Loading CampusAI…
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage mode="login" onAuthenticate={setUser} />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage mode="register" onAuthenticate={setUser} />} />
      <Route element={<Layout user={user} onLogout={handleLogout} />}>
        <Route path="/" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
        <Route path="/dashboard" element={user ? <Dashboard user={user} /> : <Navigate to="/login" replace />} />
        <Route path="/chat" element={user ? <AIChat /> : <Navigate to="/login" replace />} />
        <Route path="/academics" element={user ? <Academics /> : <Navigate to="/login" replace />} />
        <Route path="/notices" element={user ? <PlaceholderPage title="Notices" description="Stay up to date with campus announcements." icon={Megaphone} /> : <Navigate to="/login" replace />} />
        <Route path="/timetable" element={user ? <Timetable /> : <Navigate to="/login" replace />} />
        <Route path="/exams" element={user ? <Exams /> : <Navigate to="/login" replace />} />
        <Route path="/fees" element={user ? <PlaceholderPage title="Fees" description="Check fee statements and payment status." icon={Wallet} /> : <Navigate to="/login" replace />} />
        <Route path="/placements" element={user ? <PlaceholderPage title="Placements" description="Explore opportunities and placement updates." icon={GraduationCap} /> : <Navigate to="/login" replace />} />
        <Route path="/campus" element={user ? <Campus /> : <Navigate to="/login" replace />} />
        <Route path="/documents" element={user ? <Documents /> : <Navigate to="/login" replace />} />
        <Route path="/saved" element={user ? <PlaceholderPage title="Saved Answers" description="Return to answers you saved from CampusAI." icon={Star} /> : <Navigate to="/login" replace />} />
        <Route path="/settings" element={user ? <Settings /> : <Navigate to="/login" replace />} />
        <Route path="/notifications" element={user ? <Notifications /> : <Navigate to="/login" replace />} />
        <Route path="/profile" element={user ? <PlaceholderPage title="Profile" description="Manage your student profile." icon={GraduationCap} /> : <Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
      </Route>
    </Routes>
  );
}

export default App;
