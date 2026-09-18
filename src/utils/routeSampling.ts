import { Coordinates } from "../types";
import { haversineDistanceKm } from "./distance";

// Walks a route polyline and picks out points roughly `intervalKm` apart -
// used as search centers for chargers/sightseeing along a route, since
// querying every one of a route's (often thousands of) points would be
// wasteful. Always includes the route's start and end points.
export function sampleRouteAtInterval(
  coordinates: Coordinates[],
  intervalKm: number
): Coordinates[] {
  if (coordinates.length === 0) return [];
  if (coordinates.length === 1) return [coordinates[0]];

  const samples: Coordinates[] = [coordinates[0]];
  let distanceSinceLastSample = 0;

  for (let i = 1; i < coordinates.length; i++) {
    distanceSinceLastSample += haversineDistanceKm(coordinates[i - 1], coordinates[i]);
    if (distanceSinceLastSample >= intervalKm) {
      samples.push(coordinates[i]);
      distanceSinceLastSample = 0;
    }
  }

  const last = coordinates[coordinates.length - 1];
  const lastSample = samples[samples.length - 1];
  if (lastSample !== last && haversineDistanceKm(lastSample, last) > 1) {
    samples.push(last);
  }

  return samples;
}

// Aims for roughly `targetSampleCount` search points regardless of trip
// length, within [minIntervalKm, maxIntervalKm], so a short trip doesn't
// over-query and a long one doesn't under-sample.
export function pickSampleIntervalKm(
  totalDistanceKm: number,
  targetSampleCount = 8,
  minIntervalKm = 40,
  maxIntervalKm = 150
): number {
  const raw = totalDistanceKm / targetSampleCount;
  return Math.min(maxIntervalKm, Math.max(minIntervalKm, raw));
}
