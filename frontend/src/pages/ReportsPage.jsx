import { useState } from 'react';
import { motion } from 'framer-motion';
import { FiFileText, FiDownload, FiCalendar, FiActivity, FiAlertTriangle, FiShield, FiUsers, FiArrowLeft, FiLogOut, FiBarChart2 } from 'react-icons/fi';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth.jsx';
import { generateReport, exportTransactionsCSV, exportFraudLogsCSV, exportThreatsCSV } from '../services/api.js';
import { useNavigate } from 'react-router-dom';
import NotificationBell from '../components/NotificationBell.jsx';

export default function ReportsPage() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleGenerate = async () => {
        setLoading(true);
        try {
            const { data } = await generateReport({ start_date: startDate || undefined, end_date: endDate || undefined });
            setReport(data);
            toast.success('Report generated');
        } catch {
            toast.error('Failed to generate report');
        } finally { setLoading(false); }
    };

    const handleExport = async (type) => {
        try {
            let response;
            let filename;
            if (type === 'transactions') { response = await exportTransactionsCSV(); filename = 'transactions_export.csv'; }
            else if (type === 'fraud') { response = await exportFraudLogsCSV(); filename = 'fraud_logs_export.csv'; }
            else { response = await exportThreatsCSV(); filename = 'threats_export.csv'; }

            const blob = new Blob([response.data], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = filename; a.click();
            URL.revokeObjectURL(url);
            toast.success(`${filename} downloaded`);
        } catch {
            toast.error('Export failed');
        }
    };

    const handleLogout = () => { logout(); navigate('/'); };

    const riskData = report ? [
        { name: 'Low Risk', value: report.risk_distribution?.low || 0, color: '#00e676' },
        { name: 'Medium Risk', value: report.risk_distribution?.medium || 0, color: '#ffab00' },
        { name: 'High Risk', value: report.risk_distribution?.high || 0, color: '#ff1744' },
    ] : [];

    const summaryData = report ? [
        { name: 'Users', value: report.summary?.totalUsers || 0 },
        { name: 'Transactions', value: report.summary?.totalTransactions || 0 },
        { name: 'Frauds', value: report.summary?.totalFrauds || 0 },
        { name: 'Threats', value: report.summary?.totalThreats || 0 },
        { name: 'Flagged', value: report.summary?.flaggedTx || 0 },
        { name: 'Blocked', value: report.summary?.blockedUsers || 0 },
    ] : [];

    return (
        <div className="min-h-screen">
            <header className="sticky top-0 z-30 border-b border-gray-800 bg-gray-950/80 backdrop-blur-xl">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button onClick={() => navigate('/dashboard')} className="p-2 rounded-lg hover:bg-gray-800 transition-colors">
                            <FiArrowLeft className="text-gray-400" />
                        </button>
                        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-400 to-purple-600 flex items-center justify-center">
                            <FiShield className="text-white" />
                        </div>
                        <span className="font-bold text-sm">Reports & Analytics</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <NotificationBell />
                        <button onClick={handleLogout} className="cyber-btn cyber-btn-outline text-xs px-3 py-2"><FiLogOut /> Logout</button>
                    </div>
                </div>
            </header>

            <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
                {/* Generate Report Section */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="cyber-card p-6">
                    <h2 className="text-lg font-bold flex items-center gap-2 mb-5"><FiFileText className="text-cyan-400" /> Generate Report</h2>
                    <div className="grid sm:grid-cols-3 gap-4">
                        <div>
                            <label className="text-xs font-medium text-gray-400 mb-1 block"><FiCalendar className="inline mr-1" />Start Date</label>
                            <input type="date" className="cyber-input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                        </div>
                        <div>
                            <label className="text-xs font-medium text-gray-400 mb-1 block"><FiCalendar className="inline mr-1" />End Date</label>
                            <input type="date" className="cyber-input" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                        </div>
                        <div className="flex items-end">
                            <button onClick={handleGenerate} disabled={loading} className="cyber-btn cyber-btn-primary w-full py-[10px]">
                                <FiBarChart2 /> {loading ? 'Generating...' : 'Generate Report'}
                            </button>
                        </div>
                    </div>
                    <p className="text-xs text-gray-600 mt-2">Leave dates empty for all-time report</p>
                </motion.div>

                {/* Export Section */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="cyber-card p-6">
                    <h3 className="text-sm font-semibold text-gray-400 mb-4 flex items-center gap-2"><FiDownload className="text-cyan-400" /> Export Data (CSV)</h3>
                    <div className="grid sm:grid-cols-3 gap-4">
                        <button onClick={() => handleExport('transactions')} className="cyber-btn cyber-btn-outline py-3 flex items-center justify-center gap-2">
                            <FiActivity /> Transactions
                        </button>
                        <button onClick={() => handleExport('fraud')} className="cyber-btn cyber-btn-outline py-3 flex items-center justify-center gap-2">
                            <FiAlertTriangle /> Fraud Logs
                        </button>
                        <button onClick={() => handleExport('threats')} className="cyber-btn cyber-btn-outline py-3 flex items-center justify-center gap-2">
                            <FiShield /> Threat Logs
                        </button>
                    </div>
                </motion.div>

                {/* Report Results */}
                {report && (
                    <>
                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="cyber-card p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-bold flex items-center gap-2"><FiBarChart2 className="text-cyan-400" /> Report Summary</h3>
                                <span className="text-xs text-gray-500">Generated: {new Date(report.generated_at).toLocaleString()}</span>
                            </div>
                            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                                {[
                                    { label: 'Total Users', value: report.summary?.totalUsers, icon: FiUsers, color: '#7b2fff' },
                                    { label: 'Total Transactions', value: report.summary?.totalTransactions, icon: FiActivity, color: '#00f0ff' },
                                    { label: 'Frauds Detected', value: report.summary?.totalFrauds, icon: FiAlertTriangle, color: '#ff1744' },
                                    { label: 'Threats Logged', value: report.summary?.totalThreats, icon: FiShield, color: '#ffab00' },
                                    { label: 'Flagged Transactions', value: report.summary?.flaggedTx, icon: FiAlertTriangle, color: '#ff6d00' },
                                    { label: 'Fraud Rate', value: report.fraud_rate, icon: FiBarChart2, color: '#00e676' },
                                ].map((item, i) => (
                                    <div key={i} className="bg-gray-800/30 rounded-xl p-4 border border-gray-800/50">
                                        <div className="flex items-center gap-2 mb-2">
                                            <item.icon style={{ color: item.color }} size={14} />
                                            <span className="text-xs text-gray-500">{item.label}</span>
                                        </div>
                                        <div className="text-xl font-bold">{item.value ?? '—'}</div>
                                    </div>
                                ))}
                            </div>
                        </motion.div>

                        {/* Charts */}
                        <div className="grid lg:grid-cols-2 gap-6">
                            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="cyber-card p-6">
                                <h3 className="text-sm font-semibold text-gray-400 mb-4">Risk Distribution</h3>
                                <ResponsiveContainer width="100%" height={220}>
                                    <PieChart>
                                        <Pie data={riskData} innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                                            {riskData.map((e, i) => <Cell key={i} fill={e.color} />)}
                                        </Pie>
                                        <Tooltip contentStyle={{ background: '#1a1f36', border: '1px solid #1e293b', borderRadius: 8, fontSize: 13 }} />
                                    </PieChart>
                                </ResponsiveContainer>
                                <div className="flex justify-center gap-4 mt-2">
                                    {riskData.map((r, i) => (
                                        <span key={i} className="flex items-center gap-1 text-xs text-gray-400">
                                            <span className="w-2 h-2 rounded-full" style={{ background: r.color }}></span> {r.name} ({r.value})
                                        </span>
                                    ))}
                                </div>
                            </motion.div>

                            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="cyber-card p-6">
                                <h3 className="text-sm font-semibold text-gray-400 mb-4">Summary Breakdown</h3>
                                <ResponsiveContainer width="100%" height={220}>
                                    <BarChart data={summaryData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                                        <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                                        <YAxis stroke="#64748b" fontSize={12} />
                                        <Tooltip contentStyle={{ background: '#1a1f36', border: '1px solid #1e293b', borderRadius: 8, fontSize: 13 }} />
                                        <Bar dataKey="value" fill="#7b2fff" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </motion.div>
                        </div>
                    </>
                )}
            </main>
        </div>
    );
}
