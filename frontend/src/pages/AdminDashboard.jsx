import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiShield, FiLogOut, FiAlertTriangle, FiUsers, FiActivity, FiTrendingUp, FiSlash, FiBell, FiUnlock, FiPause, FiUserCheck, FiTrash2, FiRefreshCw, FiFileText, FiUser } from 'react-icons/fi';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth.jsx';
import { getAnalytics, getAlerts, blockUser, unblockUser, suspendUser, changeUserRole, deleteUser, getAllUsers, getRealtimeAnalytics, getFraudTypes, getAdminActions } from '../services/api.js';
import { useNavigate } from 'react-router-dom';
import NotificationBell from '../components/NotificationBell.jsx';

function StatCard({ icon: Icon, label, value, change, color }) {
    return (
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="cyber-card p-5">
            <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: `${color}15` }}>
                    <Icon className="text-lg" style={{ color }} />
                </div>
                {change !== undefined && <span className={`text-xs font-semibold ${change > 0 ? 'text-red-400' : 'text-green-400'}`}>{change > 0 ? '+' : ''}{change}%</span>}
            </div>
            <div className="text-2xl font-bold">{value}</div>
            <div className="text-xs text-gray-500 mt-1">{label}</div>
        </motion.div>
    );
}

export default function AdminDashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [analytics, setAnalytics] = useState(null);
    const [alerts, setAlerts] = useState([]);
    const [users, setUsers] = useState([]);
    const [trendData, setTrendData] = useState([]);
    const [fraudTypeData, setFraudTypeData] = useState([]);
    const [adminActions, setAdminActions] = useState([]);
    const [actionModal, setActionModal] = useState(null);

    useEffect(() => {
        loadData();
        const interval = setInterval(loadData, 30000); // Auto-refresh every 30s
        return () => clearInterval(interval);
    }, []);

    const loadData = async () => {
        try {
            const [analyticsRes, alertsRes, usersRes, trendRes, fraudRes, actionsRes] = await Promise.all([
                getAnalytics().catch(() => ({ data: {} })),
                getAlerts().catch(() => ({ data: { alerts: [] } })),
                getAllUsers().catch(() => ({ data: { users: [] } })),
                getRealtimeAnalytics().catch(() => ({ data: { trends: [] } })),
                getFraudTypes().catch(() => ({ data: { fraudTypes: [] } })),
                getAdminActions().catch(() => ({ data: { actions: [] } })),
            ]);
            setAnalytics(analyticsRes.data);
            setAlerts(alertsRes.data.alerts || []);
            setUsers(usersRes.data.users || []);
            setTrendData(trendRes.data.trends || []);
            setFraudTypeData(fraudRes.data.fraudTypes || []);
            setAdminActions(actionsRes.data.actions || []);
        } catch { /* ignore */ }
    };

    const handleAction = async (action, userId, extra) => {
        try {
            if (action === 'block') await blockUser(userId);
            else if (action === 'unblock') await unblockUser(userId);
            else if (action === 'suspend') await suspendUser(userId);
            else if (action === 'role') await changeUserRole(userId, extra);
            else if (action === 'delete') await deleteUser(userId);
            toast.success(`Action "${action}" completed`);
            setActionModal(null);
            loadData();
        } catch { toast.error(`Failed: ${action}`); }
    };

    const handleLogout = () => { logout(); navigate('/'); };

    return (
        <div className="min-h-screen">
            {/* Header */}
            <header className="sticky top-0 z-30 border-b border-gray-800 bg-gray-950/80 backdrop-blur-xl">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-400 to-purple-600 flex items-center justify-center">
                            <FiShield className="text-white" />
                        </div>
                        <div>
                            <span className="font-bold text-sm">CyberGuard AI</span>
                            <span className="text-xs text-purple-400 ml-2 font-medium">Admin Panel</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <button onClick={() => navigate('/reports')} className="cyber-btn cyber-btn-outline text-xs px-3 py-2"><FiFileText /> Reports</button>
                        <button onClick={() => navigate('/profile')} className="cyber-btn cyber-btn-outline text-xs px-3 py-2"><FiUser /> Profile</button>
                        <NotificationBell />
                        <button onClick={handleLogout} className="cyber-btn cyber-btn-outline text-xs px-3 py-2"><FiLogOut /> Logout</button>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
                {/* Stats */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard icon={FiActivity} label="Total Transactions" value={analytics?.totalTransactions ?? '—'} color="#00f0ff" />
                    <StatCard icon={FiAlertTriangle} label="Frauds Detected" value={analytics?.fraudsDetected ?? '—'} color="#ff1744" />
                    <StatCard icon={FiBell} label="Active Alerts" value={alerts.length} color="#ffab00" />
                    <StatCard icon={FiUsers} label="Total Users" value={analytics?.totalUsers ?? '—'} color="#7b2fff" />
                </div>

                {/* Extra Stats Row */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard icon={FiShield} label="Avg Fraud Score" value={`${analytics?.avgFraudScore ?? '—'}%`} color="#00e676" />
                    <StatCard icon={FiTrendingUp} label="Today's Transactions" value={analytics?.todayTransactions ?? '—'} color="#ff6d00" />
                    <StatCard icon={FiAlertTriangle} label="Flagged Transactions" value={analytics?.flaggedTransactions ?? '—'} color="#ff1744" />
                    <StatCard icon={FiSlash} label="Blocked Users" value={analytics?.blockedUsers ?? '—'} color="#ef5350" />
                </div>

                {/* Charts Row */}
                <div className="grid lg:grid-cols-3 gap-6">
                    {/* Fraud Trend Line Chart */}
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="lg:col-span-2 cyber-card p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-sm font-semibold text-gray-400 flex items-center gap-2"><FiTrendingUp className="text-cyan-400" /> Fraud Trends (7 Days)</h3>
                            <span className="text-xs text-green-400 flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span> Live</span>
                        </div>
                        <ResponsiveContainer width="100%" height={260}>
                            <LineChart data={trendData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                                <XAxis dataKey="day" stroke="#64748b" fontSize={12} />
                                <YAxis stroke="#64748b" fontSize={12} />
                                <Tooltip contentStyle={{ background: '#1a1f36', border: '1px solid #1e293b', borderRadius: 8, fontSize: 13 }} />
                                <Line type="monotone" dataKey="frauds" stroke="#ff1744" strokeWidth={2} dot={{ fill: '#ff1744', r: 4 }} />
                                <Line type="monotone" dataKey="safe" stroke="#00e676" strokeWidth={2} dot={{ fill: '#00e676', r: 4 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </motion.div>

                    {/* Fraud Type Pie Chart */}
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="cyber-card p-6">
                        <h3 className="text-sm font-semibold text-gray-400 mb-4">Fraud Types</h3>
                        <ResponsiveContainer width="100%" height={200}>
                            <PieChart>
                                <Pie data={fraudTypeData} innerRadius={50} outerRadius={75} paddingAngle={3} dataKey="value">
                                    {fraudTypeData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                                </Pie>
                                <Tooltip contentStyle={{ background: '#1a1f36', border: '1px solid #1e293b', borderRadius: 8, fontSize: 13 }} />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="flex flex-wrap gap-3 mt-2 justify-center">
                            {fraudTypeData.map((f, i) => (
                                <span key={i} className="flex items-center gap-1 text-xs text-gray-400">
                                    <span className="w-2 h-2 rounded-full" style={{ background: f.color }}></span> {f.name?.slice(0, 20)}
                                </span>
                            ))}
                        </div>
                    </motion.div>
                </div>

                {/* Recent Alerts */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="cyber-card overflow-hidden">
                    <div className="p-6 border-b border-gray-800 flex items-center justify-between">
                        <h3 className="text-lg font-bold flex items-center gap-2"><FiBell className="text-yellow-400" /> Recent Alerts</h3>
                        <button onClick={loadData} className="text-xs text-gray-500 hover:text-cyan-400 flex items-center gap-1"><FiRefreshCw size={12} /> Refresh</button>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="cyber-table">
                            <thead><tr><th>Time</th><th>Type</th><th>Transaction</th><th>Confidence</th><th>Status</th></tr></thead>
                            <tbody>
                                {alerts.length === 0 ? (
                                    <tr><td colSpan="5" className="text-center text-gray-600 py-6">No alerts</td></tr>
                                ) : alerts.slice(0, 10).map((a, i) => (
                                    <tr key={i}>
                                        <td className="text-sm">{new Date(a.createdAt || a.created_at).toLocaleString()}</td>
                                        <td><span className="badge badge-danger">{a.anomaly_type || 'Fraud'}</span></td>
                                        <td className="font-mono text-sm">{a.transaction_id?.slice(0, 8) || '—'}</td>
                                        <td className="font-medium">{a.model_confidence ?? '—'}%</td>
                                        <td><span className="badge badge-warning">Active</span></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </motion.div>

                {/* Users Table */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="cyber-card overflow-hidden">
                    <div className="p-6 border-b border-gray-800">
                        <h3 className="text-lg font-bold flex items-center gap-2"><FiUsers className="text-purple-400" /> User Management</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="cyber-table">
                            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
                            <tbody>
                                {users.length === 0 ? (
                                    <tr><td colSpan="5" className="text-center text-gray-600 py-6">No users found</td></tr>
                                ) : users.map((u) => (
                                    <tr key={u.id}>
                                        <td className="font-medium text-sm">{u.name}</td>
                                        <td className="text-sm text-gray-400">{u.email}</td>
                                        <td><span className="badge badge-safe capitalize">{u.role}</span></td>
                                        <td><span className={`badge ${u.account_status === 'blocked' ? 'badge-danger' : u.account_status === 'suspended' ? 'badge-warning' : 'badge-safe'}`}>{u.account_status || 'active'}</span></td>
                                        <td>
                                            {u.role !== 'admin' && (
                                                <div className="flex gap-1 flex-wrap">
                                                    {u.account_status === 'active' && (
                                                        <>
                                                            <button onClick={() => handleAction('block', u.id)} className="cyber-btn cyber-btn-danger text-xs px-2 py-1" title="Block"><FiSlash size={11} /></button>
                                                            <button onClick={() => handleAction('suspend', u.id)} className="cyber-btn cyber-btn-outline text-xs px-2 py-1" title="Suspend" style={{ borderColor: '#ffab00', color: '#ffab00' }}><FiPause size={11} /></button>
                                                        </>
                                                    )}
                                                    {(u.account_status === 'blocked' || u.account_status === 'suspended') && (
                                                        <button onClick={() => handleAction('unblock', u.id)} className="cyber-btn cyber-btn-outline text-xs px-2 py-1" title="Unblock" style={{ borderColor: '#00e676', color: '#00e676' }}><FiUnlock size={11} /></button>
                                                    )}
                                                    <button onClick={() => handleAction('role', u.id, u.role === 'analyst' ? 'user' : 'analyst')} className="cyber-btn cyber-btn-outline text-xs px-2 py-1" title={`Change to ${u.role === 'analyst' ? 'User' : 'Analyst'}`}><FiUserCheck size={11} /></button>
                                                    <button onClick={() => { if (confirm('Permanently delete this user?')) handleAction('delete', u.id); }} className="cyber-btn cyber-btn-outline text-xs px-2 py-1" title="Delete" style={{ borderColor: '#ff1744', color: '#ff1744' }}><FiTrash2 size={11} /></button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </motion.div>

                {/* Admin Action History */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="cyber-card overflow-hidden">
                    <div className="p-6 border-b border-gray-800">
                        <h3 className="text-lg font-bold flex items-center gap-2"><FiRefreshCw className="text-cyan-400" /> Admin Action History</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="cyber-table">
                            <thead><tr><th>Time</th><th>Admin</th><th>Action</th><th>Target User</th></tr></thead>
                            <tbody>
                                {adminActions.length === 0 ? (
                                    <tr><td colSpan="4" className="text-center text-gray-600 py-6">No actions yet</td></tr>
                                ) : adminActions.slice(0, 10).map((a, i) => (
                                    <tr key={i}>
                                        <td className="text-sm">{new Date(a.createdAt).toLocaleString()}</td>
                                        <td className="text-sm text-cyan-400">{a.admin?.name || '—'}</td>
                                        <td><span className="badge badge-warning capitalize">{a.action_type?.replace('_', ' ')}</span></td>
                                        <td className="font-mono text-sm text-gray-400">{a.target_user?.slice(0, 8) || '—'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </motion.div>
            </main>
        </div>
    );
}
