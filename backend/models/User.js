// ===== User Model =====
const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    const User = sequelize.define('User', {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        name: { type: DataTypes.STRING, allowNull: false },
        email: { type: DataTypes.STRING, allowNull: false, unique: true, validate: { isEmail: true } },
        password_hash: { type: DataTypes.STRING, allowNull: false },
        role: { type: DataTypes.ENUM('user', 'admin', 'analyst'), defaultValue: 'user' },
        account_status: { type: DataTypes.ENUM('active', 'blocked', 'suspended'), defaultValue: 'active' },
    }, {
        tableName: 'users',
        timestamps: true,
        indexes: [{ fields: ['email'] }, { fields: ['role'] }],
    });
    return User;
};
