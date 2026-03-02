// ===== Notification Model =====
const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    const Notification = sequelize.define('Notification', {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        user_id: { type: DataTypes.UUID, allowNull: false },
        title: { type: DataTypes.STRING, allowNull: false },
        message: { type: DataTypes.TEXT, allowNull: false },
        type: { type: DataTypes.ENUM('fraud_alert', 'account', 'system', 'threat'), defaultValue: 'system' },
        severity: { type: DataTypes.ENUM('info', 'warning', 'critical'), defaultValue: 'info' },
        is_read: { type: DataTypes.BOOLEAN, defaultValue: false },
        metadata: { type: DataTypes.JSON, defaultValue: {} },
    }, {
        tableName: 'notifications',
        timestamps: true,
        indexes: [{ fields: ['user_id'] }, { fields: ['is_read'] }, { fields: ['type'] }],
    });
    return Notification;
};
