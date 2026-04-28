const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const StockAdjustment = sequelize.define(
    'StockAdjustment',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      inventoryId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'cloth_inventory', key: 'id' },
      },
      adjustedBy: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
      },
      type: {
        type: DataTypes.ENUM('add', 'subtract', 'correction'),
        allowNull: false,
      },
      quantity: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },
      quantityBefore: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },
      quantityAfter: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },
      reason: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: 'stock_adjustments',
      underscored: true,
      timestamps: true,
      updatedAt: false,
    }
  );

  StockAdjustment.associate = (models) => {
    StockAdjustment.belongsTo(models.ClothInventory, {
      foreignKey: 'inventoryId',
      as: 'inventory',
    });
    StockAdjustment.belongsTo(models.User, {
      foreignKey: 'adjustedBy',
      as: 'adjustedByUser',
    });
  };

  return StockAdjustment;
};
