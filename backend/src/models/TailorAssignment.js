const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const TailorAssignment = sequelize.define(
    'TailorAssignment',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      orderItemId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'order_items', key: 'id' },
      },
      tailorId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
      },
      laborCost: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        validate: { min: 0 },
      },
      assignedAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      completedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      isCompleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: 'tailor_assignments',
      underscored: true,
      timestamps: true,
      paranoid: true,
    }
  );

  TailorAssignment.associate = (models) => {
    TailorAssignment.belongsTo(models.OrderItem, {
      foreignKey: 'orderItemId',
      as: 'orderItem',
    });
    TailorAssignment.belongsTo(models.User, {
      foreignKey: 'tailorId',
      as: 'tailor',
    });
  };

  return TailorAssignment;
};
