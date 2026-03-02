// ===== FraudLog Model =====
const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    const FraudLog = sequelize.define('FraudLog', {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        transaction_id: { type: DataTypes.UUID, allowNull: false },
        anomaly_type: { type: DataTypes.STRING },
        model_confidence: { type: DataTypes.FLOAT },
    }, {
        tableName: 'fraud_logs',
        timestamps: true,
    });
    return FraudLog;
};
