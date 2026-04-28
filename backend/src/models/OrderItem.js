const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const OrderItem = sequelize.define(
    'OrderItem',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      orderId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'orders', key: 'id' },
      },
      inventoryId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'cloth_inventory', key: 'id' },
      },
      templateId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'accessory_templates', key: 'id' },
      },
      garmentType: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      clothQuantityUsed: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        validate: { min: 0.01 },
      },
      clothCost: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
      },
      accessoryCost: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
      },
      laborCost: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
      },
      totalCost: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
      },
      sellingPrice: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
      },
      profit: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
      },
      status: {
        type: DataTypes.ENUM('pending', 'in_progress', 'done', 'cancelled'),
        allowNull: false,
        defaultValue: 'pending',
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      measurements: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'Store item-specific measurements based on garmentType',
      },
    },
    {
      tableName: 'order_items',
      underscored: true,
      paranoid: true,
    }
  );

  OrderItem.associate = (models) => {
    OrderItem.belongsTo(models.Order, {
      foreignKey: 'orderId',
      as: 'order',
    });
    OrderItem.belongsTo(models.ClothInventory, {
      foreignKey: 'inventoryId',
      as: 'inventory',
    });
    OrderItem.belongsTo(models.AccessoryTemplate, {
      foreignKey: 'templateId',
      as: 'template',
    });
    OrderItem.hasMany(models.TailorAssignment, {
      foreignKey: 'orderItemId',
      as: 'assignments',
    });
  };

  return OrderItem;
};
