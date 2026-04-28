'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableDescription = await queryInterface.describeTable('tailor_payments');
    
    // Add status column if it doesn't exist
    if (!tableDescription.status) {
      await queryInterface.addColumn('tailor_payments', 'status', {
        type: Sequelize.STRING(20),
        allowNull: true,
        defaultValue: 'completed'
      });
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('tailor_payments', 'status');
  }
};
