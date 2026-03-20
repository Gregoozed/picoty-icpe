'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Equipments', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      dhycaId: {
        type: Sequelize.STRING(100),
        allowNull: false,
        unique: true,
      },
      siteId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'Sites', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      type: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      label: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      characteristics: {
        type: Sequelize.JSON,
        allowNull: false,
      },
      installDate: {
        type: Sequelize.DATE,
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

    await queryInterface.addIndex('Equipments', ['siteId']);
    await queryInterface.addIndex('Equipments', ['type']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('Equipments');
  },
};
