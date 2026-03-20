'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('TestAssignments', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      siteId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'Sites', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      testDefinitionId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'TestDefinitions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      periodStart: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      periodEnd: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      dueDate: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      status: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'pending',
      },
      completedAt: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      completedBy: {
        type: Sequelize.UUID,
        allowNull: true,
      },
      controlDate: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      isConform: {
        type: Sequelize.BOOLEAN,
        allowNull: true,
      },
      comment: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      attachments: {
        type: Sequelize.JSON,
        allowNull: true,
      },
      documentUrl: {
        type: Sequelize.STRING(500),
        allowNull: true,
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('TestAssignments', ['status']);
    await queryInterface.addIndex('TestAssignments', ['siteId', 'status']);
    await queryInterface.addIndex('TestAssignments', ['dueDate']);
    await queryInterface.addIndex('TestAssignments', ['siteId', 'testDefinitionId', 'periodStart'], {
      unique: true,
      name: 'unique_site_test_period',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('TestAssignments');
  },
};
