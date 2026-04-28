const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    const TailorHistory = sequelize.define('TailorHistory', {
        id: {
            type: DataTypes.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
        },
        tailorId: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
        },
        orderItemId: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
        },
        assignmentId: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
        },
        status: {
            type: DataTypes.ENUM('assigned', 'in_progress', 'completed', 'rejected'),
            allowNull: false,
        },
        completionDate: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        advanceAmount: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true,
            defaultValue: 0,
        },
        advanceDate: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        laborCost: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true,
            defaultValue: 0,
        },
        remarks: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
    }, {
        tableName: 'tailor_history',
        underscored: true,
        timestamps: true,
        paranoid: true,
    });

    TailorHistory.associate = (models) => {
        TailorHistory.belongsTo(models.User, { foreignKey: 'tailorId', as: 'tailor' });
        TailorHistory.belongsTo(models.OrderItem, { foreignKey: 'orderItemId', as: 'orderItem' });
        TailorHistory.belongsTo(models.TailorAssignment, { foreignKey: 'assignmentId', as: 'assignment' });
    };

    return TailorHistory;
};