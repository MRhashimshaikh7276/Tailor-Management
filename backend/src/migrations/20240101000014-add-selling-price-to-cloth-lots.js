'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableDescription = await queryInterface.describeTable('cloth_lots');
    
    if (!tableDescription.selling_price) {
      await queryInterface.addColumn('cloth_lots', 'selling_price', {
        type: Sequelize.DECIMAL(10,2),
        allowNull: true,
      });
    }
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('cloth_lots', 'selling_price_per_unit');
  },
};
