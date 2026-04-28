const { DataTypes } = require('sequelize');

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableDescription = await queryInterface.describeTable('order_items');
    
    if (!tableDescription.measurements) {
      await queryInterface.addColumn('order_items', 'measurements', {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'Store item-specific measurements based on garmentType',
      });
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('order_items', 'measurements');
  },
};
