import { percentUsed } from "./energy";

// Rough planning model for charging stops. DC charging slows as the battery
// fills, so these are deliberately simple averages, not a charge curve:
// the sustained rate is a fraction of the lower of the charger's and the
// vehicle's peak power, and charging above TAPER_ABOVE_PERCENT is slower.
const AVERAGE_RATE_FACTOR = 0.7;
const TAPER_ABOVE_PERCENT = 80;
const TAPER_RATE_FACTOR = 0.4;
const DEFAULT_CHARGER_KW = 50;

export interface PlanStop {
  id: number;
  /** Distance from the current position along the route. */
  distanceM: number;
  /** Charger's best compatible power; null if unknown. */
  powerKW: number | null;
}

export interface StopResult {
  id: number;
  arrivalPercent: number;
  departPercent: number;
  chargeMin: number;
}

export interface TripSimulation {
  stops: StopResult[];
  destinationPercent: number;
  totalChargeMin: number;
}

export function chargeMinutes(
  fromPercent: number,
  toPercent: number,
  packKWh: number,
  chargerKW: number | null,
  vehiclePeakKW: number
): number {
  if (toPercent <= fromPercent) return 0;
  const kw = Math.min(chargerKW ?? DEFAULT_CHARGER_KW, vehiclePeakKW) * AVERAGE_RATE_FACTOR;
  const kWhPerPercent = packKWh / 100;
  const fast = Math.max(0, Math.min(toPercent, TAPER_ABOVE_PERCENT) - fromPercent);
  const slow = Math.max(0, toPercent - Math.max(fromPercent, TAPER_ABOVE_PERCENT));
  const hours = (fast * kWhPerPercent) / kw + (slow * kWhPerPercent) / (kw * TAPER_RATE_FACTOR);
  return hours * 60;
}

/**
 * Walks the remaining route: drives to each stop in order, charges up to
 * the planned target at stops that have one, then continues. Stops must be
 * sorted nearest-first. Battery never goes below 0 (arrival percentages
 * below 0 are reported as-is for the stop where it happens, then clamped
 * so later legs don't compound the shortfall).
 */
export function simulateTrip({
  startPercent,
  kWhPerKm,
  packKWh,
  vehiclePeakKW,
  stops,
  remainingM,
  plannedTargets,
}: {
  startPercent: number;
  kWhPerKm: number;
  packKWh: number;
  vehiclePeakKW: number;
  stops: PlanStop[];
  remainingM: number;
  /** Target battery percent by stop id, for stops the user plans to charge at. */
  plannedTargets: Record<number, number>;
}): TripSimulation {
  let percent = startPercent;
  let position = 0;
  let totalChargeMin = 0;
  const results: StopResult[] = [];

  for (const stop of stops) {
    percent -= percentUsed(Math.max(0, stop.distanceM - position), kWhPerKm, packKWh);
    position = Math.max(position, stop.distanceM);
    const arrivalPercent = percent;
    percent = Math.max(0, percent);

    const target = plannedTargets[stop.id];
    let chargeMin = 0;
    if (target != null && target > percent) {
      chargeMin = chargeMinutes(percent, target, packKWh, stop.powerKW, vehiclePeakKW);
      percent = target;
    }
    totalChargeMin += chargeMin;
    results.push({ id: stop.id, arrivalPercent, departPercent: percent, chargeMin });
  }

  percent -= percentUsed(Math.max(0, remainingM - position), kWhPerKm, packKWh);
  return { stops: results, destinationPercent: percent, totalChargeMin };
}
