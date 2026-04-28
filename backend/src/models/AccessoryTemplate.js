const { DataTypes } = require('sequelize');

module.exports.AccessoryTemplate = (sequelize) => {
  const AccessoryTemplate = sequelize.define(
    'AccessoryTemplate',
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
      garmentType: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
    },
    {
      tableName: 'accessory_templates',
      underscored: true,
      paranoid: true,
    }
  );

  AccessoryTemplate.associate = (models) => {
    AccessoryTemplate.hasMany(models.AccessoryTemplateItem, {
      foreignKey: 'templateId',
      as: 'items',
    });
    AccessoryTemplate.hasMany(models.OrderItem, {
      foreignKey: 'templateId',
      as: 'orderItems',
    });
  };

  return AccessoryTemplate;
};

module.exports.AccessoryTemplateItem = (sequelize) => {
  const AccessoryTemplateItem = sequelize.define(
    'AccessoryTemplateItem',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true,
      },
      templateId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'accessory_templates', key: 'id' },
      },
      accessoryId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'accessories', key: 'id' },
      },
      quantityRequired: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        validate: { min: 0.01 },
      },
    },
    {
      tableName: 'accessory_template_items',
      underscored: true,
      timestamps: true,
      paranoid: true,
    }
  );

  AccessoryTemplateItem.associate = (models) => {
    AccessoryTemplateItem.belongsTo(models.AccessoryTemplate, {
      foreignKey: 'templateId',
      as: 'template',
    });
    AccessoryTemplateItem.belongsTo(models.Accessory, {
      foreignKey: 'accessoryId',
      as: 'accessory',
    });
  };

  return AccessoryTemplateItem;
};
