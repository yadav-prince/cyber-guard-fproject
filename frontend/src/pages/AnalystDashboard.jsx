import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiShield, FiLogOut, FiAlertTriangle, FiDownload, FiGlobe, FiCpu, FiWifi, FiActivity, FiRefreshCw, FiFileText, FiUser } from 'react-icons/fi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth.jsx';
import { getThreatLogs, getThreatStats, getAlerts } from '../services/api.js';
import { useNavigate } from 'react-router-dom';
import NotificationBell from '../components/NotificationBell.jsx';

export default function AnalystDashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [threatLogs, setThreatLogs] = useState([]);
    const [threatStats, setThreatStats] = useState(null);
    const [heatmapData, setHeatmapData] = useState([]);
    const [alerts, setAlerts] = useState([]);

    useEffect(() => {
        loadData();
        const interval = setInterval(loadData, 30000); // Auto-refresh
        return () => clearInterval(interval);
    }, []);

    const loadData = async () => {
        try {
            const [logsRes, statsRes, alertsRes] = await Promise.all([
                getThreatLogs().catch(() => ({ data: { threats: [] } })),
                getThreatStats().catch(() => ({ data: {} })),
                getAlerts().catch(() => ({ data: { alerts: [] } })),
            ]);
            setThreatLogs(logsRes.data.threats || []);
            setThreatStats(statsRes.data);
            setHeatmapData(statsRes.data?.heatmap || []);
            setAlerts(alertsRes.data.alerts || []);
        } catch { /* ignore */ }
    };

    const exportReport = () => {
        const report = {
            generated: new Date().toISOString(),
            analyst: user?.name,
            alerts,
            threat_logs: threatLogs,
            stats: threatStats,
            summary: {
                total_threats: threatStats?.totalThreats || 0,
                high_risk: threatStats?.highRisk || 0,
                today_threats: threatStats?.todayThreats || 0,
            },
        };
        const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `threat_report_${Date.now()}.json`; a.click();
        toast.success('Report downloaded');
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
                            <span className="text-xs text-green-400 ml-2 font-medium">Security Analyst</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <button onClick={exportReport} className="cyber-btn cyber-btn-outline text-xs px-3 py-2"><FiDownload /> Export</button>
                        <button onClick={() => navigate('/reports')} className="cyber-btn cyber-btn-outline text-xs px-3 py-2"><FiFileText /> Reports</button>
                        <button onClick={() => navigate('/profile')} className="cyber-btn cyber-btn-outline text-xs px-3 py-2"><FiUser /> Profile</button>
                        <NotificationBell />
                        <button onClick={handleLogout} className="cyber-btn cyber-btn-outline text-xs px-3 py-2"><FiLogOut /> Logout</button>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
                {/* Quick Stats */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                        { icon: FiAlertTriangle, label: 'High Risk Threats', value: threatStats?.highRisk ?? '—', color: '#ff1744' },
                        { icon: FiGlobe, label: 'Total Threats', value: threatStats?.totalThreats ?? '—', color: '#00f0ff' },
                        { icon: FiCpu, label: "Today's Threats", value: threatStats?.todayThreats ?? '—', color: '#7b2fff' },
                        { icon: FiWifi, label: 'Medium Risk', value: threatStats?.mediumRisk ?? '—', color: '#ffab00' },
                    ].map((s, i) => (
                        <motion.div key={i} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="cyber-card p-5">
                            <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-3" style={{ background: `${s.color}15` }}>
                                <s.icon className="text-lg" style={{ color: s.color }} />
                            </div>
                            <div className="text-2xl font-bold">{s.value}</div>
                            <div className="text-xs text-gray-500 mt-1">{s.label}</div>
                        </motion.div>
                    ))}
                </div>

                {/* Threat Heatmap */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="cyber-card p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-semibold text-gray-400 flex items-center gap-2"><FiActivity className="text-cyan-400" /> Threat Activity Heatmap (24h)</h3>
                        <span className="text-xs text-green-400 flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span> Live</span>
                    </div>
                    <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={heatmapData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                            <XAxis dataKey="hour" stroke="#64748b" fontSize={12} tickFormatter={(h) => `${h}:00`} />
                            <YAxis stroke="#64748b" fontSize={12} />
                            <Tooltip contentStyle={{ background: '#1a1f36', border: '1px solid #1e293b', borderRadius: 8, fontSize: 13 }} />
                            <Bar dataKey="count" fill="#7b2fff" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="risk" fill="#ff174433" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </motion.div>

                {/* Top Suspicious IPs */}
                {threatStats?.topIPs?.length > 0 && (
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="cyber-card overflow-hidden">
                        <div className="p-6 border-b border-gray-800">
                            <h3 className="text-lg font-bold flex items-center gap-2"><FiGlobe className="text-cyan-400" /> Top Suspicious IPs</h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="cyber-table">
                                <thead><tr><th>Rank</th><th>IP Address</th><th>Threat Count</th><th>Risk Level</th></tr></thead>
                                <tbody>
                                    {threatStats.topIPs.map((ip, i) => (
                                        <tr key={i}>
                                            <td className="text-sm font-bold text-gray-500">#{i + 1}</td>
                                            <td className="font-mono text-sm text-cyan-400">{ip.ip}</td>
                                            <td className="font-medium">{ip.count}</td>
                                            <td><span className={`badge ${ip.count > 3 ? 'badge-danger' : 'badge-warning'}`}>{ip.count > 3 ? 'High' : 'Medium'}</span></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </motion.div>
                )}

                {/* Real-Time Fraud Alerts from API */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="cyber-card overflow-hidden">
                    <div className="p-6 border-b border-gray-800 flex items-center justify-between">
                        <h3 className="text-lg font-bold flex items-center gap-2"><FiAlertTriangle className="text-red-400" /> Real-Time Fraud Alerts</h3>
                        <button onClick={loadData} className="text-xs text-gray-500 hover:text-cyan-400 flex items-center gap-1"><FiRefreshCw size={12} /> Refresh</button>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="cyber-table">
                            <thead><tr><th>Time</th><th>Type</th><th>Transaction</th><th>Confidence</th><th>Severity</th></tr></thead>
                            <tbody>
                                {alerts.length === 0 ? (
                                    <tr><td colSpan="5" className="text-center text-gray-600 py-6">No alerts</td></tr>
                                ) : alerts.slice(0, 15).map((a, i) => (
                                    <motion.tr key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
                                        <td className="font-mono text-sm text-gray-400">{new Date(a.createdAt).toLocaleString()}</td>
                                        <td className="text-sm font-medium">{a.anomaly_type || 'Fraud'}</td>
                                        <td className="font-mono text-sm text-cyan-400">{a.transaction_id?.slice(0, 8) || '—'}</td>
                                        <td className="font-medium">{a.model_confidence ?? '—'}%</td>
                                        <td><span className={`badge ${(a.model_confidence || 0) > 70 ? 'badge-danger' : 'badge-warning'}`}>{(a.model_confidence || 0) > 70 ? 'High' : 'Medium'}</span></td>
                                    </motion.tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </motion.div>

                {/* IP Tracking Table from API */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="cyber-card overflow-hidden">
                    <div className="p-6 border-b border-gray-800 flex items-center justify-between">
                        <h3 className="text-lg font-bold flex items-center gap-2"><FiGlobe className="text-cyan-400" /> IP Tracking Log</h3>
                        <span className="text-xs text-gray-600">{threatLogs.length} entries</span>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="cyber-table">
                            <thead><tr><th>IP Address</th><th>Request Pattern</th><th>Risk Level</th><th>Detected At</th></tr></thead>
                            <tbody>
                                {threatLogs.length === 0 ? (
                                    <tr><td colSpan="4" className="text-center text-gray-600 py-6">No threats logged yet</td></tr>
                                ) : threatLogs.map((t, i) => (
                                    <tr key={i}>
                                        <td className="font-mono text-sm text-cyan-400">{t.ip_address}</td>
                                        <td className="text-sm">{t.request_pattern}</td>
                                        <td><span className={`badge ${t.risk_level === 'critical' || t.risk_level === 'high' ? 'badge-danger' : t.risk_level === 'medium' ? 'badge-warning' : 'badge-safe'}`}>{t.risk_level}</span></td>
                                        <td className="text-sm text-gray-400">{new Date(t.detected_at || t.createdAt).toLocaleString()}</td>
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
