'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('accessories', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
      name: { type: Sequelize.STRING(100), allowNull: false },
      category: { type: Sequelize.ENUM('fastener', 'lining', 'trim', 'thread', 'other'), allowNull: false },
      unit: { type: Sequelize.STRING(20), allowNull: false, defaultValue: 'piece' },
      quantity_available: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      cost_per_unit: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      low_stock_threshold: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 10 },
      supplier: { type: Sequelize.STRING(100), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
    });

    await queryInterface.createTable('accessory_templates', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
      name: { type: Sequelize.STRING(100), allowNull: false },
      garment_type: { type: Sequelize.STRING(50), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      is_active: { type: Sequelize.BOOLEAN, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
    });

    await queryInterface.createTable('accessory_template_items', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
      template_id: {
        type: Sequelize.INTEGER.UNSIGNED, allowNull: false,
        references: { model: 'accessory_templates', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      accessory_id: {
        type: Sequelize.INTEGER.UNSIGNED, allowNull: false,
        references: { model: 'accessories', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'RESTRICT',
      },
      quantity_required: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
    });

    await queryInterface.addIndex('accessory_template_items', ['template_id']);
    await queryInterface.addIndex('accessory_template_items', ['accessory_id']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('accessory_template_items');
    await queryInterface.dropTable('accessory_templates');
    await queryInterface.dropTable('accessories');
  },
};
