import { Site, Equipment, SyncLog } from '../db/models/index.js';
import { testEngine } from './test-engine.js';
import { logger } from '../lib/logger.js';

/**
 * Mock DHYCA API — simule les données retournées par l'API DHYCA.
 * À remplacer par de vrais appels HTTP quand l'API DHYCA sera prête.
 */
const dhycaMock = {
  async getSites() {
    return [
      {
        dhycaId: 'DHYCA-001',
        name: 'Station Limoges Centre',
        address: '15 Avenue de la Libération, 87000 Limoges',
        region: 'Nouvelle-Aquitaine',
        operatingMode: 'standard' as const,
        energyTypes: ['carburant', 'GPL'],
        applicableRubriques: ['1432', '1434'],
      },
      {
        dhycaId: 'DHYCA-002',
        name: 'Station Brive Autoroute',
        address: 'Aire de Brive, A20, 19100 Brive-la-Gaillarde',
        region: 'Nouvelle-Aquitaine',
        operatingMode: '24h' as const,
        energyTypes: ['carburant', 'GPL', 'GNL'],
        applicableRubriques: ['1432', '1434', '1416'],
      },
      {
        dhycaId: 'DHYCA-003',
        name: 'Station Poitiers Sud',
        address: '42 Route de Bordeaux, 86000 Poitiers',
        region: 'Nouvelle-Aquitaine',
        operatingMode: 'standard' as const,
        energyTypes: ['carburant'],
        applicableRubriques: ['1432'],
      },
    ];
  },

  async getEquipments(dhycaSiteId: string) {
    const map: Record<string, Array<{ dhycaId: string; type: string; label: string; characteristics: Record<string, unknown>; installDate?: string }>> = {
      'DHYCA-001': [
        { dhycaId: 'EQ-001', type: 'cuve_enterree_double_paroi', label: 'Cuve SP95 - 30 000L', characteristics: { volume: 30000, fuel: 'SP95', enveloppe: 'double' } },
        { dhycaId: 'EQ-002', type: 'cuve_enterree_double_paroi', label: 'Cuve Gazole - 40 000L', characteristics: { volume: 40000, fuel: 'Gazole', enveloppe: 'double' } },
      ],
      'DHYCA-002': [
        { dhycaId: 'EQ-003', type: 'cuve_enterree_double_paroi', label: 'Cuve SP98 - 25 000L', characteristics: { volume: 25000, fuel: 'SP98', enveloppe: 'double' } },
        { dhycaId: 'EQ-004', type: 'tuyauterie_double_enveloppe', label: 'Tuyauterie DE carburant', characteristics: { enveloppe: 'double' }, installDate: '2010-06-15' },
        { dhycaId: 'EQ-005', type: 'flexible_gpl', label: 'Flexible GPL distributeur', characteristics: { energy: 'GPL' } },
      ],
      'DHYCA-003': [
        { dhycaId: 'EQ-006', type: 'cuve_enterree_simple_fosse', label: 'Cuve Gazole fosse maçonnée - 20 000L', characteristics: { volume: 20000, fuel: 'Gazole', enveloppe: 'simple', fosse: 'maconnee' } },
      ],
    };
    return map[dhycaSiteId] ?? [];
  },
};

/**
 * Service de synchronisation DHYCA.
 * Synchronise les sites et équipements depuis l'API DHYCA (mock).
 */
export const dhycaSyncService = {
  async syncAll(): Promise<{ sitesUpdated: number; equipmentsUpdated: number }> {
    const syncLog = await SyncLog.create({
      syncType: 'full',
      status: 'success',
      startedAt: new Date(),
    });

    let sitesUpdated = 0;
    let equipmentsUpdated = 0;

    try {
      const dhycaSites = await dhycaMock.getSites();

      for (const ds of dhycaSites) {
        // Upsert site
        const [site, created] = await Site.findOrCreate({
          where: { dhycaId: ds.dhycaId },
          defaults: {
            dhycaId: ds.dhycaId,
            name: ds.name,
            address: ds.address,
            region: ds.region,
            operatingMode: ds.operatingMode,
            energyTypes: ds.energyTypes,
            applicableRubriques: ds.applicableRubriques,
          },
        });

        if (!created) {
          await site.update({
            name: ds.name,
            address: ds.address,
            region: ds.region,
            operatingMode: ds.operatingMode,
            energyTypes: ds.energyTypes,
            applicableRubriques: ds.applicableRubriques,
            lastDhycaSync: new Date(),
          });
        }
        sitesUpdated++;

        // Sync equipments
        const dhycaEquipments = await dhycaMock.getEquipments(ds.dhycaId);
        for (const de of dhycaEquipments) {
          const [, eqCreated] = await Equipment.findOrCreate({
            where: { dhycaId: de.dhycaId },
            defaults: {
              dhycaId: de.dhycaId,
              siteId: site.id,
              type: de.type,
              label: de.label,
              characteristics: de.characteristics,
              installDate: de.installDate ? new Date(de.installDate) : null,
            },
          });

          if (!eqCreated) {
            await Equipment.update(
              {
                type: de.type,
                label: de.label,
                characteristics: de.characteristics,
                installDate: de.installDate ? new Date(de.installDate) : null,
              },
              { where: { dhycaId: de.dhycaId } },
            );
          }
          equipmentsUpdated++;
        }

        // Generate test assignments for this site
        await testEngine.generateAssignments(site.id);
      }

      await syncLog.update({
        status: 'success',
        sitesUpdated,
        equipmentsUpdated,
        completedAt: new Date(),
      });

      logger.info(`DHYCA sync completed: ${sitesUpdated} sites, ${equipmentsUpdated} equipments`);
    } catch (error) {
      await syncLog.update({
        status: 'failed',
        errors: { message: (error as Error).message },
        completedAt: new Date(),
      });
      logger.error('DHYCA sync failed', { error });
      throw error;
    }

    return { sitesUpdated, equipmentsUpdated };
  },
};
