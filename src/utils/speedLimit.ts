const KMH_PER_MPH = 1.609344;
// How far back to look for a posted limit when the current stretch has none
// (OSM often only tags a limit once per road, with gaps at junctions).
const CARRY_FORWARD_M = 300;

/**
 * Flattens OSRM's `leg.annotation.maxspeed` entries into km/h per route
 * segment (null = unknown / unposted). Entries look like {speed, unit},
 * {unknown: true} or {none: true} (no limit, e.g. some autobahn sections).
 */
export function parseMaxspeed(entries: unknown): (number | null)[] {
  if (!Array.isArray(entries)) return [];
  return entries.map((e: any) => {
    const speed = typeof e?.speed === "number" ? e.speed : null;
    if (speed == null || speed <= 0) return null;
    return e.unit === "mph" ? speed * KMH_PER_MPH : speed;
  });
}

/** Speed limit (km/h) at `alongM` metres along the route, or null if unknown. */
export function speedLimitAt(
  limits: (number | null)[] | undefined,
  cum: number[],
  alongM: number
): number | null {
  if (!limits || limits.length === 0 || cum.length < 2) return null;
  // Last segment whose start is <= alongM.
  let lo = 0;
  let hi = Math.min(limits.length, cum.length - 1) - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (cum[mid] <= alongM) lo = mid;
    else hi = mid - 1;
  }
  for (let i = lo; i >= 0 && alongM - cum[i] <= CARRY_FORWARD_M; i--) {
    const v = limits[i];
    if (v != null) return v;
  }
  return null;
}
