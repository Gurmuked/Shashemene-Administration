import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { PortalLayout } from '../layouts/PortalLayout';
import { ProtectedRoute } from './ProtectedRoute';

import { HomePage } from '../pages/public/HomePage';
import { AboutPage } from '../pages/public/AboutPage';
import { HowItWorksPage } from '../pages/public/HowItWorksPage';
import { CategoriesPage } from '../pages/public/CategoriesPage';
import { PublicAnnouncementsPage } from '../pages/public/PublicAnnouncementsPage';
import { TrackPublicPage } from '../pages/public/TrackPublicPage';
import { HelpContactPage } from '../pages/public/HelpContactPage';
import { LoginPage } from '../pages/public/LoginPage';
import { RegisterPage } from '../pages/public/RegisterPage';
import {
  ForgotPasswordPage,
  ResetPasswordPage,
} from '../pages/public/PasswordResetPages';
import { NotFoundPage } from '../pages/public/NotFoundPage';

import { CitizenDashboardPage } from '../pages/citizen/CitizenDashboardPage';
import { ReportProblemPage } from '../pages/citizen/ReportProblemPage';
import { MyComplaintsPage } from '../pages/citizen/MyComplaintsPage';
import { CitizenComplaintDetailPage } from '../pages/citizen/CitizenComplaintDetailPage';
import { CitizenNotificationsPage } from '../pages/citizen/CitizenNotificationsPage';
import { CitizenProfilePage } from '../pages/citizen/CitizenProfilePage';

import { KebeleDashboardPage } from '../pages/kebele/KebeleDashboardPage';
import { KebeleIncomingPage } from '../pages/kebele/KebeleIncomingPage';
import { KebeleComplaintDetailPage } from '../pages/kebele/KebeleComplaintDetailPage';
import { KebeleAssignmentsPage } from '../pages/kebele/KebeleAssignmentsPage';
import { KebeleOfficersPage } from '../pages/kebele/KebeleOfficersPage';
import { KebeleDepartmentsPage } from '../pages/kebele/KebeleDepartmentsPage';
import { KebeleEscalationsPage } from '../pages/kebele/KebeleEscalationsPage';
import { KebeleReportsPage } from '../pages/kebele/KebeleReportsPage';

import { OfficerDashboardPage } from '../pages/officer/OfficerDashboardPage';
import { OfficerCasesPage } from '../pages/officer/OfficerCasesPage';
import { OfficerCaseDetailPage } from '../pages/officer/OfficerCaseDetailPage';

import { CityDashboardPage } from '../pages/city-admin/CityDashboardPage';
import { CityAllComplaintsPage } from '../pages/city-admin/CityAllComplaintsPage';
import { CityComplaintDetailPage } from '../pages/city-admin/CityComplaintDetailPage';
import { CityKebelesPage } from '../pages/city-admin/CityKebelesPage';
import { CityDepartmentsPage } from '../pages/city-admin/CityDepartmentsPage';
import { CityEscalationsPage } from '../pages/city-admin/CityEscalationsPage';
import { CityUsersPage } from '../pages/city-admin/CityUsersPage';
import { CityAnalyticsPage } from '../pages/city-admin/CityAnalyticsPage';
import { CityAuditLogsPage } from '../pages/city-admin/CityAuditLogsPage';
import { CityConfigPage } from '../pages/city-admin/CityConfigPage';

