import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from '@/stores/auth';
import { VerifyEmailPage } from '@/pages/VerifyEmailPage';
import { LoadingSpinner } from '@/components/ui/Primitives';
import { AppShell } from '@/layouts/AppShell';
import { LandingPage } from '@/pages/LandingPage';
import { ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage } from '@/pages/AuthPages';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { NoteDetailPage, NotesPage } from '@/pages/NotesPages';
import {
  AdminPage,
  AiPage,
  AnalyticsPage,
  BookmarksPage,
  CalendarPage,
  DsaPage,
  GithubPage,
  LearningPage,
  NotificationsPage,
  ProfilePage,
  ProjectDetailPage,
  ProjectsPage,
  PublicProfilePage,
  SettingsPage,
  SnippetDetailPage,
  SnippetsPage,
  TasksPage,
} from '@/pages/ModulesPages';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner label="Checking session" />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function OnboardingGate() {
  const { user } = useAuth();
  if (!user?.onboardingCompleted) return <Navigate to="/onboarding" replace />;
  return <Outlet />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/u/:username" element={<PublicProfilePage />} />

      <Route
        path="/onboarding"
        element={
          <ProtectedRoute>
            <OnboardingPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <OnboardingGate />
          </ProtectedRoute>
        }
      >
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="learning" element={<LearningPage />} />
          <Route path="dsa" element={<DsaPage />} />
          <Route path="notes" element={<NotesPage />} />
          <Route path="notes/:id" element={<NoteDetailPage />} />
          <Route path="snippets" element={<SnippetsPage />} />
          <Route path="snippets/:id" element={<SnippetDetailPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="projects/:id" element={<ProjectDetailPage />} />
          <Route path="tasks" element={<TasksPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="bookmarks" element={<BookmarksPage />} />
          <Route path="github" element={<GithubPage />} />
          <Route path="ai" element={<AiPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="admin" element={<AdminPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
