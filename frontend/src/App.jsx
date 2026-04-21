import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/layout/ProtectedRoute';
import AppShell from './components/layout/AppShell';
import ErrorBoundary from './components/layout/ErrorBoundary';
import { LoadingPage } from './components/common';

const LandingPage  = lazy(() => import('./pages/LandingPage'));
const LoginPage    = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const PlannerPage   = lazy(() => import('./pages/PlannerPage'));
const StudyDayPage  = lazy(() => import('./pages/StudyDayPage'));
const NotesLibPage  = lazy(() => import('./pages/NotesLibPage'));
const ProgressPage  = lazy(() => import('./pages/ProgressPage'));
const RemindersPage = lazy(() => import('./pages/RemindersPage'));
const AdminPage     = lazy(() => import('./pages/AdminPage'));
const SettingsPage  = lazy(() => import('./pages/SettingsPage'));

function Shell({ children }) {
  return (
    <ProtectedRoute>
      <AppShell>
        <ErrorBoundary>{children}</ErrorBoundary>
      </AppShell>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Suspense fallback={<LoadingPage />}>
          <Routes>
            <Route path="/"         element={<LandingPage />} />
            <Route path="/login"    element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/dashboard"    element={<Shell><DashboardPage /></Shell>} />
            <Route path="/planner"      element={<Shell><PlannerPage /></Shell>} />
            <Route path="/study/:dayId" element={<Shell><StudyDayPage /></Shell>} />
            <Route path="/notes"        element={<Shell><NotesLibPage /></Shell>} />
            <Route path="/progress"     element={<Shell><ProgressPage /></Shell>} />
            <Route path="/reminders"    element={<Shell><RemindersPage /></Shell>} />
            <Route path="/settings"     element={<Shell><SettingsPage /></Shell>} />
            <Route path="/admin"        element={<Shell><AdminPage /></Shell>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </ErrorBoundary>
  );
}
