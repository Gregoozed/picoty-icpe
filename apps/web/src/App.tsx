import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { AppLayout } from './layouts/AppLayout';
import { LoginPage } from './features/auth/LoginPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Loader2 } from 'lucide-react';

// Lazy-loaded pages — each chunk is loaded on first navigation
const DashboardPage = lazy(() => import('./features/dashboard/DashboardPage').then(m => ({ default: m.DashboardPage })));
const MyTestsPage = lazy(() => import('./features/tests/MyTestsPage').then(m => ({ default: m.MyTestsPage })));
const PendingTestsPage = lazy(() => import('./features/tests/PendingTestsPage').then(m => ({ default: m.PendingTestsPage })));
const SitesPage = lazy(() => import('./features/sites/SitesPage').then(m => ({ default: m.SitesPage })));
const SiteDetailPage = lazy(() => import('./features/sites/SiteDetailPage').then(m => ({ default: m.SiteDetailPage })));
const CalendarPage = lazy(() => import('./features/calendar/CalendarPage').then(m => ({ default: m.CalendarPage })));
const DocumentTreePage = lazy(() => import('./features/documents/DocumentTreePage').then(m => ({ default: m.DocumentTreePage })));
const HistoryPage = lazy(() => import('./features/history/HistoryPage').then(m => ({ default: m.HistoryPage })));
const ConformityPage = lazy(() => import('./features/conformity/ConformityPage').then(m => ({ default: m.ConformityPage })));
const TestReviewPage = lazy(() => import('./features/reviews/TestReviewPage').then(m => ({ default: m.TestReviewPage })));
const UsersPage = lazy(() => import('./features/admin/UsersPage').then(m => ({ default: m.UsersPage })));
const TestDefinitionsPage = lazy(() => import('./features/admin/test-definitions/TestDefinitionsPage').then(m => ({ default: m.TestDefinitionsPage })));
const InterventionRequestPage = lazy(() => import('./features/interventions/InterventionRequestPage').then(m => ({ default: m.InterventionRequestPage })));
const AuditPage = lazy(() => import('./features/admin/AuditPage').then(m => ({ default: m.AuditPage })));
const SupplyRequestPage = lazy(() => import('./features/supplies/SupplyRequestPage').then(m => ({ default: m.SupplyRequestPage })));
const SupplyAdminPage = lazy(() => import('./features/admin/SupplyAdminPage').then(m => ({ default: m.SupplyAdminPage })));

function PageLoader() {
  return (
    <div className="flex items-center justify-center py-20">
      <Loader2 className="w-8 h-8 animate-spin text-picoty-red" />
    </div>
  );
}

function App() {
  const { user, loading, error, login, demoLogin, logout } = useAuth();

  if (loading) {
    return (
      <div className="min-h-svh flex items-center justify-center bg-background">
        <Loader2 className="w-10 h-10 animate-spin text-picoty-red" />
      </div>
    );
  }

  if (!user) {
    return <LoginPage onLogin={login} onDemoLogin={demoLogin} error={error} loading={loading} />;
  }

  const isAdmin = user.role === 'icpe_admin' || user.role === 'super_admin';
  const userSites = user.sites ?? [];
  const defaultSiteId = userSites.length === 1 ? userSites[0].id : undefined;

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout userName={user.name} userRole={user.role} userSites={userSites} onLogout={logout} />}>
          <Route path="/" element={<ErrorBoundary><Suspense fallback={<PageLoader />}><DashboardPage userName={user.name} userRole={user.role} userSites={userSites} userEntity={user.entity} /></Suspense></ErrorBoundary>} />
          <Route path="/tests" element={<ErrorBoundary><Suspense fallback={<PageLoader />}><MyTestsPage /></Suspense></ErrorBoundary>} />
          <Route path="/calendar" element={<ErrorBoundary><Suspense fallback={<PageLoader />}><CalendarPage /></Suspense></ErrorBoundary>} />
          {isAdmin && <Route path="/pending-tests" element={<ErrorBoundary><Suspense fallback={<PageLoader />}><PendingTestsPage /></Suspense></ErrorBoundary>} />}
          {isAdmin && <Route path="/sites" element={<ErrorBoundary><Suspense fallback={<PageLoader />}><SitesPage /></Suspense></ErrorBoundary>} />}
          <Route path="/sites/:id" element={<ErrorBoundary><Suspense fallback={<PageLoader />}><SiteDetailPage /></Suspense></ErrorBoundary>} />
          {isAdmin && <Route path="/admin/users" element={<ErrorBoundary><Suspense fallback={<PageLoader />}><UsersPage /></Suspense></ErrorBoundary>} />}
          {isAdmin && <Route path="/admin/tests" element={<ErrorBoundary><Suspense fallback={<PageLoader />}><TestDefinitionsPage /></Suspense></ErrorBoundary>} />}
          {isAdmin && <Route path="/admin/audit" element={<ErrorBoundary><Suspense fallback={<PageLoader />}><AuditPage /></Suspense></ErrorBoundary>} />}
          <Route path="/documents" element={
            !isAdmin && defaultSiteId
              ? <Navigate to={`/documents/${defaultSiteId}`} replace />
              : <ErrorBoundary><Suspense fallback={<PageLoader />}><DocumentTreePage /></Suspense></ErrorBoundary>
          } />
          <Route path="/documents/:siteId" element={<ErrorBoundary><Suspense fallback={<PageLoader />}><DocumentTreePage /></Suspense></ErrorBoundary>} />
          <Route path="/history" element={<ErrorBoundary><Suspense fallback={<PageLoader />}><HistoryPage /></Suspense></ErrorBoundary>} />
          {isAdmin && <Route path="/reviews" element={<ErrorBoundary><Suspense fallback={<PageLoader />}><TestReviewPage /></Suspense></ErrorBoundary>} />}
          {isAdmin && <Route path="/conformity" element={<ErrorBoundary><Suspense fallback={<PageLoader />}><ConformityPage /></Suspense></ErrorBoundary>} />}
          <Route path="/interventions/new" element={<ErrorBoundary><Suspense fallback={<PageLoader />}><InterventionRequestPage /></Suspense></ErrorBoundary>} />
          <Route path="/supplies" element={<ErrorBoundary><Suspense fallback={<PageLoader />}><SupplyRequestPage /></Suspense></ErrorBoundary>} />
          {isAdmin && <Route path="/admin/supplies" element={<ErrorBoundary><Suspense fallback={<PageLoader />}><SupplyAdminPage /></Suspense></ErrorBoundary>} />}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
