// ===== Transaction Model =====
const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    const Transaction = sequelize.define('Transaction', {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        user_id: { type: DataTypes.UUID, allowNull: false },
        amount: { type: DataTypes.FLOAT, allowNull: false },
        transaction_type: { type: DataTypes.ENUM('purchase', 'transfer', 'withdrawal', 'deposit', 'payment'), defaultValue: 'purchase' },
        location: { type: DataTypes.STRING, defaultValue: 'Unknown' },
        device_info: { type: DataTypes.STRING, defaultValue: 'Unknown' },
        timestamp: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
        fraud_score: { type: DataTypes.FLOAT, defaultValue: 0 },
        is_flagged: { type: DataTypes.BOOLEAN, defaultValue: false },
    }, {
        tableName: 'transactions',
        timestamps: true,
        indexes: [{ fields: ['user_id'] }, { fields: ['timestamp'] }, { fields: ['fraud_score'] }],
    });
    return Transaction;
};
