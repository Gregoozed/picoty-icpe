'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Users', 'entityId', {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: 'Entities', key: 'id' },
      onDelete: 'SET NULL',
      onUpdate: 'CASCADE',
    });
    await queryInterface.addIndex('Users', ['entityId']);

    await queryInterface.addColumn('Sites', 'entityId', {
      type: Sequelize.UUID,
      allowNull: true,
      references: { model: 'Entities', key: 'id' },
      onDelete: 'SET NULL',
      onUpdate: 'CASCADE',
    });
    await queryInterface.addIndex('Sites', ['entityId']);
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('Sites', 'entityId');
    await queryInterface.removeColumn('Users', 'entityId');
  },
};
