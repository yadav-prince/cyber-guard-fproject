// ===== CyberThreatLog Model =====
const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    const CyberThreatLog = sequelize.define('CyberThreatLog', {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        ip_address: { type: DataTypes.STRING, allowNull: false },
        request_pattern: { type: DataTypes.STRING },
        risk_level: { type: DataTypes.ENUM('low', 'medium', 'high', 'critical'), defaultValue: 'low' },
        detected_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    }, {
        tableName: 'cyber_threat_logs',
        timestamps: true,
    });
    return CyberThreatLog;
};
