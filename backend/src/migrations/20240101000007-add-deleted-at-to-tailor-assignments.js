'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableDescription = await queryInterface.describeTable('tailor_assignments');
    
    if (!tableDescription.deleted_at) {
      await queryInterface.addColumn('tailor_assignments', 'deleted_at', {
        type: Sequelize.DATE,
        allowNull: true,
      });
    }
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('tailor_assignments', 'deleted_at');
  },
};
