export type PublicIncident = {
  id: string;
  reference_number: string;
  category: string;
  status: string;
  description?: string;
  latitude: number;
  longitude: number;
  created_at: string;
  source: "community" | "imported" | "modelled";
  verification: "reported" | "verified" | "inspected";
  locationSource?: "exact" | "approximate" | "gps" | "manual";
  locationAccuracy?: number | null;
  publishedAt?: string | null;
};

export type DashboardIncident = {
  id: string;
  reference_number: string;
  category: string;
  status: string;
  description: string;
  created_at: string;
  latitude?: number;
  longitude?: number;
};
