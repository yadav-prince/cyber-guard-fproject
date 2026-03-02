// ===== Report Generation & Export Routes =====
const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const { Transaction, FraudLog, CyberThreatLog, User } = require('../config/database');
const { Op } = require('sequelize');

// Helper: convert array of objects to CSV string
function toCSV(data, columns) {
    if (!data.length) return columns.join(',') + '\n';
    const header = columns.join(',');
    const rows = data.map(row => columns.map(col => {
        let val = row[col] ?? '';
        val = String(val).replace(/"/g, '""');
        return `"${val}"`;
    }).join(','));
    return [header, ...rows].join('\n');
}

// POST /api/reports/generate — generate comprehensive report
router.post('/generate', authenticate, authorize('admin', 'analyst'), async (req, res) => {
    try {
        const { start_date, end_date } = req.body;
        const where = {};
        if (start_date || end_date) {
            where.createdAt = {};
            if (start_date) where.createdAt[Op.gte] = new Date(start_date);
            if (end_date) where.createdAt[Op.lte] = new Date(end_date);
        }

        const [totalUsers, totalTransactions, totalFrauds, totalThreats, flaggedTx, blockedUsers] = await Promise.all([
            User.count(),
            Transaction.count({ where }),
            FraudLog.count({ where }),
            CyberThreatLog.count({ where }),
            Transaction.count({ where: { ...where, is_flagged: true } }),
            User.count({ where: { account_status: 'blocked' } }),
        ]);

        // Risk distribution
        const transactions = await Transaction.findAll({ where, attributes: ['fraud_score'] });
        const riskDist = { low: 0, medium: 0, high: 0 };
        transactions.forEach(t => {
            if (t.fraud_score > 70) riskDist.high++;
            else if (t.fraud_score > 40) riskDist.medium++;
            else riskDist.low++;
        });

        res.json({
            generated_at: new Date().toISOString(),
            generated_by: req.user.name,
            period: { start: start_date || 'All time', end: end_date || 'Present' },
            summary: { totalUsers, totalTransactions, totalFrauds, totalThreats, flaggedTx, blockedUsers },
            risk_distribution: riskDist,
            fraud_rate: totalTransactions > 0 ? ((flaggedTx / totalTransactions) * 100).toFixed(2) + '%' : '0%',
        });
    } catch {
        res.status(500).json({ error: 'Failed to generate report' });
    }
});

// GET /api/reports/export/transactions — CSV export
router.get('/export/transactions', authenticate, authorize('admin', 'analyst'), async (req, res) => {
    try {
        const transactions = await Transaction.findAll({ order: [['timestamp', 'DESC']], limit: 1000, raw: true });
        const csv = toCSV(transactions, ['id', 'user_id', 'amount', 'transaction_type', 'location', 'device_info', 'fraud_score', 'is_flagged', 'timestamp']);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=transactions_export.csv');
        res.send(csv);
    } catch {
        res.status(500).json({ error: 'Export failed' });
    }
});

// GET /api/reports/export/fraud-logs — CSV export
router.get('/export/fraud-logs', authenticate, authorize('admin', 'analyst'), async (req, res) => {
    try {
        const logs = await FraudLog.findAll({ order: [['createdAt', 'DESC']], limit: 1000, raw: true });
        const csv = toCSV(logs, ['id', 'transaction_id', 'anomaly_type', 'model_confidence', 'createdAt']);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=fraud_logs_export.csv');
        res.send(csv);
    } catch {
        res.status(500).json({ error: 'Export failed' });
    }
});

// GET /api/reports/export/threats — CSV export
router.get('/export/threats', authenticate, authorize('admin', 'analyst'), async (req, res) => {
    try {
        const threats = await CyberThreatLog.findAll({ order: [['detected_at', 'DESC']], limit: 1000, raw: true });
        const csv = toCSV(threats, ['id', 'ip_address', 'request_pattern', 'risk_level', 'detected_at']);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=threats_export.csv');
        res.send(csv);
    } catch {
        res.status(500).json({ error: 'Export failed' });
    }
});

module.exports = router;
