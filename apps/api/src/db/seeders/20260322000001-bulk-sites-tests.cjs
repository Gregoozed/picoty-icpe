'use strict';

const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

// ─── Realistic French fuel station data ─────────────────────────────

const REGIONS = [
  'Nouvelle-Aquitaine', 'Ile-de-France', 'Auvergne-Rhône-Alpes', 'Occitanie',
  'Hauts-de-France', 'Grand Est', 'Provence-Alpes-Côte d\'Azur', 'Bretagne',
  'Pays de la Loire', 'Normandie', 'Centre-Val de Loire', 'Bourgogne-Franche-Comté',
];

const CITIES = [
  { name: 'Angoulême', region: 'Nouvelle-Aquitaine', cp: '16000', lat: 45.6486, lng: 0.1562 },
  { name: 'Périgueux', region: 'Nouvelle-Aquitaine', cp: '24000', lat: 45.1847, lng: 0.7208 },
  { name: 'Bordeaux Nord', region: 'Nouvelle-Aquitaine', cp: '33000', lat: 44.8637, lng: -0.5676 },
  { name: 'Bordeaux Sud', region: 'Nouvelle-Aquitaine', cp: '33000', lat: 44.8206, lng: -0.5790 },
  { name: 'Agen', region: 'Nouvelle-Aquitaine', cp: '47000', lat: 44.2033, lng: 0.6166 },
  { name: 'Mont-de-Marsan', region: 'Nouvelle-Aquitaine', cp: '40000', lat: 43.8893, lng: -0.4990 },
  { name: 'Pau', region: 'Nouvelle-Aquitaine', cp: '64000', lat: 43.2951, lng: -0.3708 },
  { name: 'Bayonne', region: 'Nouvelle-Aquitaine', cp: '64100', lat: 43.4929, lng: -1.4748 },
  { name: 'Niort', region: 'Nouvelle-Aquitaine', cp: '79000', lat: 46.3259, lng: -0.4573 },
  { name: 'La Rochelle', region: 'Nouvelle-Aquitaine', cp: '17000', lat: 46.1603, lng: -1.1511 },
  { name: 'Saintes', region: 'Nouvelle-Aquitaine', cp: '17100', lat: 45.7466, lng: -0.6310 },
  { name: 'Cognac', region: 'Nouvelle-Aquitaine', cp: '16100', lat: 45.6958, lng: -0.3297 },
  { name: 'Guéret', region: 'Nouvelle-Aquitaine', cp: '23000', lat: 46.1714, lng: 1.8710 },
  { name: 'Tulle', region: 'Nouvelle-Aquitaine', cp: '19000', lat: 45.2672, lng: 1.7697 },
  { name: 'Châtellerault', region: 'Nouvelle-Aquitaine', cp: '86100', lat: 46.8170, lng: 0.5465 },
  { name: 'Bressuire', region: 'Nouvelle-Aquitaine', cp: '79300', lat: 46.8425, lng: -0.4883 },
  { name: 'Rochefort', region: 'Nouvelle-Aquitaine', cp: '17300', lat: 45.9424, lng: -0.9577 },
  { name: 'Bergerac', region: 'Nouvelle-Aquitaine', cp: '24100', lat: 44.8531, lng: 0.4848 },
  { name: 'Villeneuve-sur-Lot', region: 'Nouvelle-Aquitaine', cp: '47300', lat: 44.4091, lng: 0.7038 },
  { name: 'Dax', region: 'Nouvelle-Aquitaine', cp: '40100', lat: 43.7102, lng: -1.0535 },
  { name: 'Libourne', region: 'Nouvelle-Aquitaine', cp: '33500', lat: 44.9163, lng: -0.2382 },
  { name: 'Mérignac', region: 'Nouvelle-Aquitaine', cp: '33700', lat: 44.8386, lng: -0.6391 },
  { name: 'Pessac', region: 'Nouvelle-Aquitaine', cp: '33600', lat: 44.8066, lng: -0.6311 },
  { name: 'Talence', region: 'Nouvelle-Aquitaine', cp: '33400', lat: 44.8004, lng: -0.5879 },
  { name: 'Royan', region: 'Nouvelle-Aquitaine', cp: '17200', lat: 45.6281, lng: -1.0287 },
  { name: 'Paris 12e', region: 'Ile-de-France', cp: '75012', lat: 48.8396, lng: 2.3876 },
  { name: 'Paris 15e', region: 'Ile-de-France', cp: '75015', lat: 48.8421, lng: 2.2946 },
  { name: 'Créteil', region: 'Ile-de-France', cp: '94000', lat: 48.7905, lng: 2.4559 },
  { name: 'Versailles', region: 'Ile-de-France', cp: '78000', lat: 48.8014, lng: 2.1301 },
  { name: 'Évry', region: 'Ile-de-France', cp: '91000', lat: 48.6246, lng: 2.4295 },
  { name: 'Lyon Est', region: 'Auvergne-Rhône-Alpes', cp: '69003', lat: 45.7602, lng: 4.8592 },
  { name: 'Lyon Ouest', region: 'Auvergne-Rhône-Alpes', cp: '69005', lat: 45.7580, lng: 4.8023 },
  { name: 'Grenoble', region: 'Auvergne-Rhône-Alpes', cp: '38000', lat: 45.1885, lng: 5.7245 },
  { name: 'Saint-Étienne', region: 'Auvergne-Rhône-Alpes', cp: '42000', lat: 45.4397, lng: 4.3872 },
  { name: 'Clermont-Ferrand', region: 'Auvergne-Rhône-Alpes', cp: '63000', lat: 45.7772, lng: 3.0870 },
  { name: 'Toulouse Nord', region: 'Occitanie', cp: '31000', lat: 43.6245, lng: 1.4442 },
  { name: 'Toulouse Sud', region: 'Occitanie', cp: '31400', lat: 43.5800, lng: 1.4409 },
  { name: 'Montpellier', region: 'Occitanie', cp: '34000', lat: 43.6108, lng: 3.8767 },
  { name: 'Nîmes', region: 'Occitanie', cp: '30000', lat: 43.8367, lng: 4.3601 },
  { name: 'Perpignan', region: 'Occitanie', cp: '66000', lat: 42.6887, lng: 2.8948 },
  { name: 'Lille', region: 'Hauts-de-France', cp: '59000', lat: 50.6292, lng: 3.0573 },
  { name: 'Amiens', region: 'Hauts-de-France', cp: '80000', lat: 49.8941, lng: 2.2957 },
  { name: 'Strasbourg', region: 'Grand Est', cp: '67000', lat: 48.5734, lng: 7.7521 },
  { name: 'Metz', region: 'Grand Est', cp: '57000', lat: 49.1193, lng: 6.1757 },
  { name: 'Marseille Nord', region: 'Provence-Alpes-Côte d\'Azur', cp: '13003', lat: 43.3108, lng: 5.3765 },
  { name: 'Marseille Sud', region: 'Provence-Alpes-Côte d\'Azur', cp: '13008', lat: 43.2740, lng: 5.3928 },
  { name: 'Nice', region: 'Provence-Alpes-Côte d\'Azur', cp: '06000', lat: 43.7102, lng: 7.2620 },
  { name: 'Rennes', region: 'Bretagne', cp: '35000', lat: 48.1173, lng: -1.6778 },
  { name: 'Nantes', region: 'Pays de la Loire', cp: '44000', lat: 47.2184, lng: -1.5536 },
  { name: 'Tours', region: 'Centre-Val de Loire', cp: '37000', lat: 47.3941, lng: 0.6848 },
];

