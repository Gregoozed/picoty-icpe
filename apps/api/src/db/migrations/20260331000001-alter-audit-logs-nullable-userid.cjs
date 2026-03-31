'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.changeColumn('AuditLogs', 'userId', {
      type: queryInterface.sequelize.constructor.DataTypes.UUID,
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.changeColumn('AuditLogs', 'userId', {
      type: queryInterface.sequelize.constructor.DataTypes.UUID,
      allowNull: false,
    });
  },
};
