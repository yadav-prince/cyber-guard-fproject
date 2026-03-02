import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiBell, FiAlertTriangle, FiShield, FiInfo, FiWifi, FiCheck, FiCheckCircle } from 'react-icons/fi';
import { getNotifications, getUnreadCount, markNotificationRead, markAllNotificationsRead } from '../services/api.js';

const TYPE_CONFIG = {
    fraud_alert: { icon: FiAlertTriangle, color: '#ff1744', label: 'Fraud Alert' },
    account: { icon: FiShield, color: '#7b2fff', label: 'Account' },
    system: { icon: FiInfo, color: '#00f0ff', label: 'System' },
    threat: { icon: FiWifi, color: '#ffab00', label: 'Threat' },
};

export default function NotificationBell() {
    const [open, setOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unread, setUnread] = useState(0);
    const ref = useRef(null);

    useEffect(() => {
        loadData();
        const interval = setInterval(loadData, 30000); // refresh every 30s
        return () => clearInterval(interval);
    }, []);

    // Close on outside click
    useEffect(() => {
        const handleClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    const loadData = async () => {
        try {
            const [notifRes, countRes] = await Promise.all([
                getNotifications().catch(() => ({ data: { notifications: [] } })),
                getUnreadCount().catch(() => ({ data: { unread: 0 } })),
            ]);
            setNotifications(notifRes.data.notifications || []);
            setUnread(countRes.data.unread || 0);
        } catch { /* ignore */ }
    };

    const handleMarkRead = async (id) => {
        try {
            await markNotificationRead(id);
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
            setUnread(prev => Math.max(0, prev - 1));
        } catch { /* ignore */ }
    };

    const handleMarkAll = async () => {
        try {
            await markAllNotificationsRead();
            setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
            setUnread(0);
        } catch { /* ignore */ }
    };

    const timeAgo = (date) => {
        const diff = (Date.now() - new Date(date).getTime()) / 1000;
        if (diff < 60) return 'Just now';
        if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
        if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
        return `${Math.floor(diff / 86400)}d ago`;
    };

    return (
        <div className="relative" ref={ref}>
            <button onClick={() => setOpen(!open)} className="relative p-2 rounded-lg hover:bg-gray-800/50 transition-colors" id="notification-bell">
                <FiBell className="text-lg text-gray-400 hover:text-cyan-400 transition-colors" />
                {unread > 0 && (
                    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                        {unread > 9 ? '9+' : unread}
                    </motion.span>
                )}
            </button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 top-12 w-96 max-h-[480px] rounded-xl border border-gray-700/50 bg-gray-900/95 backdrop-blur-xl shadow-2xl z-50 overflow-hidden"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
                            <h3 className="font-semibold text-sm">Notifications</h3>
                            {unread > 0 && (
                                <button onClick={handleMarkAll} className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1">
                                    <FiCheckCircle size={12} /> Mark all read
                                </button>
                            )}
                        </div>

                        {/* List */}
                        <div className="overflow-y-auto max-h-[400px]">
                            {notifications.length === 0 ? (
                                <div className="py-12 text-center text-gray-600">
                                    <FiBell className="text-3xl mx-auto mb-2" />
                                    <p className="text-sm">No notifications</p>
                                </div>
                            ) : notifications.slice(0, 15).map((n) => {
                                const config = TYPE_CONFIG[n.type] || TYPE_CONFIG.system;
                                const Icon = config.icon;
                                return (
                                    <motion.div
                                        key={n.id}
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        className={`flex gap-3 px-4 py-3 border-b border-gray-800/50 cursor-pointer hover:bg-gray-800/30 transition-colors ${!n.is_read ? 'bg-cyan-900/10' : ''}`}
                                        onClick={() => !n.is_read && handleMarkRead(n.id)}
                                    >
                                        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5" style={{ background: `${config.color}15` }}>
                                            <Icon style={{ color: config.color }} size={14} />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-medium truncate">{n.title}</span>
                                                {!n.is_read && <span className="w-2 h-2 rounded-full bg-cyan-400 flex-shrink-0" />}
                                            </div>
                                            <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.message}</p>
                                            <span className="text-[10px] text-gray-600 mt-1 block">{timeAgo(n.createdAt)}</span>
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
