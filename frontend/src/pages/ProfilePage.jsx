import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiUser, FiMail, FiShield, FiClock, FiLock, FiSave, FiActivity, FiAlertTriangle, FiDollarSign, FiArrowLeft, FiLogOut, FiMonitor } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth.jsx';
import { getProfile, updateProfile } from '../services/api.js';
import { useNavigate } from 'react-router-dom';
import NotificationBell from '../components/NotificationBell.jsx';

export default function ProfilePage() {
    const { user, login, logout } = useAuth();
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [stats, setStats] = useState({});
    const [loginHistory, setLoginHistory] = useState([]);
    const [editForm, setEditForm] = useState({ name: '', current_password: '', new_password: '', confirm_password: '' });
    const [saving, setSaving] = useState(false);
    const [tab, setTab] = useState('overview');

    useEffect(() => { loadProfile(); }, []);

    const loadProfile = async () => {
        try {
            const { data } = await getProfile();
            setProfile(data.profile);
            setStats(data.stats || {});
            setLoginHistory(data.loginHistory || []);
            setEditForm(prev => ({ ...prev, name: data.profile.name }));
        } catch { toast.error('Failed to load profile'); }
    };

    const handleSave = async () => {
        if (editForm.new_password && editForm.new_password !== editForm.confirm_password) {
            return toast.error('Passwords do not match');
        }
        setSaving(true);
        try {
            const payload = { name: editForm.name };
            if (editForm.new_password) {
                payload.current_password = editForm.current_password;
                payload.new_password = editForm.new_password;
            }
            const { data } = await updateProfile(payload);
            if (data.token) login(data.token);
            toast.success('Profile updated');
            setEditForm(prev => ({ ...prev, current_password: '', new_password: '', confirm_password: '' }));
            loadProfile();
        } catch (err) {
            toast.error(err.response?.data?.error || 'Update failed');
        } finally { setSaving(false); }
    };

    const handleLogout = () => { logout(); navigate('/'); };

    const statCards = [
        { icon: FiActivity, label: 'Total Transactions', value: stats.totalTransactions || 0, color: '#00f0ff' },
        { icon: FiAlertTriangle, label: 'Flagged', value: stats.flaggedTransactions || 0, color: '#ff1744' },
        { icon: FiShield, label: 'Avg Fraud Score', value: `${stats.avgFraudScore || 0}%`, color: '#ffab00' },
        { icon: FiDollarSign, label: 'Total Spent', value: `$${(stats.totalSpent || 0).toLocaleString()}`, color: '#00e676' },
    ];

    return (
        <div className="min-h-screen">
            {/* Header */}
            <header className="sticky top-0 z-30 border-b border-gray-800 bg-gray-950/80 backdrop-blur-xl">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button onClick={() => navigate('/dashboard')} className="p-2 rounded-lg hover:bg-gray-800 transition-colors">
                            <FiArrowLeft className="text-gray-400" />
                        </button>
                        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-400 to-purple-600 flex items-center justify-center">
                            <FiShield className="text-white" />
                        </div>
                        <span className="font-bold text-sm">My Profile</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <NotificationBell />
                        <button onClick={handleLogout} className="cyber-btn cyber-btn-outline text-xs px-3 py-2"><FiLogOut /> Logout</button>
                    </div>
                </div>
            </header>

            <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
                {/* Profile Card */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="cyber-card p-6">
                    <div className="flex items-center gap-5">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400 to-purple-600 flex items-center justify-center text-2xl font-bold text-white">
                            {profile?.name?.charAt(0)?.toUpperCase() || 'U'}
                        </div>
                        <div>
                            <h2 className="text-xl font-bold">{profile?.name || 'Loading...'}</h2>
                            <p className="text-sm text-gray-400 flex items-center gap-2"><FiMail size={13} /> {profile?.email}</p>
                            <div className="flex items-center gap-3 mt-1">
                                <span className="badge badge-safe text-xs capitalize">{profile?.role}</span>
                                <span className={`badge ${profile?.account_status === 'active' ? 'badge-safe' : 'badge-danger'} text-xs`}>{profile?.account_status}</span>
                                <span className="text-xs text-gray-600">Joined {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : '—'}</span>
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* Stats */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {statCards.map((s, i) => (
                        <motion.div key={i} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="cyber-card p-4">
                            <div className="w-9 h-9 rounded-lg flex items-center justify-center mb-2" style={{ background: `${s.color}15` }}>
                                <s.icon style={{ color: s.color }} />
                            </div>
                            <div className="text-xl font-bold">{s.value}</div>
                            <div className="text-xs text-gray-500">{s.label}</div>
                        </motion.div>
                    ))}
                </div>

                {/* Tabs */}
                <div className="flex gap-1 bg-gray-900/50 p-1 rounded-xl border border-gray-800">
                    {['overview', 'security', 'activity'].map(t => (
                        <button key={t} onClick={() => setTab(t)}
                            className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all capitalize ${tab === t ? 'bg-gray-800 text-white' : 'text-gray-500 hover:text-gray-300'}`}>
                            {t}
                        </button>
                    ))}
                </div>

                {/* Tab Content */}
                {tab === 'overview' && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="cyber-card p-6">
                        <h3 className="text-sm font-semibold text-gray-400 mb-4 flex items-center gap-2"><FiUser className="text-cyan-400" /> Edit Profile</h3>
                        <div className="space-y-4 max-w-md">
                            <div>
                                <label className="text-xs font-medium text-gray-400 mb-1 block">Full Name</label>
                                <input type="text" className="cyber-input" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-gray-400 mb-1 block">Email</label>
                                <input type="email" className="cyber-input opacity-50" value={profile?.email || ''} disabled />
                            </div>
                            <button onClick={handleSave} disabled={saving} className="cyber-btn cyber-btn-primary px-6 py-2">
                                <FiSave /> {saving ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    </motion.div>
                )}

                {tab === 'security' && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="cyber-card p-6">
                        <h3 className="text-sm font-semibold text-gray-400 mb-4 flex items-center gap-2"><FiLock className="text-cyan-400" /> Change Password</h3>
                        <div className="space-y-4 max-w-md">
                            <div>
                                <label className="text-xs font-medium text-gray-400 mb-1 block">Current Password</label>
                                <input type="password" className="cyber-input" placeholder="••••••••" value={editForm.current_password} onChange={(e) => setEditForm({ ...editForm, current_password: e.target.value })} />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-gray-400 mb-1 block">New Password</label>
                                <input type="password" className="cyber-input" placeholder="Min 6 characters" value={editForm.new_password} onChange={(e) => setEditForm({ ...editForm, new_password: e.target.value })} />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-gray-400 mb-1 block">Confirm New Password</label>
                                <input type="password" className="cyber-input" placeholder="Re-enter new password" value={editForm.confirm_password} onChange={(e) => setEditForm({ ...editForm, confirm_password: e.target.value })} />
                            </div>
                            <button onClick={handleSave} disabled={saving || !editForm.new_password} className="cyber-btn cyber-btn-primary px-6 py-2">
                                <FiLock /> {saving ? 'Updating...' : 'Update Password'}
                            </button>
                        </div>
                    </motion.div>
                )}

                {tab === 'activity' && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="cyber-card overflow-hidden">
                        <div className="p-6 border-b border-gray-800">
                            <h3 className="text-sm font-semibold text-gray-400 flex items-center gap-2"><FiClock className="text-cyan-400" /> Login History</h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="cyber-table">
                                <thead><tr><th>Date</th><th>IP Address</th><th>Device</th><th>Location</th><th>Status</th></tr></thead>
                                <tbody>
                                    {loginHistory.length === 0 ? (
                                        <tr><td colSpan="5" className="text-center text-gray-600 py-8">No login history</td></tr>
                                    ) : loginHistory.map((h, i) => (
                                        <tr key={i}>
                                            <td className="text-sm">{new Date(h.login_at).toLocaleString()}</td>
                                            <td className="font-mono text-sm text-cyan-400">{h.ip_address}</td>
                                            <td className="text-sm text-gray-400 flex items-center gap-1"><FiMonitor size={12} /> {h.device_info?.slice(0, 30)}</td>
                                            <td className="text-sm text-gray-400">{h.location}</td>
                                            <td><span className={`badge ${h.status === 'success' ? 'badge-safe' : 'badge-danger'}`}>{h.status}</span></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </motion.div>
                )}
            </main>
        </div>
    );
}
