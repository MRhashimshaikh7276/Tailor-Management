const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ClothInventory = sequelize.define(
    'ClothInventory',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      lotId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'cloth_lots', key: 'id' },
      },
      clothType: {
        type: DataTypes.ENUM('shirt_piece', 'pant_piece', 'fabric_roll', 'other'),
        allowNull: false,
      },
      quantityAvailable: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
        validate: { min: 0 },
      },
      quantityReserved: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
        validate: { min: 0 },
      },
      lowStockThreshold: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 5,
      },
      // Virtual: effective stock = available - reserved
      effectiveStock: {
        type: DataTypes.VIRTUAL,
        get() {
          return (
            parseFloat(this.quantityAvailable) -
            parseFloat(this.quantityReserved)
          );
        },
      },
      isLowStock: {
        type: DataTypes.VIRTUAL,
        get() {
          return this.quantityAvailable <= this.lowStockThreshold;
        },
      },
    },
    {
      tableName: 'cloth_inventory',
      underscored: true,
      paranoid: true,
    }
  );

  ClothInventory.associate = (models) => {
    ClothInventory.belongsTo(models.ClothLot, {
      foreignKey: 'lotId',
      as: 'lot',
    });
    ClothInventory.hasMany(models.OrderItem, {
      foreignKey: 'inventoryId',
      as: 'orderItems',
    });
    ClothInventory.hasMany(models.StockAdjustment, {
      foreignKey: 'inventoryId',
      as: 'adjustments',
    });
  };

  return ClothInventory;
};
