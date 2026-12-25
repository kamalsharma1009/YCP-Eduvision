import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './lib/auth';
import { ToastProvider } from './components/ui/Toast';
import { ProtectedRoute } from './components/shared/ProtectedRoute';
import { ErrorBoundary } from './components/shared/ErrorBoundary';
import { DashboardSkeleton } from './components/ui/Skeleton';

import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';

import { StudentDashboard } from './pages/student/StudentDashboard';
import { ClassesAndSubjects } from './pages/student/ClassesAndSubjects';
import { AcademicRecords } from './pages/student/AcademicRecords';
import { AnnouncementsPage } from './pages/student/AnnouncementsPage';

import { EvaluationHistoryPage } from './pages/evaluation/EvaluationHistoryPage';
import { EvaluationDetailPage } from './pages/evaluation/EvaluationDetailPage';
import { StudentAssignmentsPage } from './pages/assignments/StudentAssignmentsPage';
import { AssignmentDetailPage } from './pages/assignments/AssignmentDetailPage';

import { CodingExamListPage } from './pages/coding/CodingExamListPage';
import { MarketplaceHomePage } from './pages/marketplace/MarketplaceHomePage';
import { ListingDetailPage } from './pages/marketplace/ListingDetailPage';
import { WishlistPage } from './pages/marketplace/WishlistPage';

import { TeacherDashboard } from './pages/teacher/TeacherDashboard';
import { AssessmentCreatePage } from './pages/teacher/AssessmentCreatePage';

import { ProfileSettingsPage } from './pages/common/ProfileSettingsPage';
import { NotificationsPage } from './pages/common/NotificationsPage';
import { HelpPage } from './pages/common/HelpPage';
import { UnauthorizedPage, NotFoundPage, ErrorPage } from './pages/common/ErrorPages';

