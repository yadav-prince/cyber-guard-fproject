import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiSend, FiAlertTriangle, FiCheckCircle, FiClock, FiLogOut, FiShield, FiActivity, FiUser, FiTrendingUp, FiDollarSign } from 'react-icons/fi';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth.jsx';
import { submitTransaction, getTransactions, analyzeFraud } from '../services/api.js';
import { useNavigate } from 'react-router-dom';
import NotificationBell from '../components/NotificationBell.jsx';

const RISK_COLORS = {
    low: { bg: 'rgba(0,230,118,0.15)', color: '#00e676', label: 'LOW RISK' },
    medium: { bg: 'rgba(255,171,0,0.15)', color: '#ffab00', label: 'MEDIUM RISK' },
    high: { bg: 'rgba(255,23,68,0.15)', color: '#ff1744', label: 'HIGH RISK' },
};

function FraudGauge({ score }) {
    const risk = score > 70 ? 'high' : score > 40 ? 'medium' : 'low';
    const rc = RISK_COLORS[risk];
    const data = [{ value: score }, { value: 100 - score }];

    return (
        <div className="flex flex-col items-center">
            <div className="w-48 h-28 relative">
                <ResponsiveContainer>
                    <PieChart>
                        <Pie data={data} startAngle={180} endAngle={0} innerRadius={55} outerRadius={75} paddingAngle={0} dataKey="value">
                            <Cell fill={rc.color} />
                            <Cell fill="#1e293b" />
                        </Pie>
                    </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-end pb-1">
                    <span className="text-3xl font-bold" style={{ color: rc.color }}>{score}%</span>
                </div>
            </div>
            <span className="text-xs font-bold tracking-widest mt-2 px-3 py-1 rounded-full" style={{ background: rc.bg, color: rc.color }}>{rc.label}</span>
        </div>
    );
}

