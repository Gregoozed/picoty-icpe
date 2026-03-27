'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('TestAssignments', 'archivedAt', {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addColumn('TestAssignments', 'archivedReason', {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    await queryInterface.addColumn('TestAssignments', 'replayOfId', {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: 'TestAssignments', key: 'id' },
      onDelete: 'SET NULL',
      onUpdate: 'CASCADE',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('TestAssignments', 'replayOfId');
    await queryInterface.removeColumn('TestAssignments', 'archivedReason');
    await queryInterface.removeColumn('TestAssignments', 'archivedAt');
  },
};
