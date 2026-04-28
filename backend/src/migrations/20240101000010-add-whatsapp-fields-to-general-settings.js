'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const tableDescription = await queryInterface.describeTable('general_settings');
    
    if (!tableDescription.whatsapp_message) {
      await queryInterface.addColumn('general_settings', 'whatsapp_message', {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      });
    }
    if (!tableDescription.whatsapp_url) {
      await queryInterface.addColumn('general_settings', 'whatsapp_url', {
        type: Sequelize.STRING(500),
        allowNull: true,
      });
    }
    if (!tableDescription.whatsapp_api_key) {
      await queryInterface.addColumn('general_settings', 'whatsapp_api_key', {
        type: Sequelize.STRING(255),
        allowNull: true,
      });
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('general_settings', 'whatsapp_message');
    await queryInterface.removeColumn('general_settings', 'whatsapp_url');
    await queryInterface.removeColumn('general_settings', 'whatsapp_api_key');
  }
};