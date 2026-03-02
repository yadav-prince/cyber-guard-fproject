// ===== Transaction Routes =====
const router = require('express').Router();
const { z } = require('zod');
const { authenticate } = require('../middleware/auth');
const { Transaction } = require('../config/database');

const txSchema = z.object({
    amount: z.number().positive(),
    transaction_type: z.enum(['purchase', 'transfer', 'withdrawal', 'deposit', 'payment']).optional().default('purchase'),
    location: z.string().optional().default('Unknown'),
    device_info: z.string().optional().default('Unknown'),
});

// POST /api/transaction — create a new transaction
router.post('/transaction', authenticate, async (req, res) => {
    try {
        const data = txSchema.parse(req.body);
        const transaction = await Transaction.create({
            user_id: req.user.id,
            amount: data.amount,
            transaction_type: data.transaction_type,
            location: data.location,
            device_info: data.device_info,
            timestamp: new Date(),
        });
        res.status(201).json({ message: 'Transaction created', transaction });
    } catch (err) {
        if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors[0].message });
        res.status(500).json({ error: 'Failed to create transaction' });
    }
});

// GET /api/transactions/:userId — get user's transaction history
router.get('/transactions/:userId', authenticate, async (req, res) => {
    try {
        const { userId } = req.params;
        // Users can only view their own; admins/analysts can view any
        if (req.user.role === 'user' && req.user.id !== userId) {
            return res.status(403).json({ error: 'Access denied' });
        }
        const transactions = await Transaction.findAll({
            where: { user_id: userId },
            order: [['timestamp', 'DESC']],
            limit: 100,
        });
        res.json({ transactions });
    } catch {
        res.status(500).json({ error: 'Failed to fetch transactions' });
    }
});

module.exports = router;
