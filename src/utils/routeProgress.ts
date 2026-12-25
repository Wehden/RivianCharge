import { Coordinates, NavStep } from "../types";
import { haversineDistanceKm } from "./distance";

const EARTH_RADIUS_M = 6371000;
const toRad = (d: number) => (d * Math.PI) / 180;

export interface Snap {
  segment: number;
  /** Straight-line distance from the position to the route. */
  distanceM: number;
  /** Distance travelled along the route to the snapped point. */
  alongM: number;
}

export function cumulativeDistances(coords: Coordinates[]): number[] {
  const out = [0];
  for (let i = 1; i < coords.length; i++) {
    out.push(out[i - 1] + haversineDistanceKm(coords[i - 1], coords[i]) * 1000);
  }
  return out;
}

// Closest point on segment a-b to p, using a local flat projection (fine at
// segment scale). Returns the fraction along the segment and the distance.
function projectOnSegment(p: Coordinates, a: Coordinates, b: Coordinates) {
  const kx = Math.cos(toRad(p.latitude)) * EARTH_RADIUS_M;
  const ky = EARTH_RADIUS_M;
  const ax = toRad(a.longitude - p.longitude) * kx;
  const ay = toRad(a.latitude - p.latitude) * ky;
  const bx = toRad(b.longitude - p.longitude) * kx;
  const by = toRad(b.latitude - p.latitude) * ky;
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
  return { t, distanceM: Math.hypot(ax + t * dx, ay + t * dy) };
}

/**
 * Snaps a position onto the route. Searches forward from `fromSegment` first
 * (so a route that doubles back doesn't snap to the wrong pass); falls back
 * to the whole route if nothing nearby is close.
 */
export function snapToRoute(
  p: Coordinates,
  coords: Coordinates[],
  cum: number[],
  fromSegment = 0,
  window = 300
): Snap {
  const search = (lo: number, hi: number): Snap => {
    let best: Snap = { segment: lo, distanceM: Infinity, alongM: 0 };
    for (let i = lo; i <= hi; i++) {
      const { t, distanceM } = projectOnSegment(p, coords[i], coords[i + 1]);
      if (distanceM < best.distanceM) {
        best = { segment: i, distanceM, alongM: cum[i] + t * (cum[i + 1] - cum[i]) };
      }
    }
    return best;
  };

  const last = coords.length - 2;
  if (last < 0) return { segment: 0, distanceM: 0, alongM: 0 };
  let best = search(Math.max(0, fromSegment - 3), Math.min(last, fromSegment + window));
  if (best.distanceM > 100) {
    const full = search(0, last);
    if (full.distanceM < best.distanceM) best = full;
  }
  return best;
}

/** Distance along the route at which each step's maneuver happens. */
export function stepPositions(steps: NavStep[], coords: Coordinates[], cum: number[]): number[] {
  let segment = 0;
  return steps.map((step) => {
    const snap = snapToRoute(step.location, coords, cum, segment, coords.length);
    segment = snap.segment;
    return snap.alongM;
  });
}

/** Distance along the route of the closest point to each given location. */
export function distancesAlongRoute(
  points: Coordinates[],
  coords: Coordinates[],
  cum: number[]
): number[] {
  return points.map((p) => snapToRoute(p, coords, cum, 0, coords.length).alongM);
}
