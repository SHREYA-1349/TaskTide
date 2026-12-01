
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';

import DashboardLayout from './layouts/DashboardLayout';
import Dashboard from './pages/Dashboard';
import MyTasks from './pages/MyTasks';
import Calendar from './pages/Calendar';
import Projects from './pages/Projects';
import GoalsHabits from './pages/GoalsHabits';
import Timetable from './pages/Timetable';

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
      <BrowserRouter>
        <Routes>
          <Route element={<DashboardLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/tasks" element={<MyTasks />} />
            <Route path="/timetable" element={<Timetable />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/teams" element={<PlaceholderPage title="Teams" />} />
            <Route path="/goals" element={<GoalsHabits />} />
            <Route path="/habits" element={<Navigate to="/goals" replace />} />
            <Route path="/analytics" element={<PlaceholderPage title="Analytics" />} />
            <Route path="/achievements" element={<PlaceholderPage title="Achievements" />} />
            <Route path="/settings" element={<PlaceholderPage title="Settings" />} />
          </Route>
        </Routes>
      </BrowserRouter>
  );
}

export default App;
