'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tailor_assignments', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
      order_item_id: {
        type: Sequelize.INTEGER.UNSIGNED, allowNull: false,
        references: { model: 'order_items', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      tailor_id: {
        type: Sequelize.INTEGER.UNSIGNED, allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'RESTRICT',
      },
      labor_cost: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      assigned_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
      completed_at: { type: Sequelize.DATE, allowNull: true },
      is_completed: { type: Sequelize.BOOLEAN, defaultValue: false },
      notes: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
    });

    await queryInterface.createTable('stock_adjustments', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
      inventory_id: {
        type: Sequelize.INTEGER.UNSIGNED, allowNull: false,
        references: { model: 'cloth_inventory', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'RESTRICT',
      },
      adjusted_by: {
        type: Sequelize.INTEGER.UNSIGNED, allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'RESTRICT',
      },
      type: { type: Sequelize.ENUM('add', 'subtract', 'correction'), allowNull: false },
      quantity: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      quantity_before: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      quantity_after: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      reason: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
    });

    await queryInterface.addIndex('tailor_assignments', ['order_item_id']);
    await queryInterface.addIndex('tailor_assignments', ['tailor_id']);
    await queryInterface.addIndex('tailor_assignments', ['is_completed']);
    await queryInterface.addIndex('stock_adjustments', ['inventory_id']);
    await queryInterface.addIndex('stock_adjustments', ['adjusted_by']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('tailor_assignments');
    await queryInterface.dropTable('stock_adjustments');
  },
};
