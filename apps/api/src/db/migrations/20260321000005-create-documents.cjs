'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Documents', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      folderId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'DocumentFolders', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      siteId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'Sites', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      filename: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      mimeType: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      fileSize: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      storagePath: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      uploadedBy: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'Users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      testAssignmentId: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'TestAssignments', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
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

    await queryInterface.addIndex('Documents', ['folderId']);
    await queryInterface.addIndex('Documents', ['siteId']);
    await queryInterface.addIndex('Documents', ['testAssignmentId']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('Documents');
  },
};