export default function UserDashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [txForm, setTxForm] = useState({ amount: '', transaction_type: 'purchase', location: '', device_info: '' });
    const [transactions, setTransactions] = useState([]);
    const [fraudResult, setFraudResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState({ total: 0, flagged: 0, totalAmount: 0 });

    useEffect(() => { fetchTransactions(); }, []);

    const fetchTransactions = async () => {
        try {
            const { data } = await getTransactions(user.id);
            const txList = data.transactions || [];
            setTransactions(txList);
            // Calculate quick stats
            setStats({
                total: txList.length,
                flagged: txList.filter(t => t.is_flagged).length,
                totalAmount: txList.reduce((s, t) => s + parseFloat(t.amount || 0), 0),
            });
        } catch { /* ignore */ }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!txForm.amount || parseFloat(txForm.amount) <= 0) return toast.error('Enter a valid amount');
        setLoading(true);
        try {
            // Submit Transaction
            const { data: txData } = await submitTransaction({ ...txForm, amount: parseFloat(txForm.amount) });
            // Analyze for fraud
            const { data: fraudData } = await analyzeFraud({
                transaction_id: txData.transaction?.id,
                amount: parseFloat(txForm.amount),
                transaction_type: txForm.transaction_type,
                location: txForm.location || 'Unknown',
                device_info: txForm.device_info || 'Unknown',
            });
            setFraudResult(fraudData);
            if (fraudData.fraud_score > 70) toast.error(`⚠️ HIGH FRAUD RISK: ${fraudData.fraud_score}%`);
            else if (fraudData.fraud_score > 40) toast('⚡ Medium risk detected', { icon: '⚡' });
            else toast.success('✅ Transaction looks safe');
            fetchTransactions();
            setTxForm({ amount: '', transaction_type: 'purchase', location: '', device_info: '' });
        } catch (err) {
            toast.error('Transaction failed');
        } finally { setLoading(false); }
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
                            <span className="text-xs text-gray-500 ml-2">User Dashboard</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <button onClick={() => navigate('/profile')} className="cyber-btn cyber-btn-outline text-xs px-3 py-2"><FiUser /> Profile</button>
                        <NotificationBell />
                        <span className="text-sm text-gray-400 hidden sm:block">Welcome, <span className="text-cyan-400 font-medium">{user?.name}</span></span>
                        <button onClick={handleLogout} className="cyber-btn cyber-btn-outline text-xs px-3 py-2"><FiLogOut /> Logout</button>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
                {/* Quick Stats */}
                <div className="grid grid-cols-3 gap-4">
                    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="cyber-card p-4">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-cyan-400/10 flex items-center justify-center"><FiActivity className="text-cyan-400" /></div>
                            <div>
                                <div className="text-xl font-bold">{stats.total}</div>
                                <div className="text-xs text-gray-500">Total Transactions</div>
                            </div>
                        </div>
                    </motion.div>
                    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="cyber-card p-4">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-red-400/10 flex items-center justify-center"><FiAlertTriangle className="text-red-400" /></div>
                            <div>
                                <div className="text-xl font-bold">{stats.flagged}</div>
                                <div className="text-xs text-gray-500">Flagged</div>
                            </div>
                        </div>
                    </motion.div>
                    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="cyber-card p-4">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-green-400/10 flex items-center justify-center"><FiDollarSign className="text-green-400" /></div>
                            <div>
                                <div className="text-xl font-bold">${stats.totalAmount.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
                                <div className="text-xs text-gray-500">Total Amount</div>
                            </div>
                        </div>
                    </motion.div>
                </div>

                <div className="grid lg:grid-cols-3 gap-8">
                    {/* Transaction Form */}
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="lg:col-span-2 cyber-card p-6">
                        <h2 className="text-lg font-bold mb-5 flex items-center gap-2"><FiSend className="text-cyan-400" /> Submit Transaction</h2>
                        <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-medium text-gray-400 mb-1 block">Amount ($)</label>
                                <input type="number" step="0.01" placeholder="0.00" className="cyber-input"
                                    value={txForm.amount} onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })} required />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-gray-400 mb-1 block">Type</label>
                                <select className="cyber-input" value={txForm.transaction_type} onChange={(e) => setTxForm({ ...txForm, transaction_type: e.target.value })}>
                                    <option value="purchase">Purchase</option>
                                    <option value="transfer">Transfer</option>
                                    <option value="withdrawal">Withdrawal</option>
                                    <option value="deposit">Deposit</option>
                                    <option value="payment">Payment</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-xs font-medium text-gray-400 mb-1 block">Location</label>
                                <input type="text" placeholder="e.g. New York, USA" className="cyber-input"
                                    value={txForm.location} onChange={(e) => setTxForm({ ...txForm, location: e.target.value })} />
                            </div>
                            <div>
                                <label className="text-xs font-medium text-gray-400 mb-1 block">Device Info</label>
                                <input type="text" placeholder="e.g. iPhone 15, Chrome" className="cyber-input"
                                    value={txForm.device_info} onChange={(e) => setTxForm({ ...txForm, device_info: e.target.value })} />
                            </div>
                            <div className="sm:col-span-2">
                                <button type="submit" disabled={loading} className="cyber-btn cyber-btn-primary w-full py-3">
                                    {loading ? <span className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-gray-900"></span> : <><FiActivity /> Analyze & Submit</>}
                                </button>
                            </div>
                        </form>
                    </motion.div>

                    {/* Fraud Score Gauge */}
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="cyber-card p-6 flex flex-col items-center justify-center">
                        <h3 className="text-sm font-semibold text-gray-400 mb-4">FRAUD RISK SCORE</h3>
                        {fraudResult ? (
                            <>
                                <FraudGauge score={fraudResult.fraud_score} />
                                <div className="mt-4 text-center">
                                    <p className="text-xs text-gray-500 mt-2">{fraudResult.recommendation}</p>
                                    {fraudResult.anomaly_type && <p className="text-xs text-yellow-400 mt-1">Anomaly: {fraudResult.anomaly_type}</p>}
                                </div>
                            </>
                        ) : (
                            <div className="text-center text-gray-600">
                                <FiShield className="text-4xl mx-auto mb-3 text-gray-700" />
                                <p className="text-sm">Submit a transaction to see fraud analysis</p>
                            </div>
                        )}
                    </motion.div>
                </div>

                {/* Transaction History */}
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="cyber-card overflow-hidden">
                    <div className="p-6 border-b border-gray-800 flex items-center justify-between">
                        <h2 className="text-lg font-bold flex items-center gap-2"><FiClock className="text-cyan-400" /> Transaction History</h2>
                        <span className="text-xs text-gray-600">{transactions.length} transactions</span>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="cyber-table">
                            <thead>
                                <tr>
                                    <th>Date</th><th>Type</th><th>Amount</th><th>Location</th><th>Fraud Score</th><th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transactions.length === 0 ? (
                                    <tr><td colSpan="6" className="text-center text-gray-600 py-8">No transactions yet</td></tr>
                                ) : transactions.map((tx) => {
                                    const risk = tx.fraud_score > 70 ? 'danger' : tx.fraud_score > 40 ? 'warning' : 'safe';
                                    return (
                                        <tr key={tx.id}>
                                            <td className="text-sm">{new Date(tx.timestamp || tx.createdAt).toLocaleDateString()}</td>
                                            <td><span className="capitalize text-sm">{tx.transaction_type}</span></td>
                                            <td className="font-mono font-medium">${parseFloat(tx.amount).toFixed(2)}</td>
                                            <td className="text-sm text-gray-400">{tx.location || '—'}</td>
                                            <td><span className={`badge badge-${risk}`}>{tx.fraud_score ?? '—'}%</span></td>
                                            <td>{tx.is_flagged ? <FiAlertTriangle className="text-red-400" /> : <FiCheckCircle className="text-green-400" />}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </motion.div>
            </main>
        </div>
    );
}
