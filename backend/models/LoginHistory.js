// ===== Login History Model =====
const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    const LoginHistory = sequelize.define('LoginHistory', {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        user_id: { type: DataTypes.UUID, allowNull: false },
        ip_address: { type: DataTypes.STRING, defaultValue: 'Unknown' },
        device_info: { type: DataTypes.STRING, defaultValue: 'Unknown' },
        location: { type: DataTypes.STRING, defaultValue: 'Unknown' },
        login_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
        status: { type: DataTypes.ENUM('success', 'failed'), defaultValue: 'success' },
    }, {
        tableName: 'login_history',
        timestamps: false,
        indexes: [{ fields: ['user_id'] }, { fields: ['login_at'] }],
    });
    return LoginHistory;
};
