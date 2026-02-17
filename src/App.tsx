import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Registration from './pages/public/Registration';
import EmailVerification from './pages/public/EmailVerification';
import Login from './pages/public/Login';
import Dashboard from './pages/participant/Dashboard';
import CreateTeam from './pages/participant/CreateTeam';
import Checkpoints from './pages/participant/Checkpoints';
import AdminDashboard from './pages/admin/AdminDashboard';
import TeamManagement from './pages/admin/TeamManagement';
import JuryDashboard from './pages/jury/JuryDashboard';
import ProjectReview from './pages/jury/ProjectReview';
import './App.css';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

function AppHeader() {
  const { isAuthenticated, participant, logout } = useAuth();
  const location = useLocation();

  const isAdmin = location.pathname.startsWith('/admin');
  const isJury = location.pathname.startsWith('/jury');

  return (
    <header className="app-header">
      <div className="header-content">
        <Link to="/" className="logo">AITK Hackathon</Link>
        <nav className="nav-links">
          {isAuthenticated && !isAdmin && !isJury && (
            <>
              <Link to="/dashboard">Панель</Link>
              <Link to="/checkpoints">Чекпоинты</Link>
            </>
          )}
          {isAdmin && (
            <Link to="/admin">Админ панель</Link>
          )}
          {isJury && (
            <Link to="/jury">Жюри</Link>
          )}
        </nav>
        <div className="header-right">
          {isAuthenticated ? (
            <>
              <span className="user-name">{participant?.full_name}</span>
              <button onClick={logout} className="btn-logout">Выйти</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-link">Войти</Link>
              <Link to="/register" className="btn-primary-link">Регистрация</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="app">
          <AppHeader />
          <main className="main-content">
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<Navigate to="/login" replace />} />
              <Route path="/register" element={<Registration />} />
              <Route path="/verify-email" element={<EmailVerification />} />
              <Route path="/login" element={<Login />} />

              {/* Participant routes */}
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/create-team" element={<ProtectedRoute><CreateTeam /></ProtectedRoute>} />
              <Route path="/checkpoints" element={<ProtectedRoute><Checkpoints /></ProtectedRoute>} />

              {/* Admin routes */}
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/teams/:teamId" element={<TeamManagement />} />

              {/* Jury routes */}
              <Route path="/jury" element={<JuryDashboard />} />
              <Route path="/jury/teams/:teamId" element={<ProjectReview />} />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