const CodingExamEditorPage = lazy(() =>
  import('./pages/coding/CodingExamEditorPage').then((m) => ({ default: m.CodingExamEditorPage }))
);
const TeacherReviewPanelPage = lazy(() =>
  import('./pages/teacher/TeacherReviewPanelPage').then((m) => ({ default: m.TeacherReviewPanelPage }))
);
const TeacherAssignmentsPage = lazy(() =>
  import('./pages/teacher/TeacherAssignmentsPage').then((m) => ({ default: m.TeacherAssignmentsPage }))
);
const TeacherAssignmentCreatePage = lazy(() =>
  import('./pages/teacher/TeacherAssignmentCreatePage').then((m) => ({ default: m.TeacherAssignmentCreatePage }))
);
const TeacherEvaluationWorkspacePage = lazy(() =>
  import('./pages/teacher/TeacherEvaluationWorkspacePage').then((m) => ({ default: m.TeacherEvaluationWorkspacePage }))
);
const TeacherCodingExamsPage = lazy(() =>
  import('./pages/teacher/TeacherCodingExamsPage').then((m) => ({ default: m.TeacherCodingExamsPage }))
);
const AdminDashboard = lazy(() =>
  import('./pages/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const AdminUsersPage = lazy(() =>
  import('./pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminAcademicsPage = lazy(() =>
  import('./pages/admin/AdminAcademicsPage').then((m) => ({ default: m.AdminAcademicsPage }))
);
const AdminModerationPage = lazy(() =>
  import('./pages/admin/AdminModerationPage').then((m) => ({ default: m.AdminModerationPage }))
);
const AdminAuditLogsPage = lazy(() =>
  import('./pages/admin/AdminAuditLogsPage').then((m) => ({ default: m.AdminAuditLogsPage }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30000,
    },
  },
});

function PageLoader() {
  return (
    <div className="min-h-screen bg-ivory p-8 max-w-5xl mx-auto">
      <DashboardSkeleton />
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <ToastProvider>
              <BrowserRouter>
                <Suspense fallback={<PageLoader />}>
                  <Routes>
                    {/* Public */}
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/reset-password" element={<ResetPasswordPage />} />

                    {/* Student */}
                    <Route
                      path="/student/dashboard"
                      element={
                        <ProtectedRoute allowedRoles={['STUDENT']}>
                          <StudentDashboard />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/student/classes"
                      element={
                        <ProtectedRoute allowedRoles={['STUDENT', 'TEACHER', 'ADMIN']}>
                          <ClassesAndSubjects />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/student/records"
                      element={
                        <ProtectedRoute allowedRoles={['STUDENT']}>
                          <AcademicRecords />
                        </ProtectedRoute>
                      }
                    />

                    {/* Assignments (Primary Workflow) */}
                    <Route
                      path="/assignments"
                      element={
                        <ProtectedRoute allowedRoles={['STUDENT', 'TEACHER', 'ADMIN']}>
                          <StudentAssignmentsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/assignments/:id"
                      element={
                        <ProtectedRoute allowedRoles={['STUDENT', 'TEACHER', 'ADMIN']}>
                          <AssignmentDetailPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* Legacy Evaluations */}
                    <Route
                      path="/evaluations"
                      element={
                        <ProtectedRoute allowedRoles={['STUDENT', 'TEACHER', 'ADMIN']}>
                          <EvaluationHistoryPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/evaluations/:id"
                      element={
                        <ProtectedRoute allowedRoles={['STUDENT', 'TEACHER', 'ADMIN']}>
                          <EvaluationDetailPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* Coding Exams */}
                    <Route
                      path="/coding"
                      element={
                        <ProtectedRoute allowedRoles={['STUDENT', 'TEACHER', 'ADMIN']}>
                          <CodingExamListPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/coding/:id"
                      element={
                        <ProtectedRoute allowedRoles={['STUDENT', 'TEACHER', 'ADMIN']}>
                          <CodingExamEditorPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* Marketplace */}
                    <Route
                      path="/marketplace"
                      element={
                        <ProtectedRoute allowedRoles={['STUDENT', 'TEACHER', 'ADMIN']}>
                          <MarketplaceHomePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/marketplace/wishlist"
                      element={
                        <ProtectedRoute allowedRoles={['STUDENT', 'TEACHER', 'ADMIN']}>
                          <WishlistPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/marketplace/:id"
                      element={
                        <ProtectedRoute allowedRoles={['STUDENT', 'TEACHER', 'ADMIN']}>
                          <ListingDetailPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* Teacher */}
                    <Route
                      path="/teacher/dashboard"
                      element={
                        <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
                          <TeacherDashboard />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/teacher/classes"
                      element={
                        <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
                          <ClassesAndSubjects />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/teacher/assignments"
                      element={
                        <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
                          <TeacherAssignmentsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/teacher/assignments/new"
                      element={
                        <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
                          <TeacherAssignmentCreatePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/teacher/assignments/review"
                      element={
                        <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
                          <TeacherEvaluationWorkspacePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/teacher/assessments/new"
                      element={
                        <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
                          <AssessmentCreatePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/teacher/reviews"
                      element={
                        <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
                          <TeacherReviewPanelPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/teacher/coding-exams"
                      element={
                        <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
                          <TeacherCodingExamsPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* Admin */}
                    <Route
                      path="/admin/dashboard"
                      element={
                        <ProtectedRoute allowedRoles={['ADMIN']}>
                          <AdminDashboard />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/users"
                      element={
                        <ProtectedRoute allowedRoles={['ADMIN']}>
                          <AdminUsersPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/academics"
                      element={
                        <ProtectedRoute allowedRoles={['ADMIN']}>
                          <AdminAcademicsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/moderation"
                      element={
                        <ProtectedRoute allowedRoles={['ADMIN']}>
                          <AdminModerationPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/audit-logs"
                      element={
                        <ProtectedRoute allowedRoles={['ADMIN']}>
                          <AdminAuditLogsPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* Common Authenticated */}
                    <Route
                      path="/announcements"
                      element={
                        <ProtectedRoute>
                          <AnnouncementsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/settings"
                      element={
                        <ProtectedRoute>
                          <ProfileSettingsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/notifications"
                      element={
                        <ProtectedRoute>
                          <NotificationsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/help"
                      element={
                        <ProtectedRoute>
                          <HelpPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* Error Routes */}
                    <Route path="/unauthorized" element={<UnauthorizedPage />} />
                    <Route path="/error" element={<ErrorPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </Suspense>
              </BrowserRouter>
            </ToastProvider>
          </AuthProvider>
        </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
