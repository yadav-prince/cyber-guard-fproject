// ===== Notification Routes =====
const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { Notification } = require('../config/database');

// GET /api/notifications — get user's notifications
router.get('/', authenticate, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;

        const { count, rows: notifications } = await Notification.findAndCountAll({
            where: { user_id: req.user.id },
            order: [['createdAt', 'DESC']],
            limit,
            offset,
        });

        res.json({ notifications, total: count, page, totalPages: Math.ceil(count / limit) });
    } catch {
        res.status(500).json({ error: 'Failed to fetch notifications' });
    }
});

// GET /api/notifications/unread-count
router.get('/unread-count', authenticate, async (req, res) => {
    try {
        const count = await Notification.count({ where: { user_id: req.user.id, is_read: false } });
        res.json({ unread: count });
    } catch {
        res.status(500).json({ error: 'Failed to get unread count' });
    }
});

// PUT /api/notifications/:id/read — mark single as read
router.put('/:id/read', authenticate, async (req, res) => {
    try {
        await Notification.update({ is_read: true }, { where: { id: req.params.id, user_id: req.user.id } });
        res.json({ message: 'Notification marked as read' });
    } catch {
        res.status(500).json({ error: 'Failed to update notification' });
    }
});

// PUT /api/notifications/read-all — mark all as read
router.put('/read-all', authenticate, async (req, res) => {
    try {
        await Notification.update({ is_read: true }, { where: { user_id: req.user.id, is_read: false } });
        res.json({ message: 'All notifications marked as read' });
    } catch {
        res.status(500).json({ error: 'Failed to update notifications' });
    }
});

module.exports = router;
