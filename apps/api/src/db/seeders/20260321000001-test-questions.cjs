'use strict';

const { v4: uuidv4 } = require('uuid');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    // Fetch existing TestDefinition IDs by name
    const [definitions] = await queryInterface.sequelize.query(
      `SELECT id, name FROM TestDefinitions`,
    );

    const byName = Object.fromEntries(definitions.map((d) => [d.name, d.id]));

    const questions = [
      // Arret d'urgence (3 questions)
      { testDefinitionId: byName["Arret d'urgence"] || byName["Arrêt d'urgence"], label: "Le bouton d'arret d'urgence est-il accessible et signale ?", expectedAnswer: 'Oui', orderIndex: 0 },
      { testDefinitionId: byName["Arret d'urgence"] || byName["Arrêt d'urgence"], label: "L'arret d'urgence coupe-t-il toutes les pompes ?", expectedAnswer: 'Oui', orderIndex: 1 },
      { testDefinitionId: byName["Arret d'urgence"] || byName["Arrêt d'urgence"], label: 'Le rearmement fonctionne-t-il correctement ?', expectedAnswer: 'Oui', orderIndex: 2 },

      // Detecteur de fuite (3 questions)
      { testDefinitionId: byName['Detecteur de fuite'] || byName['Détecteur de fuite'], label: 'Le detecteur de fuite est-il fonctionnel (test actionne) ?', expectedAnswer: 'Oui', orderIndex: 0 },
      { testDefinitionId: byName['Detecteur de fuite'] || byName['Détecteur de fuite'], label: "L'alarme se declenche-t-elle lors du test ?", expectedAnswer: 'Oui', orderIndex: 1 },
      { testDefinitionId: byName['Detecteur de fuite'] || byName['Détecteur de fuite'], label: 'Etat general du detecteur (pas de corrosion/dommage) ?', expectedAnswer: 'Bon', orderIndex: 2 },

      // Alarmes visuelles et sonores (3 questions)
      { testDefinitionId: byName['Alarmes visuelles et sonores'], label: 'Le signal visuel (gyrophare/LED) fonctionne-t-il ?', expectedAnswer: 'Oui', orderIndex: 0 },
      { testDefinitionId: byName['Alarmes visuelles et sonores'], label: 'Le signal sonore est-il audible ?', expectedAnswer: 'Oui', orderIndex: 1 },
      { testDefinitionId: byName['Alarmes visuelles et sonores'], label: 'Les alarmes sont-elles visibles/audibles depuis la zone de distribution ?', expectedAnswer: 'Oui', orderIndex: 2 },

      // Reports d'alarmes (2 questions)
      { testDefinitionId: byName["Reports d'alarmes"], label: "Le report d'alarme est-il recu sur le systeme de surveillance ?", expectedAnswer: 'Oui', orderIndex: 0 },
      { testDefinitionId: byName["Reports d'alarmes"], label: "Le delai de transmission est-il inferieur a 5 minutes ?", expectedAnswer: 'Oui', orderIndex: 1 },

      // Interphones (2 questions)
      { testDefinitionId: byName['Interphones'], label: "L'interphone permet-il une communication bidirectionnelle ?", expectedAnswer: 'Oui', orderIndex: 0 },
      { testDefinitionId: byName['Interphones'], label: 'La qualite audio est-elle satisfaisante ?', expectedAnswer: 'Oui', orderIndex: 1 },

      // Absence de corrosion (3 questions)
      { testDefinitionId: byName['Absence de corrosion'], label: 'Y a-t-il des traces de corrosion visibles ?', expectedAnswer: 'Non', orderIndex: 0 },
      { testDefinitionId: byName['Absence de corrosion'], label: 'Les canalisations sont-elles en bon etat ?', expectedAnswer: 'Oui', orderIndex: 1 },
      { testDefinitionId: byName['Absence de corrosion'], label: 'Les points de raccordement sont-ils etanches ?', expectedAnswer: 'Oui', orderIndex: 2 },

      // Point bas fosse maconnee (2 questions)
      { testDefinitionId: byName['Point bas fosse maconnee'] || byName['Point bas fosse maçonnée'], label: 'Y a-t-il presence de liquide au point bas ?', expectedAnswer: 'Non', orderIndex: 0 },
      { testDefinitionId: byName['Point bas fosse maconnee'] || byName['Point bas fosse maçonnée'], label: 'Niveau mesure si presence (en mm) ?', expectedAnswer: '0', orderIndex: 1 },

      // Point bas tuyauterie double enveloppe (2 questions)
      { testDefinitionId: byName['Point bas tuyauterie double enveloppe'], label: 'Y a-t-il presence de liquide au point bas ?', expectedAnswer: 'Non', orderIndex: 0 },
      { testDefinitionId: byName['Point bas tuyauterie double enveloppe'], label: 'Niveau mesure si presence (en mm) ?', expectedAnswer: '0', orderIndex: 1 },

      // Flexibles (3 questions)
      { testDefinitionId: byName['Flexibles'], label: 'Les flexibles presentent-ils des fissures ou usure ?', expectedAnswer: 'Non', orderIndex: 0 },
      { testDefinitionId: byName['Flexibles'], label: 'Les raccords sont-ils en bon etat ?', expectedAnswer: 'Oui', orderIndex: 1 },
      { testDefinitionId: byName['Flexibles'], label: 'La date limite de remplacement est-elle respectee ?', expectedAnswer: 'Oui', orderIndex: 2 },
    ];

    // Filter out questions where testDefinitionId is undefined (name not found)
    const validQuestions = questions
      .filter((q) => q.testDefinitionId)
      .map((q) => ({
        id: uuidv4(),
        ...q,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));

    if (validQuestions.length > 0) {
      await queryInterface.bulkInsert('TestQuestions', validQuestions);
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('TestQuestions', null, {});
  },
};
