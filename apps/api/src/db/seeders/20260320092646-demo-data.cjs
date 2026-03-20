'use strict';

const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const passwordHash = await bcrypt.hash('changeme', 10);

    // ─── Users ────────────────────────────────────────────────────
    const adminId = uuidv4();
    const superAdminId = uuidv4();
    const manager1Id = uuidv4();
    const manager2Id = uuidv4();

    await queryInterface.bulkInsert('Users', [
      { id: adminId, email: 'admin@picoty.fr', name: 'Admin ICPE', role: 'icpe_admin', authType: 'local', passwordHash, isActive: true, createdAt: new Date(), updatedAt: new Date() },
      { id: superAdminId, email: 'superadmin@picoty.fr', name: 'Super Admin', role: 'super_admin', authType: 'local', passwordHash, isActive: true, createdAt: new Date(), updatedAt: new Date() },
      { id: manager1Id, email: 'station1@picoty.fr', name: 'Jean Dupont', role: 'station_manager', authType: 'local', passwordHash, isActive: true, createdAt: new Date(), updatedAt: new Date() },
      { id: manager2Id, email: 'station2@picoty.fr', name: 'Marie Martin', role: 'station_manager', authType: 'local', passwordHash, isActive: true, createdAt: new Date(), updatedAt: new Date() },
    ]);

    // ─── Sites ────────────────────────────────────────────────────
    const site1Id = uuidv4();
    const site2Id = uuidv4();
    const site3Id = uuidv4();

    await queryInterface.bulkInsert('Sites', [
      { id: site1Id, dhycaId: 'DHYCA-001', name: 'Station Limoges Centre', address: '15 Avenue de la Libération, 87000 Limoges', region: 'Nouvelle-Aquitaine', operatingMode: 'standard', energyTypes: JSON.stringify(['carburant', 'GPL']), applicableRubriques: JSON.stringify(['1432', '1434']), createdAt: new Date(), updatedAt: new Date() },
      { id: site2Id, dhycaId: 'DHYCA-002', name: 'Station Brive Autoroute', address: 'Aire de Brive, A20, 19100 Brive-la-Gaillarde', region: 'Nouvelle-Aquitaine', operatingMode: '24h', energyTypes: JSON.stringify(['carburant', 'GPL', 'GNL']), applicableRubriques: JSON.stringify(['1432', '1434', '1416']), createdAt: new Date(), updatedAt: new Date() },
      { id: site3Id, dhycaId: 'DHYCA-003', name: 'Station Poitiers Sud', address: '42 Route de Bordeaux, 86000 Poitiers', region: 'Nouvelle-Aquitaine', operatingMode: 'standard', energyTypes: JSON.stringify(['carburant']), applicableRubriques: JSON.stringify(['1432']), createdAt: new Date(), updatedAt: new Date() },
    ]);

    // ─── UserSites ────────────────────────────────────────────────
    await queryInterface.bulkInsert('UserSites', [
      { userId: manager1Id, siteId: site1Id, role: 'manager', createdAt: new Date(), updatedAt: new Date() },
      { userId: manager1Id, siteId: site2Id, role: 'manager', createdAt: new Date(), updatedAt: new Date() },
      { userId: manager2Id, siteId: site3Id, role: 'manager', createdAt: new Date(), updatedAt: new Date() },
    ]);

    // ─── Equipments ───────────────────────────────────────────────
    await queryInterface.bulkInsert('Equipments', [
      { id: uuidv4(), dhycaId: 'EQ-001', siteId: site1Id, type: 'cuve_enterree_double_paroi', label: 'Cuve SP95 - 30 000L', characteristics: JSON.stringify({ volume: 30000, fuel: 'SP95', enveloppe: 'double' }), createdAt: new Date(), updatedAt: new Date() },
      { id: uuidv4(), dhycaId: 'EQ-002', siteId: site1Id, type: 'cuve_enterree_double_paroi', label: 'Cuve Gazole - 40 000L', characteristics: JSON.stringify({ volume: 40000, fuel: 'Gazole', enveloppe: 'double' }), createdAt: new Date(), updatedAt: new Date() },
      { id: uuidv4(), dhycaId: 'EQ-003', siteId: site2Id, type: 'cuve_enterree_double_paroi', label: 'Cuve SP98 - 25 000L', characteristics: JSON.stringify({ volume: 25000, fuel: 'SP98', enveloppe: 'double' }), createdAt: new Date(), updatedAt: new Date() },
      { id: uuidv4(), dhycaId: 'EQ-004', siteId: site2Id, type: 'tuyauterie_double_enveloppe', label: 'Tuyauterie DE carburant', characteristics: JSON.stringify({ enveloppe: 'double' }), installDate: new Date('2010-06-15'), createdAt: new Date(), updatedAt: new Date() },
      { id: uuidv4(), dhycaId: 'EQ-005', siteId: site2Id, type: 'flexible_gpl', label: 'Flexible GPL distributeur', characteristics: JSON.stringify({ energy: 'GPL' }), createdAt: new Date(), updatedAt: new Date() },
      { id: uuidv4(), dhycaId: 'EQ-006', siteId: site3Id, type: 'cuve_enterree_simple_fosse', label: 'Cuve Gazole fosse maçonnée - 20 000L', characteristics: JSON.stringify({ volume: 20000, fuel: 'Gazole', enveloppe: 'simple', fosse: 'maconnee' }), createdAt: new Date(), updatedAt: new Date() },
    ]);

    // ─── TestDefinitions ──────────────────────────────────────────
    const tdIds = {
      arretUrgence: uuidv4(),
      detecteurFuite: uuidv4(),
      alarmes: uuidv4(),
      reportsAlarmes: uuidv4(),
      interphones: uuidv4(),
      corrosion: uuidv4(),
      pointBasFosse: uuidv4(),
      pointBasTuyauterie: uuidv4(),
      flexibles: uuidv4(),
    };

    await queryInterface.bulkInsert('TestDefinitions', [
      { id: tdIds.arretUrgence, name: "Arrêt d'urgence", description: "Vérification du fonctionnement des dispositifs d'arrêt d'urgence", frequency: 'annual', procedure: "1. Localiser le bouton d'arrêt d'urgence\n2. Actionner le dispositif\n3. Vérifier l'arrêt effectif des pompes\n4. Réarmer le dispositif", rules: JSON.stringify({ type: 'per_rubrique', condition: 'always' }), isActive: true, createdAt: new Date(), updatedAt: new Date() },
      { id: tdIds.detecteurFuite, name: 'Détecteur de fuite', description: 'Vérification du fonctionnement des détecteurs de fuite sur cuves enterrées double paroi', frequency: 'annual', procedure: '1. Accéder au détecteur\n2. Actionner le test\n3. Vérifier le déclenchement alarme', rules: JSON.stringify({ type: 'equipment', condition: { equipmentType: 'cuve_enterree_double_paroi' } }), isActive: true, createdAt: new Date(), updatedAt: new Date() },
      { id: tdIds.alarmes, name: 'Alarmes visuelles et sonores', description: 'Vérification du bon fonctionnement des alarmes visuelles et sonores', frequency: 'annual', procedure: '1. Déclencher alarme test\n2. Vérifier signal visuel\n3. Vérifier signal sonore', rules: JSON.stringify({ type: 'always', condition: 'always' }), isActive: true, createdAt: new Date(), updatedAt: new Date() },
      { id: tdIds.reportsAlarmes, name: "Reports d'alarmes", description: "Vérification du fonctionnement des reports d'alarmes", frequency: 'annual', procedure: "1. Déclencher alarme test\n2. Vérifier report sur le système de surveillance\n3. Confirmer la réception de l'alerte", rules: JSON.stringify({ type: 'operating_mode', condition: { operatingMode: '24h' } }), isActive: true, createdAt: new Date(), updatedAt: new Date() },
      { id: tdIds.interphones, name: 'Interphones', description: 'Vérification du fonctionnement des interphones', frequency: 'annual', procedure: '1. Tester chaque interphone\n2. Vérifier qualité audio\n3. Vérifier connexion bidirectionnelle', rules: JSON.stringify({ type: 'operating_mode', condition: { operatingMode: '24h' } }), isActive: true, createdAt: new Date(), updatedAt: new Date() },
      { id: tdIds.corrosion, name: 'Absence de corrosion', description: 'Contrôle visuel de corrosion sur équipements GPL/GNL', frequency: 'monthly', procedure: '1. Inspection visuelle des cuves et canalisations\n2. Vérifier absence de traces de rouille/corrosion\n3. Photographier tout point suspect', rules: JSON.stringify({ type: 'energy', condition: { energyTypes: ['GPL', 'GNL'] } }), isActive: true, createdAt: new Date(), updatedAt: new Date() },
      { id: tdIds.pointBasFosse, name: 'Point bas fosse maçonnée', description: 'Contrôle du point bas de fosse maçonnée pour cuves enterrées simple enveloppe', frequency: 'weekly', procedure: '1. Accéder au point bas\n2. Vérifier absence de liquide\n3. Mesurer le niveau si présence', rules: JSON.stringify({ type: 'equipment', condition: { equipmentType: 'cuve_enterree_simple_fosse' } }), isActive: true, createdAt: new Date(), updatedAt: new Date() },
      { id: tdIds.pointBasTuyauterie, name: 'Point bas tuyauterie double enveloppe', description: 'Contrôle du point bas des tuyauteries double enveloppe posées après le 21/11/2008', frequency: 'weekly', procedure: '1. Accéder au point bas\n2. Vérifier absence de liquide\n3. Mesurer le niveau si présence', rules: JSON.stringify({ type: 'equipment', condition: { equipmentType: 'tuyauterie_double_enveloppe', installDateAfter: '2008-11-21' } }), isActive: true, createdAt: new Date(), updatedAt: new Date() },
      { id: tdIds.flexibles, name: 'Flexibles', description: 'Contrôle visuel des flexibles GPL/GNL/GNC', frequency: 'weekly', procedure: '1. Inspection visuelle des flexibles\n2. Vérifier absence de fissures/usure\n3. Vérifier les raccords', rules: JSON.stringify({ type: 'energy', condition: { energyTypes: ['GPL', 'GNL', 'GNC'] } }), isActive: true, createdAt: new Date(), updatedAt: new Date() },
    ]);

    // ─── Sample TestAssignments for site1 ─────────────────────────
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay() + 1);
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    const yearStart = new Date(now.getFullYear(), 0, 1);
    const yearEnd = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);

    // Site 1 applicable tests: arretUrgence, detecteurFuite, alarmes, corrosion (has GPL)
    await queryInterface.bulkInsert('TestAssignments', [
      { id: uuidv4(), siteId: site1Id, testDefinitionId: tdIds.arretUrgence, periodStart: yearStart, periodEnd: yearEnd, dueDate: yearEnd, status: 'pending', createdAt: new Date(), updatedAt: new Date() },
      { id: uuidv4(), siteId: site1Id, testDefinitionId: tdIds.detecteurFuite, periodStart: yearStart, periodEnd: yearEnd, dueDate: yearEnd, status: 'pending', createdAt: new Date(), updatedAt: new Date() },
      { id: uuidv4(), siteId: site1Id, testDefinitionId: tdIds.alarmes, periodStart: yearStart, periodEnd: yearEnd, dueDate: yearEnd, status: 'pending', createdAt: new Date(), updatedAt: new Date() },
      { id: uuidv4(), siteId: site1Id, testDefinitionId: tdIds.corrosion, periodStart: monthStart, periodEnd: monthEnd, dueDate: monthEnd, status: 'pending', createdAt: new Date(), updatedAt: new Date() },
    ]);

    // Site 2 applicable tests: arretUrgence, detecteurFuite, alarmes, reportsAlarmes, interphones, corrosion, pointBasTuyauterie, flexibles
    await queryInterface.bulkInsert('TestAssignments', [
      { id: uuidv4(), siteId: site2Id, testDefinitionId: tdIds.arretUrgence, periodStart: yearStart, periodEnd: yearEnd, dueDate: yearEnd, status: 'pending', createdAt: new Date(), updatedAt: new Date() },
      { id: uuidv4(), siteId: site2Id, testDefinitionId: tdIds.alarmes, periodStart: yearStart, periodEnd: yearEnd, dueDate: yearEnd, status: 'pending', createdAt: new Date(), updatedAt: new Date() },
      { id: uuidv4(), siteId: site2Id, testDefinitionId: tdIds.reportsAlarmes, periodStart: yearStart, periodEnd: yearEnd, dueDate: yearEnd, status: 'pending', createdAt: new Date(), updatedAt: new Date() },
      { id: uuidv4(), siteId: site2Id, testDefinitionId: tdIds.interphones, periodStart: yearStart, periodEnd: yearEnd, dueDate: yearEnd, status: 'pending', createdAt: new Date(), updatedAt: new Date() },
      { id: uuidv4(), siteId: site2Id, testDefinitionId: tdIds.corrosion, periodStart: monthStart, periodEnd: monthEnd, dueDate: monthEnd, status: 'pending', createdAt: new Date(), updatedAt: new Date() },
      { id: uuidv4(), siteId: site2Id, testDefinitionId: tdIds.pointBasTuyauterie, periodStart: weekStart, periodEnd: weekEnd, dueDate: weekEnd, status: 'pending', createdAt: new Date(), updatedAt: new Date() },
      { id: uuidv4(), siteId: site2Id, testDefinitionId: tdIds.flexibles, periodStart: weekStart, periodEnd: weekEnd, dueDate: weekEnd, status: 'pending', createdAt: new Date(), updatedAt: new Date() },
    ]);

    // Site 3 applicable tests: arretUrgence, alarmes, pointBasFosse
    await queryInterface.bulkInsert('TestAssignments', [
      { id: uuidv4(), siteId: site3Id, testDefinitionId: tdIds.arretUrgence, periodStart: yearStart, periodEnd: yearEnd, dueDate: yearEnd, status: 'pending', createdAt: new Date(), updatedAt: new Date() },
      { id: uuidv4(), siteId: site3Id, testDefinitionId: tdIds.alarmes, periodStart: yearStart, periodEnd: yearEnd, dueDate: yearEnd, status: 'pending', createdAt: new Date(), updatedAt: new Date() },
      { id: uuidv4(), siteId: site3Id, testDefinitionId: tdIds.pointBasFosse, periodStart: weekStart, periodEnd: weekEnd, dueDate: weekEnd, status: 'pending', createdAt: new Date(), updatedAt: new Date() },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('TestAssignments', null, {});
    await queryInterface.bulkDelete('Equipments', null, {});
    await queryInterface.bulkDelete('TestDefinitions', null, {});
    await queryInterface.bulkDelete('UserSites', null, {});
    await queryInterface.bulkDelete('Sites', null, {});
    await queryInterface.bulkDelete('Users', null, {});
  },
};
