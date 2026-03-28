import { Op } from 'sequelize';
import { Site, Equipment, TestDefinition, TestAssignment } from '../db/models/index.js';
import { logger } from '../lib/logger.js';

interface RuleCondition {
  equipmentType?: string;
  installDateAfter?: string;
  operatingMode?: string;
  energyTypes?: string[];
}

interface TestRule {
  type: 'always' | 'per_rubrique' | 'equipment' | 'energy' | 'operating_mode';
  condition: RuleCondition | 'always';
}

/**
 * Moteur de règles ICPE — détermine les tests applicables à un site
 * en fonction de ses équipements, énergies et mode d'exploitation.
 */
export const testEngine = {
  /**
   * Évalue si un test est applicable à un site donné.
   */
  async isTestApplicable(
    testDef: TestDefinition,
    site: Site,
    equipments: Equipment[],
  ): Promise<boolean> {
    const rule = testDef.rules as unknown as TestRule;

    switch (rule.type) {
      case 'always':
        return true;

      case 'per_rubrique':
        // Applicable si le site a au moins une rubrique 14xx
        return (site.applicableRubriques as string[]).length > 0;

      case 'equipment': {
        const cond = rule.condition as RuleCondition;
        return equipments.some((eq) => {
          if (eq.type !== cond.equipmentType) return false;
          // Vérifier la date d'installation si spécifiée
          if (cond.installDateAfter && eq.installDate) {
            return eq.installDate > new Date(cond.installDateAfter);
          }
          if (cond.installDateAfter && !eq.installDate) {
            return false;
          }
          return true;
        });
      }

      case 'energy': {
        const cond = rule.condition as RuleCondition;
        const siteEnergies = site.energyTypes as string[];
        return (cond.energyTypes ?? []).some((e) => siteEnergies.includes(e));
      }

      case 'operating_mode': {
        const cond = rule.condition as RuleCondition;
        return site.operatingMode === cond.operatingMode;
      }

      default:
        logger.warn(`Unknown rule type: ${rule.type}`, { testDefId: testDef.id });
        return false;
    }
  },

  /**
   * Retourne les TestDefinitions applicables à un site.
   */
  async getApplicableTests(siteId: string): Promise<TestDefinition[]> {
    const site = await Site.findByPk(siteId);
    if (!site) throw new Error(`Site ${siteId} not found`);

    const equipments = await Equipment.findAll({ where: { siteId } });
    const allTests = await TestDefinition.findAll({ where: { isActive: true } });

    const applicable: TestDefinition[] = [];
    for (const td of allTests) {
      if (await this.isTestApplicable(td, site, equipments)) {
        applicable.push(td);
      }
    }

    return applicable;
  },

  /**
   * Calcule les bornes de période pour une fréquence donnée.
   */
  /**
   * Calcule les bornes de période pour une fréquence donnée.
   * Si startDate est fourni et que la référence est avant, retourne null (pas encore démarré).
   */
  getPeriodBounds(frequency: string, referenceDate: Date = new Date(), startDate?: string | null): { start: Date; end: Date } | null {
    const d = new Date(referenceDate);

    // Si une date d'échéance est définie et qu'on est avant, pas de période
    if (startDate) {
      const anchor = new Date(startDate + 'T00:00:00');
      if (d < anchor) return null;
    }

    switch (frequency) {
      case 'weekly': {
        const day = d.getDay();
        const monday = new Date(d);
        monday.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
        monday.setHours(0, 0, 0, 0);
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        sunday.setHours(23, 59, 59, 999);
        return { start: monday, end: sunday };
      }
      case 'monthly': {
        const start = new Date(d.getFullYear(), d.getMonth(), 1);
        const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
        return { start, end };
      }
      case 'annual': {
        const start = new Date(d.getFullYear(), 0, 1);
        const end = new Date(d.getFullYear(), 11, 31, 23, 59, 59, 999);
        return { start, end };
      }
      default:
        throw new Error(`Unknown frequency: ${frequency}`);
    }
  },

  /**
   * Génère les TestAssignments manquants pour un site et une période donnée.
   * Ne crée pas de doublons (unique sur siteId + testDefinitionId + periodStart).
   */
  async generateAssignments(siteId: string, referenceDate: Date = new Date()): Promise<number> {
    const applicableTests = await this.getApplicableTests(siteId);
    let created = 0;

    for (const td of applicableTests) {
      const bounds = this.getPeriodBounds(td.frequency, referenceDate, td.startDate);
      if (!bounds) continue; // Pas encore démarré
      const { start, end } = bounds;

      const existing = await TestAssignment.findOne({
        where: {
          siteId,
          testDefinitionId: td.id,
          periodStart: start,
        },
      });

      if (!existing) {
        await TestAssignment.create({
          siteId,
          testDefinitionId: td.id,
          periodStart: start,
          periodEnd: end,
          dueDate: end,
          status: 'pending',
        });
        created++;
      }
    }

    return created;
  },

  /**
   * Marque comme "overdue" les tests dont la date limite est dépassée.
   */
  async markOverdueTests(): Promise<number> {
    const [affectedCount] = await TestAssignment.update(
      { status: 'overdue' },
      {
        where: {
          status: 'pending',
          dueDate: { [Op.lt]: new Date() },
        },
      },
    );

    if (affectedCount > 0) {
      logger.info(`Marked ${affectedCount} tests as overdue`);
    }

    return affectedCount;
  },
};
