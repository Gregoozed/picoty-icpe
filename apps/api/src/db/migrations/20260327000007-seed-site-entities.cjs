'use strict';

/**
 * Distributes existing sites across the 4 entities for demo purposes.
 * Sites with "Autoroute" in the name → Picoty Autoroute
 * First 30% of remaining → Picoty SAS
 * Next 30% → Picoty Réseau
 * Rest → Acheteurs fermes
 */
module.exports = {
  async up(queryInterface) {
    // Get entity IDs
    const [entities] = await queryInterface.sequelize.query(
      `SELECT id, slug FROM Entities`
    );
    const entityMap = {};
    for (const e of entities) {
      entityMap[e.slug] = e.id;
    }

    // Get all sites without an entity
    const [sites] = await queryInterface.sequelize.query(
      `SELECT id, name FROM Sites WHERE entityId IS NULL ORDER BY name`
    );

    if (sites.length === 0) return;

    for (const site of sites) {
      let entityId;
      if (/autoroute/i.test(site.name)) {
        entityId = entityMap['picoty-autoroute'];
      } else if (/GPL|GNL|GNC/i.test(site.name)) {
        entityId = entityMap['picoty-reseau'];
      } else {
        // Distribute remaining by hash of name
        const hash = site.name.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
        const bucket = hash % 3;
        if (bucket === 0) entityId = entityMap['picoty-sas'];
        else if (bucket === 1) entityId = entityMap['picoty-reseau'];
        else entityId = entityMap['acheteurs-fermes'];
      }

      if (entityId) {
        await queryInterface.sequelize.query(
          `UPDATE Sites SET entityId = ? WHERE id = ?`,
          { replacements: [entityId, site.id] }
        );
      }
    }
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(
      `UPDATE Sites SET entityId = NULL`
    );
  },
};