import { SystemDashboardPage } from '../pages/system-admin/SystemDashboardPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public website */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/announcements" element={<PublicAnnouncementsPage />} />
          <Route path="/track" element={<TrackPublicPage />} />
          <Route path="/help" element={<HelpContactPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>

        {/* Citizen Portal */}
        <Route element={<ProtectedRoute allowedRoles={['citizen']} />}>
          <Route element={<PortalLayout />}>
            <Route path="/citizen/dashboard" element={<CitizenDashboardPage />} />
            <Route path="/citizen/report" element={<ReportProblemPage />} />
            <Route path="/citizen/complaints" element={<MyComplaintsPage />} />
            <Route
              path="/citizen/complaints/:id"
              element={<CitizenComplaintDetailPage />}
            />
            <Route path="/citizen/track" element={<TrackPublicPage />} />
            <Route
              path="/citizen/notifications"
              element={<CitizenNotificationsPage />}
            />
            <Route path="/citizen/profile" element={<CitizenProfilePage />} />
          </Route>
        </Route>

        {/* Kebele Administration Portal */}
        <Route element={<ProtectedRoute allowedRoles={['kebele_admin']} />}>
          <Route element={<PortalLayout />}>
            <Route path="/kebele/dashboard" element={<KebeleDashboardPage />} />
            <Route path="/kebele/complaints" element={<KebeleIncomingPage />} />
            <Route
              path="/kebele/complaints/:id"
              element={<KebeleComplaintDetailPage />}
            />
            <Route path="/kebele/assignments" element={<KebeleAssignmentsPage />} />
            <Route path="/kebele/officers" element={<KebeleOfficersPage />} />
            <Route path="/kebele/departments" element={<KebeleDepartmentsPage />} />
            <Route path="/kebele/escalations" element={<KebeleEscalationsPage />} />
            <Route path="/kebele/reports" element={<KebeleReportsPage />} />
            <Route
              path="/kebele/notifications"
              element={<CitizenNotificationsPage />}
            />
            <Route path="/kebele/profile" element={<CitizenProfilePage />} />
          </Route>
        </Route>

        {/* Department Officer Portal */}
        <Route element={<ProtectedRoute allowedRoles={['department_officer']} />}>
          <Route element={<PortalLayout />}>
            <Route path="/officer/dashboard" element={<OfficerDashboardPage />} />
            <Route path="/officer/cases" element={<OfficerCasesPage />} />
            <Route path="/officer/cases/:id" element={<OfficerCaseDetailPage />} />
            <Route
              path="/officer/notifications"
              element={<CitizenNotificationsPage />}
            />
            <Route path="/officer/profile" element={<CitizenProfilePage />} />
          </Route>
        </Route>
        {/* City Administration Portal */}
        <Route element={<ProtectedRoute allowedRoles={['city_admin']} />}>
          <Route element={<PortalLayout />}>
            <Route path="/city/dashboard" element={<CityDashboardPage />} />
            <Route path="/city/complaints" element={<CityAllComplaintsPage />} />
            <Route
              path="/city/complaints/:id"
              element={<CityComplaintDetailPage />}
            />
            <Route path="/city/kebeles" element={<CityKebelesPage />} />
            <Route path="/city/departments" element={<CityDepartmentsPage />} />
            <Route path="/city/escalations" element={<CityEscalationsPage />} />
            <Route path="/city/users" element={<CityUsersPage />} />
            <Route path="/city/analytics" element={<CityAnalyticsPage />} />
            <Route path="/city/audit-logs" element={<CityAuditLogsPage />} />
            <Route path="/city/config" element={<CityConfigPage />} />
            <Route
              path="/city/notifications"
              element={<CitizenNotificationsPage />}
            />
            <Route path="/city/profile" element={<CitizenProfilePage />} />
          </Route>
        </Route>

        {/* System Administration Portal */}
        <Route element={<ProtectedRoute allowedRoles={['system_admin']} />}>
          <Route element={<PortalLayout />}>
            <Route path="/system/dashboard" element={<SystemDashboardPage />} />
            <Route path="/system/users" element={<CityUsersPage />} />
            <Route path="/system/audit-logs" element={<CityAuditLogsPage />} />
            <Route path="/system/config" element={<CityConfigPage />} />
            <Route path="/system/profile" element={<CitizenProfilePage />} />
          </Route>
        </Route>

        <Route element={<PublicLayout />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
