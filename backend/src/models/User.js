const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');

module.exports = (sequelize) => {
  const User = sequelize.define(
    'User',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: { len: [2, 100] },
      },
      email: {
        type: DataTypes.STRING(150),
        allowNull: false,
        unique: true,
        validate: { isEmail: true },
      },
      passwordHash: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      role: {
        type: DataTypes.ENUM('admin', 'manager', 'staff', 'tailor'),
        allowNull: false,
        defaultValue: 'staff',
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      refreshToken: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      phone: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
    },
    {
      tableName: 'users',
      underscored: true,
      paranoid: true,
      defaultScope: {
        attributes: { exclude: ['passwordHash', 'refreshToken'] },
      },
      scopes: {
        withPassword: { attributes: {} },
        withToken: { attributes: {} },
      },
    }
  );

  // Instance methods
  User.prototype.validatePassword = async function (password) {
    return bcrypt.compare(password, this.passwordHash);
  };

  // Hooks
  User.beforeCreate(async (user) => {
    if (user.passwordHash) {
      user.passwordHash = await bcrypt.hash(user.passwordHash, 12);
    }
  });

  User.beforeUpdate(async (user) => {
    if (user.changed('passwordHash')) {
      user.passwordHash = await bcrypt.hash(user.passwordHash, 12);
    }
  });

  User.associate = (models) => {
    User.hasMany(models.Order, { foreignKey: 'createdBy', as: 'createdOrders' });
    User.hasMany(models.TailorAssignment, { foreignKey: 'tailorId', as: 'assignments' });
    User.hasMany(models.StockAdjustment, { foreignKey: 'adjustedBy', as: 'stockAdjustments' });
  };

  return User;
};
