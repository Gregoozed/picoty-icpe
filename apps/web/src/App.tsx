import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { AppLayout } from './layouts/AppLayout';
import { LoginPage } from './features/auth/LoginPage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { MyTestsPage } from './features/tests/MyTestsPage';
import { SitesPage } from './features/sites/SitesPage';
import { ConformityPage } from './features/conformity/ConformityPage';

function App() {
  const { user, loading, error, login, logout } = useAuth();

  if (loading) {
    return (
      <div className="min-h-svh flex items-center justify-center bg-picoty-gray-50">
        <div className="animate-spin w-10 h-10 border-4 border-picoty-red border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!user) {
    return <LoginPage onLogin={login} error={error} loading={loading} />;
  }

  const isAdmin = user.role === 'icpe_admin' || user.role === 'super_admin';

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout userName={user.name} userRole={user.role} onLogout={logout} />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/tests" element={<MyTestsPage />} />
          <Route path="/sites" element={<SitesPage />} />
          {isAdmin && <Route path="/conformity" element={<ConformityPage />} />}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
