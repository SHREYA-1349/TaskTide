
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import './App.css';

import { AuthProvider } from './auth/AuthContext';
import { useAuth } from './auth/useAuth';
import DashboardLayout from './layouts/DashboardLayout';
import Dashboard from './pages/Dashboard';
import MyTasks from './pages/MyTasks';
import Calendar from './pages/Calendar';
import Projects from './pages/Projects';
import GoalsHabits from './pages/GoalsHabits';
import Timetable from './pages/Timetable';
import SignIn from './pages/SignIn';
import CreateAccount from './pages/CreateAccount';
import Teams from './pages/Teams';
import Analytics from './pages/Analytics';
import Achievements from './pages/Achievements';

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="auth-route-loading" role="status">Checking your session…</div>;
  if (!user) return <Navigate to="/sign-in" replace state={{ from: location }} />;
  return children;
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="auth-route-loading" role="status">Checking your session…</div>;
  return user ? <Navigate to="/" replace /> : children;
}

function PlaceholderPage({ title }) {
  return (
      <section className="placeholder-page">
        <h1>{title}</h1>
        <p>This section is under development.</p>
      </section>
  );
}

function App() {
  return (
      <AuthProvider>
       <BrowserRouter>
        <Routes>
          <Route path="/sign-in" element={<GuestOnly><SignIn /></GuestOnly>} />
          <Route path="/create-account" element={<GuestOnly><CreateAccount /></GuestOnly>} />
          <Route element={<RequireAuth><DashboardLayout /></RequireAuth>}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/tasks" element={<MyTasks />} />
            <Route path="/timetable" element={<Timetable />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/teams" element={<Teams />} />
            <Route path="/goals" element={<GoalsHabits />} />
            <Route path="/habits" element={<Navigate to="/goals" replace />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/achievements" element={<Achievements />} />
            <Route path="/settings" element={<PlaceholderPage title="Settings" />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
       </BrowserRouter>
      </AuthProvider>
  );
}

export default App;
