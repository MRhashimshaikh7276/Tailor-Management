'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableDescription = await queryInterface.describeTable('tailor_payments');
    
    if (!tableDescription.payment_date) {
      await queryInterface.addColumn('tailor_payments', 'payment_date', {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW
      });
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('tailor_payments', 'payment_date');
  }
};