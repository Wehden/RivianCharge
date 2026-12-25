import { TripSummaryData } from "../types";
import { averageSpeedKmh } from "./tripSummary";

const HEADER = [
  "ended_at",
  "destination",
  "status",
  "distance_km",
  "duration_min",
  "avg_speed_kmh",
  "top_speed_kmh",
  "start_battery_pct",
  "end_battery_pct",
  "energy_kwh",
  "planned_stops_passed",
];

/**
 * Quotes a text field when needed. Text starting with = + - @ (or a tab/CR)
 * is prefixed with an apostrophe so a spreadsheet won't run it as a formula;
 * a destination name comes from the user's own input or map data.
 */
export function csvText(value: string): string {
  let v = value;
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

const num = (n: number | null, digits: number) => (n == null ? "" : n.toFixed(digits));

/** Trips as CSV, oldest first, always in metric units so it's easy to analyse. */
export function tripsToCsv(trips: TripSummaryData[]): string {
  const rows = [...trips]
    .sort((a, b) => a.endedAt - b.endedAt)
    .map((t) => {
      const avg = averageSpeedKmh(t.distanceM, t.durationS);
      return [
        new Date(t.endedAt).toISOString(),
        csvText(t.destinationLabel ?? ""),
        t.arrived ? "arrived" : "ended early",
        num(t.distanceM / 1000, 2),
        num(t.durationS / 60, 1),
        num(avg, 1),
        num(t.maxSpeedKmh, 0),
        String(t.startPercent),
        String(t.endPercent),
        num(t.energyKWh, 1),
        String(t.plannedStopsPassed),
      ].join(",");
    });
  return [HEADER.join(","), ...rows].join("\r\n") + "\r\n";
}

export function csvFileName(now = new Date()): string {
  return `chargetrail-trips-${now.toISOString().slice(0, 10)}.csv`;
}
