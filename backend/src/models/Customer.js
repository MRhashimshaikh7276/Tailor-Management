const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Customer = sequelize.define(
    'Customer',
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
      phone: {
        type: DataTypes.STRING(20),
        allowNull: false,
        unique: true,
      },
      email: {
        type: DataTypes.STRING(150),
        allowNull: true,
        validate: { isEmail: true },
      },
      address: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      measurements: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'JSON object: { shirt:{ length, shoulder, upper_chest, middle_chest, lower_chest, sleeve_length, sleeve_bicep, sleeve_kaf,  collar }, pant:{ length, waist, thigh, calf, bottom } }',
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: 'customers',
      underscored: true,
      paranoid: true,
    }
  );

  Customer.associate = (models) => {
    Customer.hasMany(models.Order, {
      foreignKey: 'customerId',
      as: 'orders',
    });
  };

  return Customer;
};
