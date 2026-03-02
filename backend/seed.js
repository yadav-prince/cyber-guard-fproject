// ===================================================================
// CyberGuard AI — Database Seed Script
// Populates realistic demo data for development & demonstration
// Run: node seed.js
// ===================================================================
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { v4: uuid } = require('uuid');
const { sequelize, syncDatabase, User, Transaction, FraudLog, CyberThreatLog, AdminAction, Notification, LoginHistory } = require('./config/database');

const USERS = [
    { id: uuid(), name: 'Admin Kumar', email: 'admin@cyberguard.ai', role: 'admin', password: 'admin123' },
    { id: uuid(), name: 'Analyst Sharma', email: 'analyst@cyberguard.ai', role: 'analyst', password: 'analyst123' },
    { id: uuid(), name: 'Prince User', email: 'user@cyberguard.ai', role: 'user', password: 'user123' },
    { id: uuid(), name: 'Rahul Verma', email: 'rahul@test.com', role: 'user', password: 'test123' },
    { id: uuid(), name: 'Priya Singh', email: 'priya@test.com', role: 'user', password: 'test123' },
    { id: uuid(), name: 'Amit Patel', email: 'amit@test.com', role: 'user', password: 'test123' },
];

const TX_TYPES = ['purchase', 'transfer', 'withdrawal', 'deposit', 'payment'];
const LOCATIONS = ['Mumbai, India', 'Delhi, India', 'New York, USA', 'London, UK', 'Tor Network', 'VPN', 'Tokyo, Japan', 'Unknown', 'Dubai, UAE', 'Berlin, Germany'];
const DEVICES = ['Chrome/Windows', 'Safari/iPhone', 'Firefox/Linux', 'Edge/Windows', 'Unknown Device', 'Mobile App', 'Chrome/Android', 'Brave/Mac'];
const ANOMALY_TYPES = ['High-value suspicious transaction', 'Suspicious location detected', 'Unusual transaction pattern', 'Moderate risk pattern detected', 'Rapid transaction frequency', 'New device high-value transfer', 'Cross-border suspicious activity'];
const THREAT_PATTERNS = ['Brute Force Login', 'DDoS Attack Pattern', 'SQL Injection Attempt', 'Credential Stuffing', 'API Scraping', 'XSS Payload Detected', 'Port Scanning', 'Unusual Login Pattern', 'Rate Limit Bypass', 'Session Hijacking Attempt'];
const THREAT_IPS = ['192.168.1.45', '10.0.0.12', '172.16.0.88', '203.45.67.89', '45.33.100.20', '78.120.55.12', '140.82.121.4', '88.150.30.55', '91.220.10.77', '185.220.101.5', '23.129.64.100', '103.28.52.13'];

function randomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function randomItem(arr) { return arr[randomInt(0, arr.length - 1)]; }
function randomDate(daysBack) {
    const d = new Date();
    d.setDate(d.getDate() - randomInt(0, daysBack));
    d.setHours(randomInt(0, 23), randomInt(0, 59), randomInt(0, 59));
    return d;
}

