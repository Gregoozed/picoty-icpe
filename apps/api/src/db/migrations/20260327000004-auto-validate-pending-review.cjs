'use strict';

module.exports = {
  async up(queryInterface) {
    // Auto-validate all pending_review tests based on their isConform flag
    await queryInterface.sequelize.query(
      `UPDATE TestAssignments SET status = 'completed_ok', reviewedAt = NOW() WHERE status = 'pending_review' AND isConform = true`
    );
    await queryInterface.sequelize.query(
      `UPDATE TestAssignments SET status = 'completed_nok', reviewedAt = NOW() WHERE status = 'pending_review' AND isConform = false`
    );
    // Handle any remaining (isConform IS NULL) — default to completed_nok
    await queryInterface.sequelize.query(
      `UPDATE TestAssignments SET status = 'completed_nok', reviewedAt = NOW() WHERE status = 'pending_review'`
    );
  },

  async down(queryInterface) {
    // Cannot reliably reverse — would need to know which tests were auto-validated
  },
};
