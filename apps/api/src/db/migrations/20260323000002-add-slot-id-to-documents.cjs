'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Documents', 'slotId', {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: 'DocumentSlots', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    });

    await queryInterface.addIndex('Documents', ['slotId']);
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('Documents', 'slotId');
  },
};
