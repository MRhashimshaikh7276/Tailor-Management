module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('users', 'settlement_frequency', {
      type: Sequelize.ENUM('weekly', 'biweekly', 'monthly'),
      defaultValue: 'weekly',
      allowNull: true
    });
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('users', 'settlement_frequency');
  }
};