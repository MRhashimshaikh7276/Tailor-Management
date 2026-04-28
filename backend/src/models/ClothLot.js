const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ClothLot = sequelize.define(
    'ClothLot',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      lotNumber: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
      },
      fabricType: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      color: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      purchasePricePerUnit: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        validate: { min: 0 },
      },
      sellingPricePerUnit: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        validate: { min: 0 },
      },
      unit: {
        type: DataTypes.ENUM('yard', 'meter'),
        allowNull: false,
        defaultValue: 'meter',
      },
      supplier: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      supplierPhone: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      purchasedAt: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: 'cloth_lots',
      underscored: true,
      paranoid: true,
    }
  );

  ClothLot.associate = (models) => {
    ClothLot.hasMany(models.ClothInventory, {
      foreignKey: 'lotId',
      as: 'inventory',
    });
  };

  return ClothLot;
};
