/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { Layout } from './components/Layout';
import { PasswordChangeModal } from './components/PasswordChangeModal';
import { SystemErrorBoundary } from './components/SystemErrorBoundary';
import { SystemMaintenanceView } from './components/SystemMaintenanceView';
import { OsaProvider, useOsa } from './context/OsaContext';
import { AboutPage } from './pages/AboutPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { ContactPage } from './pages/ContactPage';
import { DormitoryPage } from './pages/DormitoryPage';
import { DownloadsPage } from './pages/DownloadsPage';
import { EnrollmentPage } from './pages/EnrollmentPage';
import { FacultyPortalPage } from './pages/FacultyPortalPage';
import { HomePage } from './pages/HomePage';
import { IdClearancesPage } from './pages/IdClearancesPage';
import { LoginPage } from './pages/LoginPage';
import { OrganizationsPage } from './pages/OrganizationsPage';
import { ScholarshipsPage } from './pages/ScholarshipsPage';
import { SchoolChatbotPage } from './pages/SchoolChatbotPage';
import { StudentPortalPage } from './pages/StudentPortalPage';
import { StudentServicesPage } from './pages/StudentServicesPage';
import { WelfarePage } from './pages/WelfarePage';

function AppRouter() {
  const {
    currentPage,
    pendingAnchor,
    clearPendingAnchor,
    currentUser,
    settings,
    authLoading,
    dataLoading,
    connectionError,
    refreshData,
    login,
    logout,
  } = useOsa();

  useEffect(() => {
    if (!pendingAnchor) return;
    if (
      pendingAnchor === 'activities' ||
      pendingAnchor === 'announcements' ||
      pendingAnchor === 'welfare-forms'
    ) {
      const timer = setTimeout(() => {
        const target = document.getElementById(pendingAnchor);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        clearPendingAnchor();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [currentPage, pendingAnchor, clearPendingAnchor]);

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <HomePage />;
      case 'about':
        return <AboutPage />;
      case 'services':
        return <StudentServicesPage />;
      case 'enrollment':
        return <EnrollmentPage />;
      case 'scholarships':
        return <ScholarshipsPage />;
      case 'organizations':
        return <OrganizationsPage />;
      case 'dormitory':
        return <DormitoryPage />;
      case 'id-clearances':
        return <IdClearancesPage />;
      case 'welfare':
        return <WelfarePage />;
      case 'downloads':
        return <DownloadsPage />;
      case 'chatbot':
        return <SchoolChatbotPage />;
      case 'contact':
        return <ContactPage />;
      case 'login':
        return <LoginPage />;
      case 'login-student':
        return <LoginPage portalRole="student" />;
      case 'login-faculty':
        return <LoginPage portalRole="faculty" />;
      case 'login-admin':
        return <LoginPage portalRole="admin" />;
      case 'student-portal':
        return <StudentPortalPage />;
      case 'faculty-portal':
        return <FacultyPortalPage />;
      case 'admin-dashboard':
        return <AdminDashboardPage />;
      default:
        return <HomePage />;
    }
  };

  if (connectionError) {
    return (
      <SystemMaintenanceView
        reason="offline"
        settings={settings}
        errorDetail={connectionError}
        onRetry={refreshData}
      />
    );
  }

  if (!authLoading && !dataLoading && settings.maintenanceMode && currentUser?.role !== 'admin') {
    return (
      <SystemMaintenanceView
        reason="maintenance"
        settings={settings}
        currentUser={currentUser}
        onRetry={refreshData}
        onAdminLogin={login}
        onLogout={logout}
      />
    );
  }

  return (
    <Layout>
      {currentUser?.mustChangePassword && <PasswordChangeModal forced />}
      {renderPage()}
    </Layout>
  );
}

export default function App() {
  return (
    <SystemErrorBoundary>
      <OsaProvider>
        <AppRouter />
      </OsaProvider>
    </SystemErrorBoundary>
  );
}
