'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableDescription = await queryInterface.describeTable('accessory_template_items');
    
    if (!tableDescription.deleted_at) {
      await queryInterface.addColumn('accessory_template_items', 'deleted_at', {
        type: Sequelize.DATE,
        allowNull: true,
      });
    }
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('accessory_template_items', 'deleted_at');
  },
};
