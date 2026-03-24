export interface SlotTemplate {
  name: string;
  type: 'generique' | 'specifique' | 'vp' | 'dhyca';
}

export interface FolderTemplate {
  name: string;
  slug: string;
  children?: FolderTemplate[];
  slots?: SlotTemplate[];
}

export const ICPE_STRUCTURE: FolderTemplate[] = [
  {
    name: 'ICPE',
    slug: 'icpe',
    children: [
      {
        name: '01-Général',
        slug: '01-general',
        children: [
          {
            name: '001 - Dossier installation(s) classée(s)',
            slug: '001-dossier-ic',
            slots: [
              { name: '1 - Intercalaire', type: 'generique' },
              { name: 'Arrêté DC ICPE 1413', type: 'generique' },
              { name: 'Arrêté DC ICPE 1414', type: 'generique' },
              { name: 'Arrêté DC ICPE 1434', type: 'generique' },
              { name: 'Arrêté DC ICPE 1435', type: 'generique' },
              { name: 'Arrêté DC ICPE 4718', type: 'generique' },
              { name: 'Arrêté DC ICPE 4734', type: 'generique' },
              { name: 'Arrêté préfectoral', type: 'specifique' },
              { name: 'Déclaration ICPE cessation', type: 'specifique' },
              { name: 'Déclaration ICPE droits acquis', type: 'specifique' },
              { name: 'Déclaration ICPE exploitant', type: 'specifique' },
              { name: 'Déclaration ICPE initiale', type: 'specifique' },
              { name: 'Déclaration ICPE modification', type: 'specifique' },
              { name: 'Preuve de dépôt / récépissé préf.', type: 'specifique' },
            ],
          },
          {
            name: '002 - Règles d\'implantation et zones à risques',
            slug: '002-regles-implantation',
            slots: [
              { name: '2 - Intercalaire', type: 'generique' },
              { name: 'Implantation des bouteilles de gaz', type: 'generique' },
              { name: 'Zones ATEX carburants 1ère Cat.', type: 'generique' },
              { name: 'Zones ATEX GNC', type: 'generique' },
              { name: 'Zones ATEX GNL/GNLc', type: 'generique' },
              { name: 'Zones ATEX GPL', type: 'generique' },
              { name: 'Att. caractère REI 120 mur CF', type: 'specifique' },
              { name: 'Plan cadastral', type: 'specifique' },
              { name: 'Plan de masse', type: 'specifique' },
            ],
          },
          {
            name: '003 - Consignes de sécurité et d\'exploitation',
            slug: '003-consignes',
            children: [
              {
                name: '01 - Général',
                slug: '01-general',
                slots: [
                  { name: '3.1 - Intercalaire', type: 'generique' },
                  { name: 'Procédure en cas de sinistre', type: 'generique' },
                  { name: 'Stockage des produits chimiques', type: 'generique' },
                ],
              },
              {
                name: '02 - Carburant',
                slug: '02-carburant',
                slots: [
                  { name: '3.2 - Intercalaire', type: 'generique' },
                  { name: 'Consigne déversement accidentel', type: 'generique' },
                  { name: 'Consignes de sécurité carburant', type: 'generique' },
                  { name: 'Inst. déchargement carburant', type: 'generique' },
                  { name: 'Inst. déchargement carburant cat C', type: 'generique' },
                ],
              },
              {
                name: '03 - GPL',
                slug: '03-gpl',
                slots: [
                  { name: '3.3 - Intercalaire', type: 'generique' },
                  { name: 'Consignes d\'état des stocks', type: 'generique' },
                  { name: 'Consignes de fonctionnement', type: 'generique' },
                  { name: 'Consignes de maintenance', type: 'generique' },
                  { name: 'Consignes de sécurité', type: 'generique' },
                  { name: 'Consignes de stockage', type: 'generique' },
                  { name: 'Consignes de travaux', type: 'generique' },
                  { name: 'Généralités', type: 'generique' },
                  { name: 'Information sur accident / incident', type: 'generique' },
                  { name: 'Inst. déchargement GPL', type: 'generique' },
                  { name: 'Notice permanente de sécurité', type: 'generique' },
                ],
              },
              {
                name: '04 - GNL',
                slug: '04-gnl',
                slots: [
                  { name: '3.4 - Intercalaire', type: 'generique' },
                  { name: 'Affichage zones ATEX', type: 'generique' },
                  { name: 'Consignes d\'état des stocks', type: 'generique' },
                  { name: 'Consignes de maintenance', type: 'generique' },
                  { name: 'Consignes de sécurité', type: 'generique' },
                  { name: 'Consignes de sécurité GNL', type: 'generique' },
                  { name: 'Information sur accident / incident', type: 'generique' },
                  { name: 'Inst. déchargement GNL', type: 'generique' },
                  { name: 'Proc. Utilisation dispenser EN', type: 'generique' },
                  { name: 'Proc. Utilisation dispenser ES', type: 'generique' },
                  { name: 'Proc. Utilisation dispenser FR', type: 'generique' },
                ],
              },
              {
                name: '05 - GNC',
                slug: '05-gnc',
                slots: [
                  { name: '3.5 - Intercalaire', type: 'generique' },
                  { name: 'Consignes de maintenance', type: 'generique' },
                  { name: 'Consignes de sécurité GNC', type: 'generique' },
                  { name: 'Information sur accident / incident', type: 'generique' },
                  { name: 'Proc. utilisation distributeur', type: 'generique' },
                ],
              },
            ],
          },
          {
            name: '004 - Déclaration d\'accident ou de pollution accidentelle',
            slug: '004-declaration-accident',
            slots: [
              { name: '4 - Intercalaire', type: 'generique' },
              { name: 'R. décla. accident / pollution', type: 'generique' },
            ],
          },
          {
            name: '005 - Moyens de lutte contre l\'incendie',
            slug: '005-lutte-incendie',
            slots: [
              { name: '5 - Intercalaire', type: 'generique' },
              { name: 'Ctrl débit des PEI_1A', type: 'specifique' },
              { name: 'Emplacement des PEI', type: 'specifique' },
              { name: 'Ctrl DEXA_1A', type: 'vp' },
              { name: 'Ctrl moyens de lutte incendie_1A', type: 'vp' },
            ],
          },
          {
            name: '006 - Formation du personnel',
            slug: '006-formation',
            slots: [
              { name: '6 - Intercalaire', type: 'generique' },
              { name: 'Feuille form. perso. consignes sécu', type: 'generique' },
              { name: 'Att. formation incendie', type: 'specifique' },
            ],
          },
          {
            name: '007 - Installations électriques',
            slug: '007-installations-electriques',
            slots: [
              { name: '7 - Intercalaire', type: 'generique' },
              { name: 'R. essai des arrêts d\'urgence', type: 'generique' },
              { name: 'Ctrl électrique_1A', type: 'vp' },
            ],
          },
          {
            name: '008 - Décanteur séparateur à hydrocarbures',
            slug: '008-decanteur-separateur',
            slots: [
              { name: '8 - Intercalaire', type: 'generique' },
              { name: 'Att.normative du DSH', type: 'specifique' },
              { name: 'Bon de nettoyage du DSH_1A', type: 'vp' },
            ],
          },
          {
            name: '009 - Gestion des déchets',
            slug: '009-gestion-dechets',
            slots: [
              { name: '9 - Intercalaire', type: 'generique' },
              { name: 'Bordereau de suivi des déchets', type: 'specifique' },
            ],
          },
          {
            name: '010 - Contrôle ICPE et audit',
            slug: '010-controle-audit',
            slots: [
              { name: '10 - Intercalaire', type: 'generique' },
              { name: 'Audit DREAL / DRIEE', type: 'specifique' },
              { name: 'Ctrl anciennes rubriques', type: 'specifique' },
              { name: 'Demande écrite de contre-visite', type: 'specifique' },
              { name: 'Demande écrite de l\'exploitant', type: 'specifique' },
              { name: 'Echéancier de mise en conformité', type: 'specifique' },
              { name: 'Ctrl ICPE 1413_5A', type: 'vp' },
              { name: 'Ctrl ICPE 1414_5A', type: 'vp' },
              { name: 'Ctrl ICPE 1416_5A', type: 'vp' },
              { name: 'Ctrl ICPE 1434_5A', type: 'vp' },
              { name: 'Ctrl ICPE 1435_5A', type: 'vp' },
              { name: 'Ctrl ICPE 4718_5A', type: 'vp' },
              { name: 'Ctrl ICPE 4734_5A', type: 'vp' },
            ],
          },
        ],
      },
      {
        name: '02-Carburant',
        slug: '02-carburant',
        children: [
          {
            name: '011 - Arrête-flammes',
            slug: '011-arrete-flammes',
            slots: [
              { name: '11 - Intercalaire', type: 'generique' },
              { name: 'Att. normative des arrête-flammes', type: 'specifique' },
              { name: 'Att. pose des arrête-flammes', type: 'specifique' },
            ],
          },
          {
            name: '012 - Récupération des vapeurs',
            slug: '012-recuperation-vapeurs',
            slots: [
              { name: '12 - Intercalaire', type: 'generique' },
              { name: 'Att. conformité RV1', type: 'specifique' },
              { name: 'Ctrl RV2 boucle ouverte_1S', type: 'vp' },
              { name: 'Ctrl RV2 régulée _3A', type: 'vp' },
            ],
          },
          {
            name: '013 - Réservoir enterré double enveloppe',
            slug: '013-reservoir-double-enveloppe',
            slots: [
              { name: '13 - Intercalaire', type: 'generique' },
              { name: 'R. essai des détecteurs de fuite', type: 'generique' },
              { name: 'Att. d\'origine des réservoirs', type: 'specifique' },
              { name: 'Att. de neutralisation / retrait', type: 'specifique' },
              { name: 'Att. de stratification', type: 'specifique' },
              { name: 'Att. nettoyage / dégazage', type: 'specifique' },
              { name: 'Att. normative du limiteur de remp.', type: 'specifique' },
              { name: 'Barèmes de jaugeage', type: 'specifique' },
              { name: 'Ctrl détecteur de fuite_5A', type: 'vp' },
            ],
          },
          {
            name: '014 - Réservoir enterré simple enveloppe placé en fosse maçonnée ou stratifié',
            slug: '014-reservoir-simple-enveloppe',
            slots: [
              { name: '14 - Intercalaire', type: 'generique' },
              { name: 'R. suivi des points bas', type: 'generique' },
              { name: 'Att. d\'origine des réservoirs', type: 'specifique' },
              { name: 'Att. de neutralisation / retrait', type: 'specifique' },
              { name: 'Att. de stratification', type: 'specifique' },
              { name: 'Att. nettoyage / dégazage', type: 'specifique' },
              { name: 'Att. normative limiteur de remp', type: 'specifique' },
              { name: 'Barèmes de jaugeage', type: 'specifique' },
              { name: 'Ctrl d\'étanchéité_5A', type: 'vp' },
            ],
          },
          {
            name: '015 - Réservoir aérien',
            slug: '015-reservoir-aerien',
            slots: [
              { name: '15 - Intercalaire', type: 'generique' },
              { name: 'Att. d\'origine des réservoirs', type: 'specifique' },
              { name: 'Att. de neutralisation / retrait', type: 'specifique' },
              { name: 'Att. nettoyage / dégazage', type: 'specifique' },
              { name: 'Att. normative limiteur de remp', type: 'specifique' },
              { name: 'Att. strat. réservoirs anciens', type: 'specifique' },
              { name: 'Barèmes de jaugeage', type: 'specifique' },
              { name: 'Ctrl décennal interne_10A', type: 'vp' },
            ],
          },
          {
            name: '016 - Tuyauteries enterrées',
            slug: '016-tuyauteries-enterrees',
            slots: [
              { name: '16 - Intercalaire', type: 'generique' },
              { name: 'R. suivi des points bas', type: 'generique' },
              { name: 'Att. pose tuyauteries', type: 'specifique' },
              { name: 'Ctrl étanchéité_10A', type: 'vp' },
            ],
          },
        ],
      },
      {
        name: '03-GNV',
        slug: '03-gnv',
        children: [
          {
            name: '017 - Equipements de sécurité',
            slug: '017-equipements-securite',
            children: [
              {
                name: '01_GNC',
                slug: '01-gnc',
                slots: [
                  { name: 'Ctrl détecteurs gaz+flamme_1A', type: 'vp' },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Exploitation',
    slug: 'exploitation',
    children: [
      {
        name: '01-Général',
        slug: '01-general',
        children: [
          {
            name: '001 - Sécurité',
            slug: '001-securite',
            slots: [
              { name: '1 - Intercalaire', type: 'generique' },
              { name: 'Autorisation de travail journalière', type: 'generique' },
              { name: 'Bonnes pratiques sécurité et sûreté', type: 'generique' },
              { name: 'FDS - AdBlue', type: 'generique' },
              { name: 'FDS - B100', type: 'generique' },
              { name: 'FDS - E85', type: 'generique' },
              { name: 'FDS - FOD', type: 'generique' },
              { name: 'FDS - FOD Rubis Force Plus', type: 'generique' },
              { name: 'FDS - GNC', type: 'generique' },
              { name: 'FDS - GNL', type: 'generique' },
              { name: 'FDS - GNR', type: 'generique' },
              { name: 'FDS - GNR TF+', type: 'generique' },
              { name: 'FDS - GO', type: 'generique' },
              { name: 'FDS - GO Plus', type: 'generique' },
              { name: 'FDS - GPLc', type: 'generique' },
              { name: 'FDS - HVO', type: 'generique' },
              { name: 'FDS - SP95 E10', type: 'generique' },
              { name: 'FDS - SP95 E5', type: 'generique' },
              { name: 'FDS - SP98', type: 'generique' },
              { name: 'Permis de feu', type: 'generique' },
            ],
          },
          {
            name: '002 - Voirie',
            slug: '002-voirie',
            slots: [
              { name: '2 - Intercalaire', type: 'generique' },
              { name: 'Demande autorisation de voirie', type: 'specifique' },
              { name: 'Récépissé autorisation de voirie', type: 'specifique' },
            ],
          },
          {
            name: '003 - Douanes',
            slug: '003-douanes',
            slots: [
              { name: '3 - Intercalaire', type: 'generique' },
              { name: 'Correspondances Douanes', type: 'specifique' },
              { name: 'Décision d\'enregistrement', type: 'specifique' },
              { name: 'Demande d\'enregistrement', type: 'specifique' },
            ],
          },
          {
            name: '004 - Assurance pollution',
            slug: '004-assurance-pollution',
            slots: [
              { name: '4 - Intercalaire', type: 'generique' },
            ],
          },
          {
            name: '005 - Récapitulatif',
            slug: '005-recapitulatif',
            slots: [
              { name: 'Récapitulatif de l\'installation', type: 'dhyca' },
            ],
          },
          {
            name: '007 - Maintenance Pétrolière',
            slug: '007-maintenance-petroliere',
            slots: [
              { name: '7 - Intercalaire', type: 'generique' },
              { name: 'Coordonnées mainteneurs pétroliers', type: 'dhyca' },
            ],
          },
          {
            name: '008 - Divers',
            slug: '008-divers',
            slots: [
              { name: '8 - Intercalaire', type: 'generique' },
              { name: 'Proc recherche tests Yoobic', type: 'generique' },
              { name: 'Contrôle DREAL', type: 'specifique' },
              { name: 'Convention de rejet', type: 'specifique' },
            ],
          },
        ],
      },
    ],
  },
];
