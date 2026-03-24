'use strict';

const { randomUUID } = require('crypto');

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('UserGroups', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      slug: {
        type: Sequelize.STRING(80),
        allowNull: false,
        unique: true,
      },
      label: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      source: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'local',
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

    await queryInterface.createTable('UserUserGroups', {
      userId: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        references: { model: 'Users', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      groupId: {
        type: Sequelize.UUID,
        allowNull: false,
        primaryKey: true,
        references: { model: 'UserGroups', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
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

    // Seed the 10 predefined groups
    await queryInterface.bulkInsert('UserGroups', [
      { id: randomUUID(), slug: 'picoty_reseau_tous', label: 'PICOTY RÉSEAU - TOUS', source: 'local', createdAt: new Date(), updatedAt: new Date() },
      { id: randomUUID(), slug: 'picoty_autoroutes_tous', label: 'PICOTY AUTOROUTES - TOUS', source: 'local', createdAt: new Date(), updatedAt: new Date() },
      { id: randomUUID(), slug: 'picoty_reseau_admin', label: 'PICOTY RÉSEAU - ADMIN', source: 'local', createdAt: new Date(), updatedAt: new Date() },
      { id: randomUUID(), slug: 'picoty_sas_depot_ls', label: 'PICOTY SAS DEPOT LS', source: 'local', createdAt: new Date(), updatedAt: new Date() },
      { id: randomUUID(), slug: 'picoty_st_batiment', label: 'PICOTY SERVICE TECHNIQUE - BÂTIMENT', source: 'local', createdAt: new Date(), updatedAt: new Date() },
      { id: randomUUID(), slug: 'picoty_st_distrib_petroliere', label: 'PICOTY SERVICE TECHNIQUE - DISTRIBUTION PETROLIERE', source: 'local', createdAt: new Date(), updatedAt: new Date() },
      { id: randomUUID(), slug: 'picoty_st_projet', label: 'PICOTY SERVICE TECHNIQUE - PROJET', source: 'local', createdAt: new Date(), updatedAt: new Date() },
      { id: randomUUID(), slug: 'picoty_st_admin', label: 'PICOTY SERVICE TECHNIQUE - ADMIN', source: 'local', createdAt: new Date(), updatedAt: new Date() },
      { id: randomUUID(), slug: 'picoty_st_conformite', label: 'PICOTY SERVICE TECHNIQUE CONFORMITE', source: 'local', createdAt: new Date(), updatedAt: new Date() },
      { id: randomUUID(), slug: 'picoty_autoroutes_chef_secteur', label: 'PICOTY AUTOROUTES - CHEF DE SECTEUR', source: 'local', createdAt: new Date(), updatedAt: new Date() },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('UserUserGroups');
    await queryInterface.dropTable('UserGroups');
  },
};
