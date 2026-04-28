const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Accessory = sequelize.define(
    'Accessory',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      category: {
        type: DataTypes.ENUM('fastener', 'lining', 'trim', 'thread', 'other'),
        allowNull: false,
      },
      unit: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'piece',
      },
      quantityAvailable: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0,
        validate: { min: 0 },
      },
      costPerUnit: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        validate: { min: 0 },
      },
      lowStockThreshold: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 10,
      },
      supplier: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      isLowStock: {
        type: DataTypes.VIRTUAL,
        get() {
          return this.quantityAvailable <= this.lowStockThreshold;
        },
      },
    },
    {
      tableName: 'accessories',
      underscored: true,
      paranoid: true,
    }
  );

  Accessory.associate = (models) => {
    Accessory.hasMany(models.AccessoryTemplateItem, {
      foreignKey: 'accessoryId',
      as: 'templateItems',
    });
  };

  return Accessory;
};
