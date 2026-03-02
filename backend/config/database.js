// ===================================================================
// Database Configuration — Sequelize + SQLite (dev) / PostgreSQL (prod)
// ===================================================================
const { Sequelize } = require('sequelize');
const path = require('path');
const { logger } = require('../utils/logger');

// Use SQLite for local dev, PostgreSQL for production
const sequelize = process.env.DATABASE_URL
    ? new Sequelize(process.env.DATABASE_URL, {
        dialect: 'postgres',
        logging: false,
        dialectOptions: { ssl: { require: true, rejectUnauthorized: false } },
    })
    : new Sequelize({
        dialect: 'sqlite',
        storage: path.join(__dirname, '..', 'cyberguard.sqlite'),
        logging: false,
    });

// Import models
const User = require('../models/User')(sequelize);
const Transaction = require('../models/Transaction')(sequelize);
const FraudLog = require('../models/FraudLog')(sequelize);
const CyberThreatLog = require('../models/CyberThreatLog')(sequelize);
const AdminAction = require('../models/AdminAction')(sequelize);
const Notification = require('../models/Notification')(sequelize);
const LoginHistory = require('../models/LoginHistory')(sequelize);

// ===== Associations =====
User.hasMany(Transaction, { foreignKey: 'user_id' });
Transaction.belongsTo(User, { foreignKey: 'user_id' });

Transaction.hasMany(FraudLog, { foreignKey: 'transaction_id' });
FraudLog.belongsTo(Transaction, { foreignKey: 'transaction_id' });

User.hasMany(AdminAction, { foreignKey: 'admin_id' });
AdminAction.belongsTo(User, { foreignKey: 'admin_id', as: 'admin' });

User.hasMany(Notification, { foreignKey: 'user_id' });
Notification.belongsTo(User, { foreignKey: 'user_id' });

User.hasMany(LoginHistory, { foreignKey: 'user_id' });
LoginHistory.belongsTo(User, { foreignKey: 'user_id' });

// ===== Sync =====
async function syncDatabase() {
    await sequelize.sync();
    logger.info('Database tables synced.');
}

module.exports = { sequelize, syncDatabase, User, Transaction, FraudLog, CyberThreatLog, AdminAction, Notification, LoginHistory };
