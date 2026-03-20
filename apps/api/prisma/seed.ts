import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // ─── Users ──────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('changeme', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@picoty.fr' },
    update: {},
    create: {
      email: 'admin@picoty.fr',
      name: 'Admin ICPE',
      role: 'icpe_admin',
      authType: 'local',
      passwordHash,
    },
  });

  const superAdmin = await prisma.user.upsert({
    where: { email: 'superadmin@picoty.fr' },
    update: {},
    create: {
      email: 'superadmin@picoty.fr',
      name: 'Super Admin',
      role: 'super_admin',
      authType: 'local',
      passwordHash,
    },
  });

  const manager1 = await prisma.user.upsert({
    where: { email: 'station1@picoty.fr' },
    update: {},
    create: {
      email: 'station1@picoty.fr',
      name: 'Jean Dupont',
      role: 'station_manager',
      authType: 'local',
      passwordHash,
    },
  });

  const manager2 = await prisma.user.upsert({
    where: { email: 'station2@picoty.fr' },
    update: {},
    create: {
      email: 'station2@picoty.fr',
      name: 'Marie Martin',
      role: 'station_manager',
      authType: 'local',
      passwordHash,
    },
  });

  // ─── Sites ──────────────────────────────────────────────────────
  const site1 = await prisma.site.upsert({
    where: { dhycaId: 'DHYCA-001' },
    update: {},
    create: {
      dhycaId: 'DHYCA-001',
      name: 'Station Limoges Centre',
      address: '15 Avenue de la Libération, 87000 Limoges',
      region: 'Nouvelle-Aquitaine',
      operatingMode: 'standard',
      energyTypes: ['carburant', 'GPL'],
      applicableRubriques: ['1432', '1434'],
    },
  });

  const site2 = await prisma.site.upsert({
    where: { dhycaId: 'DHYCA-002' },
    update: {},
    create: {
      dhycaId: 'DHYCA-002',
      name: 'Station Brive Autoroute',
      address: 'Aire de Brive, A20, 19100 Brive-la-Gaillarde',
      region: 'Nouvelle-Aquitaine',
      operatingMode: '24h',
      energyTypes: ['carburant', 'GPL', 'GNL'],
      applicableRubriques: ['1432', '1434', '1416'],
    },
  });

  const site3 = await prisma.site.upsert({
    where: { dhycaId: 'DHYCA-003' },
    update: {},
    create: {
      dhycaId: 'DHYCA-003',
      name: 'Station Poitiers Sud',
      address: '42 Route de Bordeaux, 86000 Poitiers',
      region: 'Nouvelle-Aquitaine',
      operatingMode: 'standard',
      energyTypes: ['carburant'],
      applicableRubriques: ['1432'],
    },
  });

  // ─── UserSite ───────────────────────────────────────────────────
  await prisma.userSite.createMany({
    skipDuplicates: true,
    data: [
      { userId: manager1.id, siteId: site1.id, role: 'manager' },
      { userId: manager1.id, siteId: site2.id, role: 'manager' },
      { userId: manager2.id, siteId: site3.id, role: 'manager' },
    ],
  });

  // ─── Equipment ──────────────────────────────────────────────────
  await prisma.equipment.createMany({
    skipDuplicates: true,
    data: [
      {
        dhycaId: 'EQ-001',
        siteId: site1.id,
        type: 'cuve_enterree_double_paroi',
        label: 'Cuve SP95 - 30 000L',
        characteristics: { volume: 30000, fuel: 'SP95', enveloppe: 'double' },
      },
      {
        dhycaId: 'EQ-002',
        siteId: site1.id,
        type: 'cuve_enterree_double_paroi',
        label: 'Cuve Gazole - 40 000L',
        characteristics: { volume: 40000, fuel: 'Gazole', enveloppe: 'double' },
      },
      {
        dhycaId: 'EQ-003',
        siteId: site2.id,
        type: 'cuve_enterree_double_paroi',
        label: 'Cuve SP98 - 25 000L',
        characteristics: { volume: 25000, fuel: 'SP98', enveloppe: 'double' },
      },
      {
        dhycaId: 'EQ-004',
        siteId: site2.id,
        type: 'tuyauterie_double_enveloppe',
        label: 'Tuyauterie DE carburant',
        characteristics: { enveloppe: 'double' },
        installDate: new Date('2010-06-15'),
      },
      {
        dhycaId: 'EQ-005',
        siteId: site2.id,
        type: 'flexible_gpl',
        label: 'Flexible GPL distributeur',
        characteristics: { energy: 'GPL' },
      },
      {
        dhycaId: 'EQ-006',
        siteId: site3.id,
        type: 'cuve_enterree_simple_fosse',
        label: 'Cuve Gazole fosse maçonnée - 20 000L',
        characteristics: { volume: 20000, fuel: 'Gazole', enveloppe: 'simple', fosse: 'maconnee' },
      },
    ],
  });

  // ─── Test Definitions ───────────────────────────────────────────
  await prisma.testDefinition.createMany({
    skipDuplicates: true,
    data: [
      {
        name: "Arrêt d'urgence",
        description: "Vérification du fonctionnement des dispositifs d'arrêt d'urgence",
        frequency: 'annual',
        procedure: "1. Localiser le bouton d'arrêt d'urgence\n2. Actionner le dispositif\n3. Vérifier l'arrêt effectif des pompes\n4. Réarmer le dispositif",
        rules: { type: 'per_rubrique', condition: 'always' },
      },
      {
        name: 'Détecteur de fuite',
        description: 'Vérification du fonctionnement des détecteurs de fuite sur cuves enterrées double paroi',
        frequency: 'annual',
        procedure: '1. Accéder au détecteur\n2. Actionner le test\n3. Vérifier le déclenchement alarme',
        rules: { type: 'equipment', condition: { equipmentType: 'cuve_enterree_double_paroi' } },
      },
      {
        name: 'Alarmes visuelles et sonores',
        description: 'Vérification du bon fonctionnement des alarmes visuelles et sonores',
        frequency: 'annual',
        procedure: '1. Déclencher alarme test\n2. Vérifier signal visuel\n3. Vérifier signal sonore',
        rules: { type: 'always', condition: 'always' },
      },
      {
        name: "Reports d'alarmes",
        description: "Vérification du fonctionnement des reports d'alarmes",
        frequency: 'annual',
        procedure: "1. Déclencher alarme test\n2. Vérifier report sur le système de surveillance\n3. Confirmer la réception de l'alerte",
        rules: { type: 'operating_mode', condition: { operatingMode: '24h' } },
      },
      {
        name: 'Interphones',
        description: 'Vérification du fonctionnement des interphones',
        frequency: 'annual',
        procedure: '1. Tester chaque interphone\n2. Vérifier qualité audio\n3. Vérifier connexion bidirectionnelle',
        rules: { type: 'operating_mode', condition: { operatingMode: '24h' } },
      },
      {
        name: 'Absence de corrosion',
        description: 'Contrôle visuel de corrosion sur équipements GPL/GNL',
        frequency: 'monthly',
        procedure: '1. Inspection visuelle des cuves et canalisations\n2. Vérifier absence de traces de rouille/corrosion\n3. Photographier tout point suspect',
        rules: { type: 'energy', condition: { energyTypes: ['GPL', 'GNL'] } },
      },
      {
        name: 'Point bas fosse maçonnée',
        description: 'Contrôle du point bas de fosse maçonnée pour cuves enterrées simple enveloppe',
        frequency: 'weekly',
        procedure: '1. Accéder au point bas\n2. Vérifier absence de liquide\n3. Mesurer le niveau si présence',
        rules: { type: 'equipment', condition: { equipmentType: 'cuve_enterree_simple_fosse' } },
      },
      {
        name: 'Point bas tuyauterie double enveloppe',
        description: 'Contrôle du point bas des tuyauteries double enveloppe posées après le 21/11/2008',
        frequency: 'weekly',
        procedure: '1. Accéder au point bas\n2. Vérifier absence de liquide\n3. Mesurer le niveau si présence',
        rules: { type: 'equipment', condition: { equipmentType: 'tuyauterie_double_enveloppe', installDateAfter: '2008-11-21' } },
      },
      {
        name: 'Flexibles',
        description: 'Contrôle visuel des flexibles GPL/GNL/GNC',
        frequency: 'weekly',
        procedure: '1. Inspection visuelle des flexibles\n2. Vérifier absence de fissures/usure\n3. Vérifier les raccords',
        rules: { type: 'energy', condition: { energyTypes: ['GPL', 'GNL', 'GNC'] } },
      },
    ],
  });

  // ─── Sample Test Assignments ────────────────────────────────────
  const testDefs = await prisma.testDefinition.findMany();
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay() + 1); // Monday
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const yearStart = new Date(now.getFullYear(), 0, 1);
  const yearEnd = new Date(now.getFullYear(), 11, 31);

  // Create assignments for site1
  for (const td of testDefs) {
    let applicable = false;
    const rules = td.rules as Record<string, unknown>;

    if (rules.type === 'always') applicable = true;
    if (rules.type === 'per_rubrique') applicable = true;
    if (rules.type === 'equipment') {
      const cond = rules.condition as Record<string, string>;
      const hasEquip = await prisma.equipment.findFirst({
        where: { siteId: site1.id, type: cond.equipmentType },
      });
      applicable = !!hasEquip;
    }
    if (rules.type === 'energy') {
      const cond = rules.condition as Record<string, string[]>;
      const siteEnergies = site1.energyTypes as string[];
      applicable = cond.energyTypes.some((e: string) => siteEnergies.includes(e));
    }

    if (!applicable) continue;

    const period = td.frequency === 'weekly'
      ? { start: weekStart, end: weekEnd }
      : td.frequency === 'monthly'
        ? { start: monthStart, end: monthEnd }
        : { start: yearStart, end: yearEnd };

    await prisma.testAssignment.upsert({
      where: {
        siteId_testDefinitionId_periodStart: {
          siteId: site1.id,
          testDefinitionId: td.id,
          periodStart: period.start,
        },
      },
      update: {},
      create: {
        siteId: site1.id,
        testDefinitionId: td.id,
        periodStart: period.start,
        periodEnd: period.end,
        dueDate: period.end,
        status: 'pending',
      },
    });
  }

  console.log('Seed completed successfully!');
  console.log('Users created:');
  console.log('  - admin@picoty.fr (icpe_admin) / changeme');
  console.log('  - superadmin@picoty.fr (super_admin) / changeme');
  console.log('  - station1@picoty.fr (station_manager) / changeme');
  console.log('  - station2@picoty.fr (station_manager) / changeme');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
