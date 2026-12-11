/**
 * Routeur principal de l'application React SmartPFE.
 * Définit la mise en page globale (Navbar + Sidebar) et protège chaque route
 * selon le rôle connecté (public, étudiant, encadrant, administrateur) via ProtectedRoute.
 */
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { ProtectedRoute } from './components/ProtectedRoute';

// Public & Shared Pages
import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { ForgotPasswordPage } from './pages/public/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/public/ResetPasswordPage';
import { ProfilePage } from './pages/public/ProfilePage';

// Student Pages
import { StudentDashboard } from './pages/student/StudentDashboard';
import { MyGroupPage } from './pages/student/MyGroupPage';
import { MyProjectPage } from './pages/student/MyProjectPage';
import { DeliverablesPage } from './pages/student/DeliverablesPage';
import { StudentTasksPage } from './pages/student/StudentTasksPage';
import { DefenseViewPage } from './pages/student/DefenseViewPage';
import { Room3DPage } from './pages/student/Room3DPage';
import { StudentAttendancesPage } from './pages/student/StudentAttendancesPage';

// Supervisor Pages
import { SupervisorDashboard } from './pages/supervisor/SupervisorDashboard';
import { SupervisorGroupsPage } from './pages/supervisor/SupervisorGroupsPage';
import { SubjectProposalsPage } from './pages/supervisor/SubjectProposalsPage';
import { DeliverablesReviewPage } from './pages/supervisor/DeliverablesReviewPage';
import { DefenseGradingPage } from './pages/supervisor/DefenseGradingPage';
import { RoomRequestPage } from './pages/supervisor/RoomRequestPage';
import { StudentEvaluationPage } from './pages/supervisor/StudentEvaluationPage';
import { SupervisorGroupWorkspacePage } from './pages/supervisor/SupervisorGroupWorkspacePage';
import { SupervisorAttendancesPage } from './pages/supervisor/SupervisorAttendancesPage';

// Admin Pages
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { PendingAccountsPage } from './pages/admin/PendingAccountsPage';
import { GroupAssignmentPage } from './pages/admin/GroupAssignmentPage';
import { SchedulePlannerPage } from './pages/admin/SchedulePlannerPage';
import { RoomsManagementPage } from './pages/admin/RoomsManagementPage';
import { AlertsAuditPage } from './pages/admin/AlertsAuditPage';
import { AdminLevelRulesPage } from './pages/admin/AdminLevelRulesPage';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />
      <div className="flex-1 flex">
        {user && <Sidebar />}
        <main className="flex-1 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            {/* Public */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Profile (All authenticated roles) */}
            <Route path="/profile" element={<ProtectedRoute allowedRoles={['student', 'supervisor', 'admin']}><ProfilePage /></ProtectedRoute>} />

            {/* Student */}
            <Route path="/student" element={<ProtectedRoute allowedRoles={['student']}><StudentDashboard /></ProtectedRoute>} />
            <Route path="/student/group" element={<ProtectedRoute allowedRoles={['student']}><MyGroupPage /></ProtectedRoute>} />
            <Route path="/student/project" element={<ProtectedRoute allowedRoles={['student']}><MyProjectPage /></ProtectedRoute>} />
            <Route path="/student/deliverables" element={<ProtectedRoute allowedRoles={['student']}><DeliverablesPage /></ProtectedRoute>} />
            <Route path="/student/tasks" element={<ProtectedRoute allowedRoles={['student']}><StudentTasksPage /></ProtectedRoute>} />
            <Route path="/student/defense" element={<ProtectedRoute allowedRoles={['student']}><DefenseViewPage /></ProtectedRoute>} />
            <Route path="/student/room-3d" element={<ProtectedRoute allowedRoles={['student']}><Room3DPage /></ProtectedRoute>} />
            <Route path="/student/attendances" element={<ProtectedRoute allowedRoles={['student']}><StudentAttendancesPage /></ProtectedRoute>} />

            {/* Supervisor */}
            <Route path="/supervisor" element={<ProtectedRoute allowedRoles={['supervisor']}><SupervisorDashboard /></ProtectedRoute>} />
            <Route path="/supervisor/groups" element={<ProtectedRoute allowedRoles={['supervisor']}><SupervisorGroupsPage /></ProtectedRoute>} />
            <Route path="/supervisor/groups/:groupId" element={<ProtectedRoute allowedRoles={['supervisor']}><SupervisorGroupWorkspacePage /></ProtectedRoute>} />
            <Route path="/supervisor/proposals" element={<ProtectedRoute allowedRoles={['supervisor']}><SubjectProposalsPage /></ProtectedRoute>} />
            <Route path="/supervisor/deliverables" element={<ProtectedRoute allowedRoles={['supervisor']}><DeliverablesReviewPage /></ProtectedRoute>} />
            <Route path="/supervisor/student-evaluations" element={<ProtectedRoute allowedRoles={['supervisor']}><StudentEvaluationPage /></ProtectedRoute>} />
            <Route path="/supervisor/attendances" element={<ProtectedRoute allowedRoles={['supervisor']}><SupervisorAttendancesPage /></ProtectedRoute>} />
            <Route path="/supervisor/defenses" element={<ProtectedRoute allowedRoles={['supervisor']}><DefenseGradingPage /></ProtectedRoute>} />
            <Route path="/supervisor/room-requests" element={<ProtectedRoute allowedRoles={['supervisor']}><RoomRequestPage /></ProtectedRoute>} />

            {/* Admin */}
            <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/pending-accounts" element={<ProtectedRoute allowedRoles={['admin']}><PendingAccountsPage /></ProtectedRoute>} />
            <Route path="/admin/groups" element={<ProtectedRoute allowedRoles={['admin', 'supervisor']}><GroupAssignmentPage /></ProtectedRoute>} />
            <Route path="/admin/level-rules" element={<ProtectedRoute allowedRoles={['admin']}><AdminLevelRulesPage /></ProtectedRoute>} />
            <Route path="/admin/schedule" element={<ProtectedRoute allowedRoles={['admin']}><SchedulePlannerPage /></ProtectedRoute>} />
            <Route path="/admin/rooms" element={<ProtectedRoute allowedRoles={['admin']}><RoomsManagementPage /></ProtectedRoute>} />
            <Route path="/admin/alerts-audit" element={<ProtectedRoute allowedRoles={['admin']}><AlertsAuditPage /></ProtectedRoute>} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
