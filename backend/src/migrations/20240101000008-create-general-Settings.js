'use Strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('general_settings', {
            id: {
                type: Sequelize.INTEGER.UNSIGNED,
                primaryKey: true,
                autoIncrement: true,
            },
            company_name: {

                type: Sequelize.STRING(100),
                allowNull: true,
            },
            company_logo: {
                type: Sequelize.STRING(255),
                allowNull: true,
            },
            company_address: {
                type: Sequelize.TEXT,
                allowNull: true,
            },
            company_number: {
                type: Sequelize.STRING(20),
                allowNull: true,
            },
            notes: {
                type: Sequelize.TEXT,
                allowNull: true,
            },
            created_at: {

                type: Sequelize.DATE,
                allowNull: false,
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
            },
        });
    }
};

module.exports.down = async function (queryInterface, Sequelize) {
    await queryInterface.dropTable('general_settings');
};

