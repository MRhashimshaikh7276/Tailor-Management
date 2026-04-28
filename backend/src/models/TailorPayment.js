const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    const TailorPayment = sequelize.define('TailorPayment', {
        id: {
            type: DataTypes.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
        },
        tailorId: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
        },
        amount: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
        },
        type: {
            type: DataTypes.STRING(20),
            allowNull: false,
            defaultValue: 'advance',
        },
        status: {
            type: DataTypes.STRING(20),
            allowNull: true,
            defaultValue: 'completed',
        },
        paymentDate: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
        description: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
    }, {
        tableName: 'tailor_payments',
        underscored: true,
        timestamps: true,
        paranoid: true,
    });

    TailorPayment.associate = (models) => {
        TailorPayment.belongsTo(models.User, { foreignKey: 'tailorId', as: 'tailor' });
    };

    return TailorPayment;
};