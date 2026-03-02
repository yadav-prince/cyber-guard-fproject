// ===== Admin Routes =====
const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const { User, Transaction, FraudLog, AdminAction, CyberThreatLog, Notification } = require('../config/database');
const { Op, fn, col, literal } = require('sequelize');

// GET /api/admin/analytics — dashboard stats
router.get('/analytics', authenticate, authorize('admin'), async (req, res) => {
    try {
        const totalUsers = await User.count();
        const totalTransactions = await Transaction.count();
        const fraudsDetected = await FraudLog.count();
        const flaggedTransactions = await Transaction.count({ where: { is_flagged: true } });
        const blockedUsers = await User.count({ where: { account_status: 'blocked' } });
        const totalThreats = await CyberThreatLog.count();

        // Average fraud score
        const avgResult = await Transaction.findOne({ attributes: [[fn('AVG', col('fraud_score')), 'avg_score']], raw: true });
        const avgFraudScore = parseFloat(avgResult?.avg_score || 0).toFixed(1);

        // Transactions today
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayTransactions = await Transaction.count({ where: { createdAt: { [Op.gte]: today } } });

        res.json({
            totalUsers,
            totalTransactions,
            fraudsDetected,
            flaggedTransactions,
            blockedUsers,
            totalThreats,
            avgFraudScore: parseFloat(avgFraudScore),
            todayTransactions,
        });
    } catch {
        res.status(500).json({ error: 'Failed to fetch analytics' });
    }
});

// GET /api/admin/analytics/realtime — hourly fraud trends (last 7 days)
router.get('/analytics/realtime', authenticate, authorize('admin'), async (req, res) => {
    try {
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        const transactions = await Transaction.findAll({
            where: { createdAt: { [Op.gte]: sevenDaysAgo } },
            attributes: ['fraud_score', 'is_flagged', 'createdAt'],
            order: [['createdAt', 'ASC']],
            raw: true,
        });

        // Group by day
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const dayMap = {};
        days.forEach(d => { dayMap[d] = { day: d, frauds: 0, safe: 0, total: 0 }; });

        transactions.forEach(tx => {
            const dayName = days[new Date(tx.createdAt).getDay()];
            dayMap[dayName].total++;
            if (tx.is_flagged || tx.fraud_score > 70) dayMap[dayName].frauds++;
            else dayMap[dayName].safe++;
        });

        // Return in order starting from today
        const todayIdx = new Date().getDay();
        const ordered = [];
        for (let i = 6; i >= 0; i--) {
            const idx = (todayIdx - i + 7) % 7;
            ordered.push(dayMap[days[idx]]);
        }

        res.json({ trends: ordered });
    } catch {
        res.status(500).json({ error: 'Failed to fetch realtime analytics' });
    }
});

// GET /api/admin/analytics/fraud-types — fraud type distribution
router.get('/analytics/fraud-types', authenticate, authorize('admin', 'analyst'), async (req, res) => {
    try {
        const fraudLogs = await FraudLog.findAll({ attributes: ['anomaly_type'], raw: true });
        const typeMap = {};
        const colors = ['#ff1744', '#ff6d00', '#ffab00', '#7b2fff', '#00e676', '#00f0ff'];
        fraudLogs.forEach(log => {
            const type = log.anomaly_type || 'Unknown';
            typeMap[type] = (typeMap[type] || 0) + 1;
        });
        const data = Object.entries(typeMap).map(([name, value], i) => ({
            name, value, color: colors[i % colors.length],
        }));
        res.json({
            fraudTypes: data.length ? data : [
                { name: 'No Data', value: 1, color: '#64748b' }
            ]
        });
    } catch {
        res.status(500).json({ error: 'Failed to fetch fraud types' });
    }
});

// GET /api/admin/analytics/timeline — daily transaction volume
router.get('/analytics/timeline', authenticate, authorize('admin', 'analyst'), async (req, res) => {
    try {
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const transactions = await Transaction.findAll({
            where: { createdAt: { [Op.gte]: thirtyDaysAgo } },
            attributes: ['amount', 'fraud_score', 'is_flagged', 'createdAt'],
            raw: true,
        });

        const dayMap = {};
        transactions.forEach(tx => {
            const date = new Date(tx.createdAt).toISOString().split('T')[0];
            if (!dayMap[date]) dayMap[date] = { date, volume: 0, amount: 0, frauds: 0 };
            dayMap[date].volume++;
            dayMap[date].amount += tx.amount;
            if (tx.is_flagged) dayMap[date].frauds++;
        });

        const timeline = Object.values(dayMap).sort((a, b) => a.date.localeCompare(b.date));
        res.json({ timeline });
    } catch {
        res.status(500).json({ error: 'Failed to fetch timeline' });
    }
});

