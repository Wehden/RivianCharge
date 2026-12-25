const KM_PER_MILE = 1.609344;

/** Battery percentage points used to drive `distanceM` metres. */
export function percentUsed(distanceM: number, kWhPerKm: number, packKWh: number): number {
  if (packKWh <= 0) return 0;
  return ((distanceM / 1000) * kWhPerKm * 100) / packKWh;
}

export const kWhPerKmFromPer100km = (kWhPer100km: number) => kWhPer100km / 100;

/** Imperial consumption is entered as miles per kWh. */
export const kWhPer100kmFromMilesPerKWh = (milesPerKWh: number) =>
  (100 / (milesPerKWh * KM_PER_MILE));

export const milesPerKWhFromKWhPer100km = (kWhPer100km: number) =>
  100 / (kWhPer100km * KM_PER_MILE);

export function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, value));
}
