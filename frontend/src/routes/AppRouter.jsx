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

import { Card, CardBody, Button } from '../components/ui';

function PendingPortalNotice({ title, phase }) {
  return (
    <Card>
      <CardBody className="space-y-3 py-8 text-center">
        <h1 className="text-xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-600">
          Your session is authenticated. This administration portal view will be built
          in {phase}.
        </p>
        <div>
          <Button to="/" variant="outline">
            Return to Public Home
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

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

        {/* Staff Portals (scheduled for Phases 4 & 5) */}
        <Route element={<ProtectedRoute allowedRoles={['kebele_admin']} />}>
          <Route element={<PortalLayout />}>
            <Route
              path="/kebele/dashboard"
              element={<PendingPortalNotice title="Kebele Administration Portal" phase="Phase 4" />}
            />
          </Route>
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['department_officer']} />}>
          <Route element={<PortalLayout />}>
            <Route
              path="/officer/dashboard"
              element={<PendingPortalNotice title="Department Officer Portal" phase="Phase 4" />}
            />
          </Route>
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['city_admin']} />}>
          <Route element={<PortalLayout />}>
            <Route
              path="/city/dashboard"
              element={<PendingPortalNotice title="City Administration Portal" phase="Phase 5" />}
            />
          </Route>
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['system_admin']} />}>
          <Route element={<PortalLayout />}>
            <Route
              path="/system/dashboard"
              element={<PendingPortalNotice title="System Administration Portal" phase="Phase 5" />}
            />
          </Route>
        </Route>

        <Route element={<PublicLayout />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
