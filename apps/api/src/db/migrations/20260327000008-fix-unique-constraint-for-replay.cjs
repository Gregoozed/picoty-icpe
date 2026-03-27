'use strict';

/**
 * Replace the unique constraint on (siteId, testDefinitionId, periodStart)
 * with one that also includes replayOfId, so archived tests don't block replays.
 */
module.exports = {
  async up(queryInterface) {
    await queryInterface.removeIndex('TestAssignments', 'unique_site_test_period');
    await queryInterface.addIndex('TestAssignments', ['siteId', 'testDefinitionId', 'periodStart', 'replayOfId'], {
      unique: true,
      name: 'unique_site_test_period',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('TestAssignments', 'unique_site_test_period');
    await queryInterface.addIndex('TestAssignments', ['siteId', 'testDefinitionId', 'periodStart'], {
      unique: true,
      name: 'unique_site_test_period',
    });
  },
};
