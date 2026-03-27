'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.dropTable('UserUserGroups');
    await queryInterface.dropTable('UserGroups');
  },

  async down(queryInterface, Sequelize) {
    // Recreate tables if needed (rollback)
    const { randomUUID } = require('crypto');

    await queryInterface.createTable('UserGroups', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      slug: { type: Sequelize.STRING(80), allowNull: false, unique: true },
      label: { type: Sequelize.STRING(150), allowNull: false },
      source: { type: Sequelize.STRING(20), allowNull: false, defaultValue: 'local' },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    });

    await queryInterface.createTable('UserUserGroups', {
      userId: { type: Sequelize.UUID, allowNull: false, primaryKey: true, references: { model: 'Users', key: 'id' }, onDelete: 'CASCADE' },
      groupId: { type: Sequelize.UUID, allowNull: false, primaryKey: true, references: { model: 'UserGroups', key: 'id' }, onDelete: 'CASCADE' },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    });
  },
};
