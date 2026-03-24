'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('TestResponses', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      testAssignmentId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'TestAssignments', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      testQuestionId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'TestQuestions', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      answer: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      isConform: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
      },
      note: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      attachmentUrl: {
        type: Sequelize.STRING(500),
        allowNull: true,
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('NOW'),
      },
    });

    await queryInterface.addIndex('TestResponses', ['testAssignmentId']);
    await queryInterface.addIndex('TestResponses', ['testQuestionId']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('TestResponses');
  },
};
