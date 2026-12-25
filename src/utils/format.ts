import { UnitSystem } from "../context/UnitsContext";

const KM_TO_MILES = 0.621371;
const MILES_TO_FEET = 5280;

export function formatDistanceKm(km: number | null, unit: UnitSystem = "metric"): string {
  if (km == null) return "";

  if (unit === "imperial") {
    const miles = km * KM_TO_MILES;
    if (miles < 0.1) return `${Math.round(miles * MILES_TO_FEET)} ft`;
    return `${miles.toFixed(1)} mi`;
  }

  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

export function formatDistanceMeters(meters: number, unit: UnitSystem = "metric"): string {
  return formatDistanceKm(meters / 1000, unit);
}

export function formatPowerKW(kw: number | null): string {
  if (kw == null || kw <= 0) return "Unknown power";
  return `${kw} kW`;
}

/** Local clock time such as "4:10 PM" for a timestamp in milliseconds. */
export function formatClockTime(timestampMs: number): string {
  return new Date(timestampMs).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}
