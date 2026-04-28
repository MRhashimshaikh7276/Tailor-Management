'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableExists = await queryInterface.sequelize.query(
      "SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tailor_payments'"
    );

    if (tableExists[0].length === 0) {
      await queryInterface.createTable('tailor_payments', {
        id: {
          type: Sequelize.INTEGER.UNSIGNED,
          primaryKey: true,
          autoIncrement: true,
        },
        tailorId: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          field: 'tailor_id',
          references: {
            model: 'users',
            key: 'id',
          },
          onDelete: 'CASCADE',
        },
        amount: {
          type: Sequelize.DECIMAL(10, 2),
          allowNull: false,
        },
        type: {
          type: Sequelize.STRING(20),
          allowNull: false,
          defaultValue: 'advance',
        },
        status: {
          type: Sequelize.STRING(20),
          allowNull: true,
          defaultValue: 'completed',
        },
        paymentDate: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.NOW,
          field: 'payment_date',
        },
        description: {
          type: Sequelize.STRING(255),
          allowNull: true,
        },
        createdAt: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.NOW,
          field: 'created_at',
        },
        updatedAt: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.NOW,
          field: 'updated_at',
        },
        deletedAt: {
          type: Sequelize.DATE,
          allowNull: true,
          field: 'deleted_at',
        },
      }, {
        indexes: [
          {
            fields: ['tailor_id'],
            name: 'idx_tailor_id',
          },
          {
            fields: ['type'],
            name: 'idx_type',
          },
        ],
      });
    }
  },

  async down(queryInterface) {
    await queryInterface.dropTable('tailor_payments');
  }
};