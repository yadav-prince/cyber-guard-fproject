// ===================================================================
// CyberGuard AI — Backend Server Entry Point
// ===================================================================
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { logger } = require('./utils/logger');
const { sequelize, syncDatabase } = require('./config/database');

const authRoutes = require('./routes/auth');
const transactionRoutes = require('./routes/transactions');
const fraudRoutes = require('./routes/fraud');
const adminRoutes = require('./routes/admin');
const threatRoutes = require('./routes/threat');
const notificationRoutes = require('./routes/notifications');
const reportRoutes = require('./routes/reports');

const app = express();
const PORT = process.env.PORT || 5000;

// ===== Security Middleware =====
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*', credentials: true }));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ===== Rate Limiting =====
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 200,
    message: { error: 'Too many requests, please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
});
app.use('/api/', limiter);

// Stricter rate limit for auth
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: { error: 'Too many authentication attempts. Try again later.' },
});
app.use('/api/auth/', authLimiter);

// ===== Request Logging =====
app.use((req, _res, next) => {
    logger.info(`${req.method} ${req.path}`, { ip: req.ip, userAgent: req.get('User-Agent') });
    next();
});

// ===== Routes =====
app.use('/api/auth', authRoutes);
app.use('/api', transactionRoutes);
app.use('/api/fraud', fraudRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/threat', threatRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportRoutes);

// ===== Health Check =====
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'CyberGuard AI Backend', uptime: process.uptime() });
});

// ===== Error Handler =====
app.use((err, _req, res, _next) => {
    logger.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

// ===== Start Server =====
async function start() {
    try {
        await syncDatabase();
        logger.info('Database synced successfully');
        app.listen(PORT, () => {
            logger.info(`CyberGuard AI Backend running on port ${PORT}`);
            console.log(`\n🛡️  CyberGuard AI Backend → http://localhost:${PORT}\n`);
        });
    } catch (err) {
        logger.error('Failed to start server:', err);
        process.exit(1);
    }
}

start();

module.exports = app;