async function seed() {
    console.log('\n🌱 CyberGuard AI — Seeding Database...\n');

    // Force sync will drop and recreate all tables
    console.log('🔄 Resetting database tables...');
    await sequelize.sync({ force: true });
    console.log('   ✅ Tables recreated');

    // 1. Create Users
    console.log('👤 Creating users...');
    for (const u of USERS) {
        const password_hash = await bcrypt.hash(u.password, 12);
        await User.create({ id: u.id, name: u.name, email: u.email, password_hash, role: u.role });
    }
    console.log(`   ✅ Created ${USERS.length} users`);

    // 2. Create Transactions (60 per regular user)
    console.log('💳 Creating transactions...');
    const allTransactions = [];
    const regularUsers = USERS.filter(u => u.role === 'user');
    for (const u of regularUsers) {
        for (let i = 0; i < 60; i++) {
            const amount = parseFloat((Math.random() * 15000 + 10).toFixed(2));
            const fraudScore = Math.random() > 0.8 ? randomInt(50, 95) : randomInt(0, 40);
            const isFlagged = fraudScore > 70;
            const tx = await Transaction.create({
                id: uuid(),
                user_id: u.id,
                amount,
                transaction_type: randomItem(TX_TYPES),
                location: randomItem(LOCATIONS),
                device_info: randomItem(DEVICES),
                timestamp: randomDate(30),
                fraud_score: fraudScore,
                is_flagged: isFlagged,
            });
            allTransactions.push(tx);
        }
    }
    console.log(`   ✅ Created ${allTransactions.length} transactions`);

    // 3. Create Fraud Logs for flagged transactions
    console.log('🚨 Creating fraud logs...');
    const suspiciousTx = allTransactions.filter(t => t.fraud_score > 40);
    let fraudCount = 0;
    for (const tx of suspiciousTx) {
        await FraudLog.create({
            transaction_id: tx.id,
            anomaly_type: randomItem(ANOMALY_TYPES),
            model_confidence: tx.fraud_score,
        });
        fraudCount++;
    }
    console.log(`   ✅ Created ${fraudCount} fraud logs`);

    // 4. Create Cyber Threat Logs
    console.log('🛡️  Creating cyber threat logs...');
    const threatCount = 25;
    for (let i = 0; i < threatCount; i++) {
        const riskLevels = ['low', 'medium', 'high', 'critical'];
        await CyberThreatLog.create({
            ip_address: randomItem(THREAT_IPS),
            request_pattern: randomItem(THREAT_PATTERNS),
            risk_level: randomItem(riskLevels),
            detected_at: randomDate(14),
        });
    }
    console.log(`   ✅ Created ${threatCount} threat logs`);

    // 5. Create Admin Actions
    console.log('🔧 Creating admin actions...');
    const adminUser = USERS.find(u => u.role === 'admin');
    const actionTypes = ['block_user', 'unblock_user', 'change_role', 'suspend_user'];
    for (let i = 0; i < 8; i++) {
        await AdminAction.create({
            admin_id: adminUser.id,
            action_type: randomItem(actionTypes),
            target_user: randomItem(regularUsers).id,
        });
    }
    console.log('   ✅ Created 8 admin actions');

    // 6. Create Notifications
    console.log('🔔 Creating notifications...');
    const notifTemplates = [
        { title: 'Suspicious Transaction Detected', message: 'A high-risk transaction of $8,500 was flagged by our AI system.', type: 'fraud_alert', severity: 'critical' },
        { title: 'Login from New Device', message: 'A login was detected from a new device: Chrome/Android.', type: 'system', severity: 'warning' },
        { title: 'Weekly Security Report', message: 'Your weekly security summary is ready. 3 transactions monitored, 0 threats found.', type: 'system', severity: 'info' },
        { title: 'Fraud Alert', message: 'Transaction from Tor Network flagged with 87% fraud probability.', type: 'fraud_alert', severity: 'critical' },
        { title: 'Account Security Check', message: 'Please verify your recent activity. Unusual login pattern detected.', type: 'account', severity: 'warning' },
        { title: 'New Threat Detected', message: 'Brute force attempt from IP 203.45.67.89 blocked automatically.', type: 'threat', severity: 'critical' },
        { title: 'System Update', message: 'CyberGuard AI models have been updated with improved accuracy.', type: 'system', severity: 'info' },
        { title: 'Transaction Approved', message: 'Your $250 purchase has been analyzed and approved.', type: 'system', severity: 'info' },
    ];
    for (const u of USERS) {
        const count = randomInt(3, 6);
        for (let i = 0; i < count; i++) {
            const tmpl = randomItem(notifTemplates);
            await Notification.create({
                user_id: u.id,
                ...tmpl,
                is_read: Math.random() > 0.5,
            });
        }
    }
    console.log('   ✅ Created notifications for all users');

    // 7. Create Login History
    console.log('📋 Creating login history...');
    for (const u of USERS) {
        for (let i = 0; i < randomInt(5, 12); i++) {
            await LoginHistory.create({
                user_id: u.id,
                ip_address: `${randomInt(100, 220)}.${randomInt(0, 255)}.${randomInt(0, 255)}.${randomInt(1, 254)}`,
                device_info: randomItem(DEVICES),
                location: randomItem(LOCATIONS),
                login_at: randomDate(14),
                status: Math.random() > 0.1 ? 'success' : 'failed',
            });
        }
    }
    console.log('   ✅ Created login history');

    console.log('\n============================================================');
    console.log('  ✅ Database seeded successfully!');
    console.log('============================================================');
    console.log('\n  Login Credentials:');
    console.log('  ─────────────────────────────────────');
    console.log('  Admin:   admin@cyberguard.ai   / admin123');
    console.log('  Analyst: analyst@cyberguard.ai / analyst123');
    console.log('  User:    user@cyberguard.ai    / user123');
    console.log('  ─────────────────────────────────────\n');

    process.exit(0);
}

seed().catch(err => {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
});
