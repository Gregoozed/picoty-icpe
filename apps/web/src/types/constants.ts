export const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin',
  icpe_admin: 'Admin ICPE',
  station_manager: 'Chef de station',
};

export const ROLE_STYLES: Record<string, { label: string; bg: string; text: string }> = {
  super_admin: { label: 'Super Admin', bg: 'bg-picoty-red/10', text: 'text-picoty-red' },
  icpe_admin: { label: 'Admin ICPE', bg: 'bg-blue-500/10', text: 'text-blue-400' },
  station_manager: { label: 'Chef de station', bg: 'bg-emerald-500/10', text: 'text-emerald-400' },
};

export const FREQUENCY_OPTIONS = [
  { value: '', label: 'Toutes periodicites', dot: 'bg-picoty-gray-700' },
  { value: 'weekly', label: 'Hebdomadaire', dot: 'bg-blue-500' },
  { value: 'monthly', label: 'Mensuel', dot: 'bg-amber-500' },
  { value: 'quarterly', label: 'Trimestriel', dot: 'bg-emerald-500' },
  { value: 'annual', label: 'Annuel', dot: 'bg-purple-500' },
];

export const ENTITY_COLORS: Record<string, string> = {
  'picoty-sas': 'bg-amber-500/15 text-amber-400',
  'picoty-autoroute': 'bg-blue-500/15 text-blue-400',
  'picoty-reseau': 'bg-emerald-500/15 text-emerald-400',
  'acheteurs-fermes': 'bg-purple-500/15 text-purple-400',
};