const ENERGY_COMBOS = [
  ['carburant'],
  ['carburant'],
  ['carburant', 'GPL'],
  ['carburant', 'GPL'],
  ['carburant', 'GPL', 'GNL'],
  ['carburant', 'E85'],
  ['carburant', 'AdBlue'],
  ['carburant', 'GPL', 'E85'],
];

const RUBRIQUES_MAP = {
  carburant: ['1432'],
  GPL: ['1432', '1434'],
  GNL: ['1432', '1434', '1416'],
  E85: ['1432'],
  AdBlue: ['1432'],
};

const STATUSES = ['pending', 'completed_ok', 'completed_nok', 'overdue', 'pending_review'];
const STATUS_WEIGHTS = [30, 35, 10, 15, 10]; // probability weights

const NOK_NOTES = [
  'Fuite détectée au niveau du raccord',
  'Pression hors tolérance',
  'Corrosion visible sur la cuve',
  'Joint d\'étanchéité à remplacer',
  'Niveau de liquide insuffisant',
  'Capteur défaillant, recalibrage nécessaire',
  'Traces d\'usure anormale',
  'Vanne bloquée en position ouverte',
];

function weightedRandom(weights) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r <= 0) return i;
  }
  return weights.length - 1;
}

function randomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const passwordHash = await bcrypt.hash('changeme', 10);

    // ─── 50 Sites ───────────────────────────────────────────────────
    const siteRows = CITIES.map((city, i) => {
      const energies = ENERGY_COMBOS[i % ENERGY_COMBOS.length];
      const rubriques = [...new Set(energies.flatMap(e => RUBRIQUES_MAP[e] || ['1432']))];
      const mode = (i % 7 === 0) ? '24h' : 'standard';
      return {
        id: uuidv4(),
        dhycaId: `DHYCA-${String(100 + i).padStart(3, '0')}`,
        name: `Station ${city.name}`,
        address: `${Math.floor(Math.random() * 200) + 1} Rue du Commerce, ${city.cp} ${city.name}`,
        region: city.region,
        latitude: city.lat,
        longitude: city.lng,
        operatingMode: mode,
        energyTypes: JSON.stringify(energies),
        applicableRubriques: JSON.stringify(rubriques),
        createdAt: now,
        updatedAt: now,
      };
    });

    await queryInterface.bulkInsert('Sites', siteRows);

    // ─── Additional station managers (1 per ~5 sites) ───────────────
    const MANAGER_NAMES = [
      'Pierre Duval', 'Sophie Bernard', 'Marc Lefèvre', 'Claire Moreau',
      'Thomas Petit', 'Isabelle Roux', 'Nicolas Simon', 'Émilie Laurent',
      'François Michel', 'Julie Garnier',
    ];

    const managerRows = MANAGER_NAMES.map((name, i) => ({
      id: uuidv4(),
      email: `manager${i + 10}@picoty.fr`,
      name,
      role: 'station_manager',
      authType: 'local',
      passwordHash,
      isActive: i < 9, // one inactive
      createdAt: now,
      updatedAt: now,
    }));

    await queryInterface.bulkInsert('Users', managerRows);

    // ─── UserSites — assign managers to sites ───────────────────────
    const userSiteRows = [];
    for (let i = 0; i < siteRows.length; i++) {
      const manager = managerRows[i % managerRows.length];
      userSiteRows.push({
        userId: manager.id,
        siteId: siteRows[i].id,
        role: 'manager',
        createdAt: now,
        updatedAt: now,
      });
    }
    await queryInterface.bulkInsert('UserSites', userSiteRows);

    // ─── Fetch existing TestDefinitions + Questions ──────────────────
    const [defs] = await queryInterface.sequelize.query(
      'SELECT id, name, frequency FROM TestDefinitions WHERE isActive = true'
    );

    if (defs.length === 0) return;

    // Fetch questions for each definition
    const defIds = defs.map(d => `'${d.id}'`).join(',');
    const [questions] = await queryInterface.sequelize.query(
      `SELECT id, testDefinitionId, label, expectedAnswer, orderIndex FROM TestQuestions WHERE testDefinitionId IN (${defIds}) ORDER BY orderIndex ASC`
    );

    // Group questions by definition
    const questionsByDef = {};
    for (const q of questions) {
      if (!questionsByDef[q.testDefinitionId]) questionsByDef[q.testDefinitionId] = [];
      questionsByDef[q.testDefinitionId].push(q);
    }

    // ─── 80 TestAssignments spread across new sites ─────────────────
    const yearStart = new Date(now.getFullYear(), 0, 1);
    const yearEnd = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay() + 1);
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    const assignmentRows = [];
    const responseRows = [];
    let count = 0;

    for (let i = 0; i < siteRows.length && count < 80; i++) {
      // Pick 1-3 random test definitions per site
      const shuffled = [...defs].sort(() => Math.random() - 0.5);
      const pick = shuffled.slice(0, Math.min(1 + Math.floor(Math.random() * 3), shuffled.length));

      for (const def of pick) {
        if (count >= 80) break;

        let periodStart, periodEnd, dueDate;
        if (def.frequency === 'weekly') {
          periodStart = weekStart;
          periodEnd = weekEnd;
          dueDate = weekEnd;
        } else if (def.frequency === 'monthly') {
          periodStart = monthStart;
          periodEnd = monthEnd;
          dueDate = monthEnd;
        } else {
          periodStart = yearStart;
          periodEnd = yearEnd;
          dueDate = yearEnd;
        }

        const statusIdx = weightedRandom(STATUS_WEIGHTS);
        const status = STATUSES[statusIdx];

        const assignmentId = uuidv4();
        const row = {
          id: assignmentId,
          siteId: siteRows[i].id,
          testDefinitionId: def.id,
          periodStart,
          periodEnd,
          dueDate,
          status,
          createdAt: now,
          updatedAt: now,
        };

        const isCompleted = status === 'completed_ok' || status === 'completed_nok' || status === 'pending_review';

        // Add completion data for completed/reviewed tests
        if (isCompleted) {
          row.completedAt = randomDate(periodStart, now);
          row.completedBy = managerRows[i % managerRows.length].id;
          row.controlDate = row.completedAt;
          row.isConform = status === 'completed_ok';
        }

        // Generate TestResponse records for completed tests
        if (isCompleted) {
          const defQuestions = questionsByDef[def.id] || [];
          for (const q of defQuestions) {
            // For completed_ok: all conform. For completed_nok/pending_review: at least one non-conform
            let isConform;
            if (status === 'completed_ok') {
              isConform = true;
            } else {
              // ~40% chance each question is non-conform for NOK tests
              isConform = Math.random() > 0.4;
            }
            // Ensure at least one NOK for non-conform tests
            if (!isConform || (status !== 'completed_ok' && defQuestions.indexOf(q) === defQuestions.length - 1)) {
              // Check if any previous response was already NOK
              const prevResponses = responseRows.filter(r => r.testAssignmentId === assignmentId);
              const hasNok = prevResponses.some(r => !r.isConform);
              if (status !== 'completed_ok' && !hasNok) {
                isConform = false;
              }
            }

            const answer = isConform ? 'Conforme' : 'Non conforme';
            responseRows.push({
              id: uuidv4(),
              testAssignmentId: assignmentId,
              testQuestionId: q.id,
              answer,
              isConform,
              note: !isConform ? NOK_NOTES[Math.floor(Math.random() * NOK_NOTES.length)] : null,
              attachmentUrl: null,
              adminNote: (status !== 'pending_review' && !isConform && Math.random() > 0.5) ? 'Action corrective demandée' : null,
              isUnsatisfactory: !isConform && Math.random() > 0.7,
              createdAt: row.completedAt || now,
            });
          }
        }

        assignmentRows.push(row);
        count++;
      }
    }

    await queryInterface.bulkInsert('TestAssignments', assignmentRows);
    if (responseRows.length > 0) {
      await queryInterface.bulkInsert('TestResponses', responseRows);
    }
  },

  async down(queryInterface) {
    // Remove only the bulk-seeded data by DHYCA range
    const [sites] = await queryInterface.sequelize.query(
      `SELECT id FROM Sites WHERE dhycaId LIKE 'DHYCA-1%'`
    );
    const siteIds = sites.map(s => s.id);

    if (siteIds.length > 0) {
      // Remove responses for assignments on these sites
      const siteIdList = siteIds.map(id => `'${id}'`).join(',');
      await queryInterface.sequelize.query(
        `DELETE FROM TestResponses WHERE testAssignmentId IN (SELECT id FROM TestAssignments WHERE siteId IN (${siteIdList}))`
      );
      await queryInterface.bulkDelete('TestAssignments', { siteId: siteIds });
      await queryInterface.bulkDelete('UserSites', { siteId: siteIds });
      await queryInterface.bulkDelete('Sites', { id: siteIds });
    }

    // Remove bulk managers
    await queryInterface.sequelize.query(
      `DELETE FROM Users WHERE email LIKE 'manager1%@picoty.fr'`
    );
  },
};
