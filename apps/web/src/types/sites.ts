export interface Site {
  id: string;
  name: string;
  address: string | null;
  region: string | null;
  latitude: number | null;
  longitude: number | null;
  operatingMode: string;
  energyTypes: string[];
  entity?: { id: string; name: string; slug: string } | null;
}
