// ===== Fraud Detection Routes =====
// Proxies to the Python AI microservice, with local fallback
const router = require('express').Router();
const axios = require('axios');
const { authenticate } = require('../middleware/auth');
const { Transaction, FraudLog, Notification } = require('../config/database');

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

// POST /api/fraud/analyze — run fraud analysis on a transaction
router.post('/analyze', authenticate, async (req, res) => {
    try {
        const { transaction_id, amount, transaction_type, location, device_info } = req.body;

        let fraudResult;
        try {
            // Try calling the Python AI microservice
            const aiResponse = await axios.post(`${AI_SERVICE_URL}/analyze`, {
                amount, transaction_type, location, device_info,
            }, { timeout: 5000 });
            fraudResult = aiResponse.data;
        } catch {
            // Fallback: built-in heuristic-based fraud scoring
            fraudResult = heuristicFraudScore(amount, transaction_type, location, device_info);
        }

        // Update transaction with fraud score
        if (transaction_id) {
            await Transaction.update(
                { fraud_score: fraudResult.fraud_score, is_flagged: fraudResult.fraud_score > 70 },
                { where: { id: transaction_id } }
            );

            // Log fraud if score is suspicious
            if (fraudResult.fraud_score > 40) {
                await FraudLog.create({
                    transaction_id,
                    anomaly_type: fraudResult.anomaly_type || 'Suspicious Activity',
                    model_confidence: fraudResult.fraud_score,
                });
            }
        }

        // Auto-generate notifications based on fraud severity
        if (fraudResult.fraud_score > 70) {
            await Notification.create({
                user_id: req.user.id,
                title: '🚨 High Fraud Risk Detected',
                message: `Transaction of $${amount} flagged with ${fraudResult.fraud_score}% fraud score. ${fraudResult.recommendation}`,
                type: 'fraud_alert',
                severity: 'critical',
                metadata: { transaction_id, fraud_score: fraudResult.fraud_score },
            });
        } else if (fraudResult.fraud_score > 40) {
            await Notification.create({
                user_id: req.user.id,
                title: '⚡ Medium Risk Transaction',
                message: `Transaction of $${amount} has a ${fraudResult.fraud_score}% fraud score. Please review.`,
                type: 'fraud_alert',
                severity: 'warning',
                metadata: { transaction_id, fraud_score: fraudResult.fraud_score },
            });
        }

        res.json(fraudResult);
    } catch (err) {
        res.status(500).json({ error: 'Fraud analysis failed' });
    }
});

// POST /api/fraud/batch — batch analyze multiple transactions
router.post('/batch', authenticate, async (req, res) => {
    try {
        const { transactions } = req.body;
        if (!Array.isArray(transactions) || transactions.length === 0) {
            return res.status(400).json({ error: 'Provide an array of transactions' });
        }

        const results = [];
        for (const tx of transactions.slice(0, 20)) { // limit to 20
            try {
                const aiResponse = await axios.post(`${AI_SERVICE_URL}/analyze`, {
                    amount: tx.amount,
                    transaction_type: tx.transaction_type || 'purchase',
                    location: tx.location || 'Unknown',
                    device_info: tx.device_info || 'Unknown',
                }, { timeout: 5000 });
                results.push({ ...tx, ...aiResponse.data });
            } catch {
                results.push({ ...tx, ...heuristicFraudScore(tx.amount, tx.transaction_type, tx.location, tx.device_info) });
            }
        }

        res.json({ results, total: results.length });
    } catch {
        res.status(500).json({ error: 'Batch analysis failed' });
    }
});

// GET /api/fraud/history — fraud analysis history
router.get('/history', authenticate, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;

        const { count, rows } = await FraudLog.findAndCountAll({
            order: [['createdAt', 'DESC']],
            limit,
            offset,
            include: [{ model: Transaction, attributes: ['amount', 'transaction_type', 'location', 'user_id'] }],
        });

        res.json({ history: rows, total: count, page, totalPages: Math.ceil(count / limit) });
    } catch {
        res.status(500).json({ error: 'Failed to fetch fraud history' });
    }
});

// ===== Heuristic Fallback =====
function heuristicFraudScore(amount, type, location, device) {
    let score = 0;

    if (amount > 10000) score += 35;
    else if (amount > 5000) score += 25;
    else if (amount > 1000) score += 10;

    if (type === 'withdrawal' || type === 'transfer') score += 15;

    const highRiskLocations = ['unknown', 'vpn', 'tor', 'proxy'];
    if (highRiskLocations.some(l => (location || '').toLowerCase().includes(l))) score += 20;

    if (!device || device === 'Unknown') score += 10;

    score += Math.floor(Math.random() * 15);
    score = Math.min(score, 99);

    const risk_level = score > 70 ? 'high' : score > 40 ? 'medium' : 'low';
    let anomaly_type = null;
    if (score > 70) anomaly_type = 'High-value suspicious transaction';
    else if (score > 40) anomaly_type = 'Moderate risk pattern detected';

    const recommendations = {
        high: 'Block transaction immediately. Require identity verification.',
        medium: 'Flag for manual review. Request additional authentication.',
        low: 'Transaction appears normal. Continue monitoring.',
    };

    return {
        fraud_score: score,
        risk_level,
        anomaly_type,
        recommendation: recommendations[risk_level],
    };
}

module.exports = router;
