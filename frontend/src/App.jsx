import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './hooks/useAuth.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import UserDashboard from './pages/UserDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import AnalystDashboard from './pages/AnalystDashboard.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';

function ProtectedRoute({ children, roles }) {
    const { user, loading } = useAuth();
    if (loading) return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-400"></div></div>;
    if (!user) return <Navigate to="/login" />;
    if (roles && !roles.includes(user.role)) return <Navigate to="/login" />;
    return children;
}

function AppRoutes() {
    const { user } = useAuth();

    const getDashboard = () => {
        if (!user) return <Navigate to="/login" />;
        switch (user.role) {
            case 'admin': return <AdminDashboard />;
            case 'analyst': return <AnalystDashboard />;
            default: return <UserDashboard />;
        }
    };

    return (
        <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/dashboard" element={<ProtectedRoute>{getDashboard()}</ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route path="/reports" element={<ProtectedRoute roles={['admin', 'analyst']}><ReportsPage /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" />} />
        </Routes>
    );
}

export default function App() {
    return (
        <AuthProvider>
            <Router>
                <div className="min-h-screen">
                    <div className="cyber-bg-animated" />
                    <div className="cyber-grid-overlay" />
                    <AppRoutes />
                    <Toaster position="top-right" toastOptions={{
                        style: { background: '#1a1f36', color: '#e2e8f0', border: '1px solid #1e293b' },
                        success: { iconTheme: { primary: '#00e676', secondary: '#0a0e1a' } },
                        error: { iconTheme: { primary: '#ff1744', secondary: '#fff' } },
                    }} />
                </div>
            </Router>
        </AuthProvider>
    );
}
