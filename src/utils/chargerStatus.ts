import { ChargerStation } from "../types";

/** A stable string summarizing every connection's status, so two fetches
 * of the same station can be compared for a change. */
export function summarizeConnectionStatus(station: ChargerStation): string {
  return station.connections
    .map((c) => `${c.connectionTypeId}:${c.statusTitle ?? "Unknown"}`)
    .sort()
    .join("|");
}

export function describeConnectionStatus(station: ChargerStation): string {
  if (station.connections.length === 0) return "No connector info available.";
  return station.connections
    .map((c) => `${c.connectionTypeTitle}: ${c.statusTitle ?? "Unknown"}`)
    .join(" · ");
}
