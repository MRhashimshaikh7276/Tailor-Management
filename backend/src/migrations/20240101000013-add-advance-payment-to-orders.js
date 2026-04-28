'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableDescription = await queryInterface.describeTable('orders');
    
    if (!tableDescription.advance_payment) {
      await queryInterface.addColumn('orders', 'advance_payment', {
        type: Sequelize.DECIMAL(10,2),
        allowNull: true,
        defaultValue: 0,
      });
    }
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('orders', 'advance_payment');
  },
};