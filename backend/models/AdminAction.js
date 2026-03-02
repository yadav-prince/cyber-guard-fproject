// ===== AdminAction Model =====
const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    const AdminAction = sequelize.define('AdminAction', {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        admin_id: { type: DataTypes.UUID, allowNull: false },
        action_type: { type: DataTypes.STRING, allowNull: false },
        target_user: { type: DataTypes.UUID },
    }, {
        tableName: 'admin_actions',
        timestamps: true,
    });
    return AdminAction;
};
