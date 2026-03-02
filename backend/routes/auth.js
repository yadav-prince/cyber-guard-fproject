// ===== Auth Routes — Register, Login, Profile =====
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const { User, Transaction, FraudLog, LoginHistory, Notification } = require('../config/database');
const { authenticate, generateToken } = require('../middleware/auth');
const { fn, col } = require('sequelize');

// Validation schemas
const registerSchema = z.object({
    name: z.string().min(2).max(100),
    email: z.string().email(),
    password: z.string().min(6).max(128),
    role: z.enum(['user', 'admin', 'analyst']).optional().default('user'),
});

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
    try {
        const data = registerSchema.parse(req.body);
        const existing = await User.findOne({ where: { email: data.email } });
        if (existing) return res.status(400).json({ error: 'Email already registered' });
        const password_hash = await bcrypt.hash(data.password, 12);
        const user = await User.create({ name: data.name, email: data.email, password_hash, role: data.role });
        const token = generateToken(user);

        // Welcome notification
        await Notification.create({
            user_id: user.id,
            title: 'Welcome to CyberGuard AI!',
            message: 'Your account has been created successfully. Start by submitting a transaction to see AI-powered fraud analysis.',
            type: 'system',
            severity: 'info',
        });

        res.status(201).json({ message: 'Account created', token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    } catch (err) {
        if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
        res.status(500).json({ error: 'Registration failed' });
    }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
    try {
        const data = loginSchema.parse(req.body);
        const user = await User.findOne({ where: { email: data.email } });

        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        if (user.account_status === 'blocked') return res.status(403).json({ error: 'Account is blocked. Contact admin.' });
        if (user.account_status === 'suspended') return res.status(403).json({ error: 'Account is suspended. Contact admin.' });

        const valid = await bcrypt.compare(data.password, user.password_hash);

        // Log login attempt
        await LoginHistory.create({
            user_id: user.id,
            ip_address: req.ip || 'Unknown',
            device_info: req.get('User-Agent') || 'Unknown',
            login_at: new Date(),
            status: valid ? 'success' : 'failed',
        });

        if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

        const token = generateToken(user);
        res.json({ message: 'Login successful', token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    } catch (err) {
        if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
        res.status(500).json({ error: 'Login failed' });
    }
});

// GET /api/auth/profile — get user profile with stats
router.get('/profile', authenticate, async (req, res) => {
    try {
        const user = await User.findByPk(req.user.id, {
            attributes: ['id', 'name', 'email', 'role', 'account_status', 'createdAt'],
        });
        if (!user) return res.status(404).json({ error: 'User not found' });

        // Get user stats
        const totalTransactions = await Transaction.count({ where: { user_id: req.user.id } });
        const flaggedTransactions = await Transaction.count({ where: { user_id: req.user.id, is_flagged: true } });
        const avgScoreResult = await Transaction.findOne({
            where: { user_id: req.user.id },
            attributes: [[fn('AVG', col('fraud_score')), 'avg_score']],
            raw: true,
        });
        const totalSpent = await Transaction.findOne({
            where: { user_id: req.user.id },
            attributes: [[fn('SUM', col('amount')), 'total']],
            raw: true,
        });

        // Recent logins
        const loginHistory = await LoginHistory.findAll({
            where: { user_id: req.user.id },
            order: [['login_at', 'DESC']],
            limit: 10,
        });

        res.json({
            profile: user,
            stats: {
                totalTransactions,
                flaggedTransactions,
                avgFraudScore: parseFloat(parseFloat(avgScoreResult?.avg_score || 0).toFixed(1)),
                totalSpent: parseFloat(parseFloat(totalSpent?.total || 0).toFixed(2)),
            },
            loginHistory,
        });
    } catch {
        res.status(500).json({ error: 'Failed to fetch profile' });
    }
});

// PUT /api/auth/profile — update profile
router.put('/profile', authenticate, async (req, res) => {
    try {
        const user = await User.findByPk(req.user.id);
        if (!user) return res.status(404).json({ error: 'User not found' });

        const { name, current_password, new_password } = req.body;

        if (name && name.length >= 2) {
            user.name = name;
        }

        if (new_password) {
            if (!current_password) return res.status(400).json({ error: 'Current password required' });
            const valid = await bcrypt.compare(current_password, user.password_hash);
            if (!valid) return res.status(400).json({ error: 'Current password is incorrect' });
            if (new_password.length < 6) return res.status(400).json({ error: 'New password must be at least 6 characters' });
            user.password_hash = await bcrypt.hash(new_password, 12);
        }

        await user.save();
        const token = generateToken(user);
        res.json({ message: 'Profile updated', token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    } catch {
        res.status(500).json({ error: 'Failed to update profile' });
    }
});

module.exports = router;
