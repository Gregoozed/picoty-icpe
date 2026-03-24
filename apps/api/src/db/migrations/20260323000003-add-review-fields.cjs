'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Add review fields to TestAssignments
    await queryInterface.addColumn('TestAssignments', 'reviewedBy', {
      type: Sequelize.UUID,
      allowNull: true,
    });
    await queryInterface.addColumn('TestAssignments', 'reviewedAt', {
      type: Sequelize.DATE,
      allowNull: true,
    });

    // Add admin review fields to TestResponses
    await queryInterface.addColumn('TestResponses', 'adminNote', {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    await queryInterface.addColumn('TestResponses', 'isUnsatisfactory', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('TestAssignments', 'reviewedBy');
    await queryInterface.removeColumn('TestAssignments', 'reviewedAt');
    await queryInterface.removeColumn('TestResponses', 'adminNote');
    await queryInterface.removeColumn('TestResponses', 'isUnsatisfactory');
  },
};
