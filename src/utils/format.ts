export function formatDistanceKm(km: number | null): string {
  if (km == null) return "";
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

export function formatDistanceMeters(meters: number): string {
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatPowerKW(kw: number | null): string {
  if (kw == null || kw <= 0) return "Unknown power";
  return `${kw} kW`;
}
