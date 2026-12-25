import { TripSummaryData } from "../types";

/** Too short to be a real trip: ending now skips the summary. */
export const MIN_SUMMARY_DISTANCE_M = 100;

export function formatDuration(totalSeconds: number): string {
  const minutes = Math.max(0, Math.round(totalSeconds / 60));
  if (minutes < 1) return "< 1 min";
  const h = Math.floor(minutes / 60);
  return h === 0 ? `${minutes} min` : `${h} hr ${minutes % 60} min`;
}

/** Average speed over the whole trip (stops included), or null if too short to mean much. */
export function averageSpeedKmh(distanceM: number, durationS: number): number | null {
  if (durationS < 60 || distanceM < 200) return null;
  return distanceM / 1000 / (durationS / 3600);
}

/** Energy use in kWh per 100 km, or null if the trip was too short to judge. */
export function consumptionKWhPer100km(energyKWh: number, distanceM: number): number | null {
  if (distanceM < 500 || energyKWh <= 0) return null;
  return (energyKWh / (distanceM / 1000)) * 100;
}

export function buildTripSummary(input: {
  destinationLabel?: string;
  arrived: boolean;
  startedAt: number;
  endedAt: number;
  distanceM: number;
  maxSpeedKmh: number | null;
  startPercent: number;
  endPercent: number;
  energyKWh: number;
  plannedStopsPassed: number;
}): TripSummaryData {
  return {
    destinationLabel: input.destinationLabel,
    arrived: input.arrived,
    endedAt: input.endedAt,
    durationS: Math.max(0, Math.round((input.endedAt - input.startedAt) / 1000)),
    distanceM: Math.round(input.distanceM),
    maxSpeedKmh: input.maxSpeedKmh == null ? null : Math.round(input.maxSpeedKmh),
    startPercent: Math.round(input.startPercent),
    endPercent: Math.round(input.endPercent),
    energyKWh: Math.max(0, Math.round(input.energyKWh * 10) / 10),
    plannedStopsPassed: input.plannedStopsPassed,
  };
}
