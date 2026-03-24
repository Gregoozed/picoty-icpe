'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('TestQuestions', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      testDefinitionId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'TestDefinitions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      label: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      expectedAnswer: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      orderIndex: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
    });

    await queryInterface.addIndex('TestQuestions', ['testDefinitionId']);
    await queryInterface.addIndex('TestQuestions', ['testDefinitionId', 'orderIndex']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('TestQuestions');
  },
};
