'use strict';

const { randomUUID } = require('crypto');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Entities', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      name: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      slug: {
        type: Sequelize.STRING(50),
        allowNull: false,
        unique: true,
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

    // Seed the 4 entities
    await queryInterface.bulkInsert('Entities', [
      { id: randomUUID(), slug: 'picoty-sas', name: 'Picoty SAS', createdAt: new Date(), updatedAt: new Date() },
      { id: randomUUID(), slug: 'picoty-autoroute', name: 'Picoty Autoroute', createdAt: new Date(), updatedAt: new Date() },
      { id: randomUUID(), slug: 'picoty-reseau', name: 'Picoty Réseau', createdAt: new Date(), updatedAt: new Date() },
      { id: randomUUID(), slug: 'acheteurs-fermes', name: 'Acheteurs fermes', createdAt: new Date(), updatedAt: new Date() },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('Entities');
  },
};
