'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Notifications', 'isRead', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
    await queryInterface.addColumn('Notifications', 'readAt', {
      type: Sequelize.DATE,
      allowNull: true,
    });
    await queryInterface.addColumn('Notifications', 'relatedId', {
      type: Sequelize.UUID,
      allowNull: true,
    });
    await queryInterface.addIndex('Notifications', ['userId', 'isRead'], {
      name: 'idx_notifications_user_read',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('Notifications', 'idx_notifications_user_read');
    await queryInterface.removeColumn('Notifications', 'relatedId');
    await queryInterface.removeColumn('Notifications', 'readAt');
    await queryInterface.removeColumn('Notifications', 'isRead');
  },
};
