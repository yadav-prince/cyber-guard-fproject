import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiUser, FiMail, FiLock, FiShield, FiArrowRight } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { registerUser } from '../services/api.js';
import { useAuth } from '../hooks/useAuth.jsx';

export default function RegisterPage() {
    const [form, setForm] = useState({ name: '', email: '', password: '', role: 'user' });
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (form.password.length < 6) return toast.error('Password must be at least 6 characters');
        setLoading(true);
        try {
            const { data } = await registerUser(form);
            login(data.token);
            toast.success('Account created!');
            navigate('/dashboard');
        } catch (err) {
            toast.error(err.response?.data?.error || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center px-4">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
                <div className="text-center mb-8">
                    <Link to="/" className="inline-flex items-center gap-2 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-purple-600 flex items-center justify-center">
                            <FiShield className="text-white text-lg" />
                        </div>
                        <span className="text-xl font-bold">CyberGuard<span className="text-cyan-400"> AI</span></span>
                    </Link>
                    <h1 className="text-3xl font-bold mb-2">Create Account</h1>
                    <p className="text-gray-400">Start monitoring threats with AI protection</p>
                </div>

                <div className="cyber-card p-8">
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="block text-sm font-medium text-gray-400 mb-2">Full Name</label>
                            <div className="relative">
                                <FiUser className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                                <input type="text" required placeholder="John Doe" className="cyber-input pl-11"
                                    value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-400 mb-2">Email</label>
                            <div className="relative">
                                <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                                <input type="email" required placeholder="you@example.com" className="cyber-input pl-11"
                                    value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-400 mb-2">Password</label>
                            <div className="relative">
                                <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                                <input type="password" required placeholder="••••••••" className="cyber-input pl-11"
                                    value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-400 mb-2">Role</label>
                            <select className="cyber-input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                                <option value="user">User</option>
                                <option value="admin">Admin</option>
                                <option value="analyst">Security Analyst</option>
                            </select>
                        </div>
                        <button type="submit" disabled={loading} className="cyber-btn cyber-btn-primary w-full py-3">
                            {loading ? <span className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-gray-900"></span> : <>Create Account <FiArrowRight /></>}
                        </button>
                    </form>
                    <p className="text-center text-gray-500 text-sm mt-6">
                        Already have an account? <Link to="/login" className="text-cyan-400 hover:underline">Sign in</Link>
                    </p>
                </div>
            </motion.div>
        </div>
    );
}
