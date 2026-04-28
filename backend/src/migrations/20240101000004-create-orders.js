'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('customers', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
      name: { type: Sequelize.STRING(100), allowNull: false },
      phone: { type: Sequelize.STRING(20), allowNull: false, unique: true },
      email: { type: Sequelize.STRING(150), allowNull: true },
      address: { type: Sequelize.TEXT, allowNull: true },
      measurements: { type: Sequelize.JSON, allowNull: true },
      notes: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
    });

    await queryInterface.createTable('orders', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
      order_number: { type: Sequelize.STRING(30), allowNull: false, unique: true },
      customer_id: {
        type: Sequelize.INTEGER.UNSIGNED, allowNull: false,
        references: { model: 'customers', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'RESTRICT',
      },
      status: {
        type: Sequelize.ENUM('pending', 'stitching', 'qc', 'ready', 'delivered', 'cancelled'),
        allowNull: false, defaultValue: 'pending',
      },
      due_date: { type: Sequelize.DATEONLY, allowNull: true },
      total_selling_price: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      total_cost: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      profit: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      profit_margin: { type: Sequelize.DECIMAL(5, 2), allowNull: true },
      notes: { type: Sequelize.TEXT, allowNull: true },
      created_by: {
        type: Sequelize.INTEGER.UNSIGNED, allowNull: true,
        references: { model: 'users', key: 'id' }, onUpdate: 'CASCADE', onDelete: 'SET NULL',
      },
      delivered_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
    });

    await queryInterface.createTable('order_items', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
      order_id: {
        type: Sequelize.INTEGER.UNSIGNED, allowNull: false,
        references: { model: 'orders', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      inventory_id: {
        type: Sequelize.INTEGER.UNSIGNED, allowNull: false,
        references: { model: 'cloth_inventory', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'RESTRICT',
      },
      template_id: {
        type: Sequelize.INTEGER.UNSIGNED, allowNull: true,
        references: { model: 'accessory_templates', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'SET NULL',
      },
      garment_type: { type: Sequelize.STRING(50), allowNull: false },
      cloth_quantity_used: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      cloth_cost: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      accessory_cost: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      labor_cost: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      total_cost: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      selling_price: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      profit: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      status: {
        type: Sequelize.ENUM('pending', 'in_progress', 'done', 'cancelled'),
        allowNull: false, defaultValue: 'pending',
      },
      description: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
    });

    await queryInterface.addIndex('orders', ['customer_id']);
    await queryInterface.addIndex('orders', ['status']);
    await queryInterface.addIndex('orders', ['created_at']);
    await queryInterface.addIndex('orders', ['due_date']);
    await queryInterface.addIndex('order_items', ['order_id']);
    await queryInterface.addIndex('order_items', ['inventory_id']);
    await queryInterface.addIndex('order_items', ['status']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('order_items');
    await queryInterface.dropTable('orders');
    await queryInterface.dropTable('customers');
  },
};
