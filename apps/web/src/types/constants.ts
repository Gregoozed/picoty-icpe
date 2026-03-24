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
