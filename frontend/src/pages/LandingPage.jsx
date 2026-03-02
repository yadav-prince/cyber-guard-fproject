import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { FiShield, FiActivity, FiAlertTriangle, FiCpu, FiLock, FiTrendingUp } from 'react-icons/fi';

const features = [
    { icon: FiShield, title: 'Real-Time Fraud Detection', desc: 'AI models analyze every transaction in milliseconds to detect fraudulent patterns.' },
    { icon: FiActivity, title: 'Behavioral Analysis', desc: 'Monitor user behavior patterns including device, location, and time-based anomalies.' },
    { icon: FiAlertTriangle, title: 'Threat Monitoring', desc: 'Detect brute force attacks, DDoS patterns, and suspicious IP activities.' },
    { icon: FiCpu, title: 'Machine Learning Engine', desc: 'XGBoost, Random Forest, and Isolation Forest models for maximum accuracy.' },
    { icon: FiLock, title: 'Enterprise Security', desc: 'JWT auth, encryption, rate limiting, and comprehensive security middleware.' },
    { icon: FiTrendingUp, title: 'Analytics Dashboard', desc: 'Interactive charts, risk gauges, and real-time alert management.' },
];

const particles = Array.from({ length: 30 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 4 + 1,
    duration: Math.random() * 15 + 10,
    delay: Math.random() * 5,
}));

export default function LandingPage() {
    return (
        <div className="relative min-h-screen overflow-hidden">
            {/* Floating Particles */}
            <div className="fixed inset-0 pointer-events-none z-0">
                {particles.map((p) => (
                    <motion.div
                        key={p.id}
                        className="absolute rounded-full bg-cyan-400"
                        style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.size, height: p.size, opacity: 0.2 }}
                        animate={{ y: [-20, 20, -20], opacity: [0.1, 0.4, 0.1] }}
                        transition={{ duration: p.duration, repeat: Infinity, delay: p.delay }}
                    />
                ))}
            </div>

            {/* Nav */}
            <nav className="relative z-10 flex items-center justify-between px-6 lg:px-12 py-5">
                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-purple-600 flex items-center justify-center">
                        <FiShield className="text-white text-xl" />
                    </div>
                    <span className="text-xl font-bold tracking-tight">CyberGuard<span className="text-cyan-400"> AI</span></span>
                </motion.div>
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-4">
                    <Link to="/login" className="cyber-btn cyber-btn-outline text-sm">Log In</Link>
                    <Link to="/register" className="cyber-btn cyber-btn-primary text-sm">Get Started</Link>
                </motion.div>
            </nav>

            {/* Hero */}
            <section className="relative z-10 max-w-6xl mx-auto px-6 pt-16 pb-24 text-center">
                <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-cyan-400/10 border border-cyan-400/20 text-cyan-400 text-sm font-medium mb-8">
                        <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse-glow"></span>
                        AI-Powered Protection • Live Monitoring
                    </div>
                    <h1 className="text-4xl md:text-6xl lg:text-7xl font-black leading-tight mb-6">
                        Financial Fraud &<br />
                        <span className="bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 bg-clip-text text-transparent">
                            Cyber Threat Detection
                        </span>
                    </h1>
                    <p className="text-lg md:text-xl text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed">
                        Enterprise-grade AI system that detects fraudulent transactions, monitors cyber threats,
                        and protects your financial infrastructure in real-time.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <Link to="/register" className="cyber-btn cyber-btn-primary text-base px-8 py-4">
                            <FiShield /> Start Protecting Now
                        </Link>
                        <a href="#features" className="cyber-btn cyber-btn-outline text-base px-8 py-4">
                            Explore Features
                        </a>
                    </div>
                </motion.div>

                {/* Stats */}
                <motion.div
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4, duration: 0.6 }}
                    className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-20"
                >
                    {[
                        { val: '99.7%', label: 'Detection Accuracy' },
                        { val: '<50ms', label: 'Response Time' },
                        { val: '10M+', label: 'Transactions Analyzed' },
                        { val: '24/7', label: 'Threat Monitoring' },
                    ].map((s, i) => (
                        <div key={i} className="cyber-card p-6">
                            <div className="text-2xl md:text-3xl font-bold text-cyan-400">{s.val}</div>
                            <div className="text-sm text-gray-500 mt-1">{s.label}</div>
                        </div>
                    ))}
                </motion.div>
            </section>

            {/* Features */}
            <section id="features" className="relative z-10 max-w-6xl mx-auto px-6 pb-24">
                <motion.h2
                    initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
                    className="text-3xl md:text-4xl font-bold text-center mb-14"
                >
                    Powerful <span className="text-cyan-400">Security Features</span>
                </motion.h2>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {features.map((f, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: i * 0.1 }}
                            className="cyber-card p-6 group cursor-default"
                        >
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-400/20 to-purple-600/20 flex items-center justify-center mb-4 group-hover:from-cyan-400/30 group-hover:to-purple-600/30 transition-all">
                                <f.icon className="text-xl text-cyan-400" />
                            </div>
                            <h3 className="text-lg font-semibold mb-2">{f.title}</h3>
                            <p className="text-gray-400 text-sm leading-relaxed">{f.desc}</p>
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* Footer */}
            <footer className="relative z-10 border-t border-gray-800 py-8 text-center text-gray-500 text-sm">
                © 2026 CyberGuard AI — Financial Fraud & Cyber Threat Detection
            </footer>
        </div>
    );
}