// GET /api/admin/alerts — recent fraud logs
router.get('/alerts', authenticate, authorize('admin', 'analyst'), async (req, res) => {
    try {
        const alerts = await FraudLog.findAll({ order: [['createdAt', 'DESC']], limit: 50 });
        res.json({ alerts });
    } catch {
        res.status(500).json({ error: 'Failed to fetch alerts' });
    }
});

// GET /api/admin/users — list all users
router.get('/users', authenticate, authorize('admin'), async (req, res) => {
    try {
        const users = await User.findAll({
            attributes: ['id', 'name', 'email', 'role', 'account_status', 'createdAt'],
            order: [['createdAt', 'DESC']],
        });
        res.json({ users });
    } catch {
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

// PUT /api/admin/block-user/:id — block a user
router.put('/block-user/:id', authenticate, authorize('admin'), async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findByPk(id);
        if (!user) return res.status(404).json({ error: 'User not found' });
        if (user.role === 'admin') return res.status(400).json({ error: 'Cannot block an admin' });

        user.account_status = 'blocked';
        await user.save();

        await AdminAction.create({ admin_id: req.user.id, action_type: 'block_user', target_user: id });

        // Create notification for blocked user
        await Notification.create({
            user_id: id,
            title: 'Account Blocked',
            message: 'Your account has been blocked by an administrator. Contact support for assistance.',
            type: 'account',
            severity: 'critical',
        });

        res.json({ message: 'User blocked successfully' });
    } catch {
        res.status(500).json({ error: 'Failed to block user' });
    }
});

// PUT /api/admin/unblock-user/:id — unblock a user
router.put('/unblock-user/:id', authenticate, authorize('admin'), async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findByPk(id);
        if (!user) return res.status(404).json({ error: 'User not found' });

        user.account_status = 'active';
        await user.save();

        await AdminAction.create({ admin_id: req.user.id, action_type: 'unblock_user', target_user: id });
        await Notification.create({
            user_id: id,
            title: 'Account Restored',
            message: 'Your account has been unblocked. You can now access all features.',
            type: 'account',
            severity: 'info',
        });

        res.json({ message: 'User unblocked successfully' });
    } catch {
        res.status(500).json({ error: 'Failed to unblock user' });
    }
});

// PUT /api/admin/suspend-user/:id — suspend a user
router.put('/suspend-user/:id', authenticate, authorize('admin'), async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findByPk(id);
        if (!user) return res.status(404).json({ error: 'User not found' });
        if (user.role === 'admin') return res.status(400).json({ error: 'Cannot suspend an admin' });

        user.account_status = 'suspended';
        await user.save();

        await AdminAction.create({ admin_id: req.user.id, action_type: 'suspend_user', target_user: id });
        await Notification.create({
            user_id: id,
            title: 'Account Suspended',
            message: 'Your account has been temporarily suspended pending review.',
            type: 'account',
            severity: 'warning',
        });

        res.json({ message: 'User suspended successfully' });
    } catch {
        res.status(500).json({ error: 'Failed to suspend user' });
    }
});

// PUT /api/admin/change-role/:id — change user role
router.put('/change-role/:id', authenticate, authorize('admin'), async (req, res) => {
    try {
        const { id } = req.params;
        const { role } = req.body;
        if (!['user', 'analyst'].includes(role)) return res.status(400).json({ error: 'Invalid role. Must be "user" or "analyst"' });

        const user = await User.findByPk(id);
        if (!user) return res.status(404).json({ error: 'User not found' });
        if (user.role === 'admin') return res.status(400).json({ error: 'Cannot change admin role' });

        const oldRole = user.role;
        user.role = role;
        await user.save();

        await AdminAction.create({ admin_id: req.user.id, action_type: 'change_role', target_user: id });
        await Notification.create({
            user_id: id,
            title: 'Role Changed',
            message: `Your role has been changed from ${oldRole} to ${role}.`,
            type: 'account',
            severity: 'info',
        });

        res.json({ message: `Role changed to ${role}` });
    } catch {
        res.status(500).json({ error: 'Failed to change role' });
    }
});

// DELETE /api/admin/delete-user/:id — permanently delete user
router.delete('/delete-user/:id', authenticate, authorize('admin'), async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findByPk(id);
        if (!user) return res.status(404).json({ error: 'User not found' });
        if (user.role === 'admin') return res.status(400).json({ error: 'Cannot delete an admin' });

        await user.destroy();
        await AdminAction.create({ admin_id: req.user.id, action_type: 'delete_user', target_user: id });

        res.json({ message: 'User deleted' });
    } catch {
        res.status(500).json({ error: 'Failed to delete user' });
    }
});

// GET /api/admin/actions — admin action history
router.get('/actions', authenticate, authorize('admin'), async (req, res) => {
    try {
        const actions = await AdminAction.findAll({
            order: [['createdAt', 'DESC']],
            limit: 50,
            include: [{ model: User, as: 'admin', attributes: ['name', 'email'] }],
        });
        res.json({ actions });
    } catch {
        res.status(500).json({ error: 'Failed to fetch actions' });
    }
});

module.exports = router;
