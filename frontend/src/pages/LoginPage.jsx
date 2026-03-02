import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiMail, FiLock, FiShield, FiArrowRight } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { loginUser } from '../services/api.js';
import { useAuth } from '../hooks/useAuth.jsx';

export default function LoginPage() {
    const [form, setForm] = useState({ email: '', password: '' });
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const { data } = await loginUser(form);
            login(data.token);
            toast.success('Login successful!');
            navigate('/dashboard');
        } catch (err) {
            toast.error(err.response?.data?.error || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center px-4">
            <motion.div
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-md"
            >
                <div className="text-center mb-8">
                    <Link to="/" className="inline-flex items-center gap-2 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-purple-600 flex items-center justify-center">
                            <FiShield className="text-white text-lg" />
                        </div>
                        <span className="text-xl font-bold">CyberGuard<span className="text-cyan-400"> AI</span></span>
                    </Link>
                    <h1 className="text-3xl font-bold mb-2">Welcome Back</h1>
                    <p className="text-gray-400">Sign in to access your security dashboard</p>
                </div>

                <div className="cyber-card p-8">
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="block text-sm font-medium text-gray-400 mb-2">Email</label>
                            <div className="relative">
                                <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                                <input
                                    type="email" required placeholder="you@example.com"
                                    className="cyber-input pl-11"
                                    value={form.email}
                                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-400 mb-2">Password</label>
                            <div className="relative">
                                <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                                <input
                                    type="password" required placeholder="••••••••"
                                    className="cyber-input pl-11"
                                    value={form.password}
                                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                                />
                            </div>
                        </div>
                        <button type="submit" disabled={loading} className="cyber-btn cyber-btn-primary w-full py-3">
                            {loading ? <span className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-gray-900"></span> : <>Sign In <FiArrowRight /></>}
                        </button>
                    </form>
                    <p className="text-center text-gray-500 text-sm mt-6">
                        Don't have an account? <Link to="/register" className="text-cyan-400 hover:underline">Create one</Link>
                    </p>
                </div>
            </motion.div>
        </div>
    );
}
