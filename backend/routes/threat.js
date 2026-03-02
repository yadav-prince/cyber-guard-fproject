// ===== Cyber Threat Routes =====
const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const { CyberThreatLog } = require('../config/database');
const { Op, fn, col } = require('sequelize');

// GET /api/threat/logs — list cyber threat logs
router.get('/logs', authenticate, authorize('admin', 'analyst'), async (req, res) => {
    try {
        const threats = await CyberThreatLog.findAll({ order: [['detected_at', 'DESC']], limit: 100 });
        res.json({ threats });
    } catch {
        res.status(500).json({ error: 'Failed to fetch threat logs' });
    }
});

// GET /api/threat/stats — threat statistics for analyst dashboard
router.get('/stats', authenticate, authorize('admin', 'analyst'), async (req, res) => {
    try {
        const totalThreats = await CyberThreatLog.count();
        const highRisk = await CyberThreatLog.count({ where: { risk_level: 'high' } });
        const criticalRisk = await CyberThreatLog.count({ where: { risk_level: 'critical' } });
        const mediumRisk = await CyberThreatLog.count({ where: { risk_level: 'medium' } });

        // Threats by hour (for heatmap)
        const threats = await CyberThreatLog.findAll({ attributes: ['detected_at', 'risk_level'], raw: true });
        const hourMap = {};
        for (let i = 0; i < 24; i += 2) {
            hourMap[i] = { hour: i, count: 0, risk: 0 };
        }
        threats.forEach(t => {
            const h = new Date(t.detected_at).getHours();
            const bucket = Math.floor(h / 2) * 2;
            if (hourMap[bucket]) {
                hourMap[bucket].count++;
                hourMap[bucket].risk += t.risk_level === 'high' || t.risk_level === 'critical' ? 10 : 5;
            }
        });
        const heatmap = Object.values(hourMap);

        // Top IPs
        const ipMap = {};
        threats.forEach(t => {
            // We don't have ip_address in raw, let's fetch separately
        });
        const topIPs = await CyberThreatLog.findAll({
            attributes: ['ip_address'],
            raw: true,
        });
        const ipCount = {};
        topIPs.forEach(t => {
            ipCount[t.ip_address] = (ipCount[t.ip_address] || 0) + 1;
        });
        const topIPList = Object.entries(ipCount)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([ip, count]) => ({ ip, count }));

        // Today's threats
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayThreats = await CyberThreatLog.count({ where: { detected_at: { [Op.gte]: today } } });

        res.json({
            totalThreats,
            highRisk: highRisk + criticalRisk,
            mediumRisk,
            todayThreats,
            heatmap,
            topIPs: topIPList,
        });
    } catch {
        res.status(500).json({ error: 'Failed to fetch threat stats' });
    }
});

// POST /api/threat/report — report a cyber threat
router.post('/report', authenticate, async (req, res) => {
    try {
        const { ip_address, request_pattern, risk_level } = req.body;
        const threat = await CyberThreatLog.create({
            ip_address: ip_address || req.ip,
            request_pattern: request_pattern || 'Manual report',
            risk_level: risk_level || 'medium',
            detected_at: new Date(),
        });
        res.status(201).json({ message: 'Threat reported', threat });
    } catch {
        res.status(500).json({ error: 'Failed to report threat' });
    }
});

module.exports = router;
