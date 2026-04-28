'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('cloth_lots', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
      lot_number: { type: Sequelize.STRING(50), allowNull: false, unique: true },
      fabric_type: { type: Sequelize.STRING(100), allowNull: false },
      color: { type: Sequelize.STRING(100), allowNull: false },
      purchase_price_per_unit: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      unit: { type: Sequelize.ENUM('yard', 'meter'), allowNull: false, defaultValue: 'meter' },
      supplier: { type: Sequelize.STRING(100), allowNull: true },
      purchased_at: { type: Sequelize.DATEONLY, allowNull: false },
      notes: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
    });

    await queryInterface.createTable('cloth_inventory', {
      id: { type: Sequelize.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
      lot_id: {
        type: Sequelize.INTEGER.UNSIGNED, allowNull: false,
        references: { model: 'cloth_lots', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'RESTRICT',
      },
      cloth_type: {
        type: Sequelize.ENUM('shirt_piece', 'pant_piece', 'fabric_roll', 'other'),
        allowNull: false,
      },
      quantity_available: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      quantity_reserved: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
      low_stock_threshold: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 5 },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
    });

    await queryInterface.addIndex('cloth_inventory', ['lot_id']);
    await queryInterface.addIndex('cloth_inventory', ['cloth_type']);
    await queryInterface.addIndex('cloth_inventory', ['quantity_available']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('cloth_inventory');
    await queryInterface.dropTable('cloth_lots');
  },
};
