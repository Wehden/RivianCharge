import { RIVIAN_DC_FAST_CONNECTOR_IDS, USEFUL_DC_FAST_MIN_KW } from "../constants/rivian";
import { bestRivianPowerKW, isRivianDCFastCompatible } from "../utils/chargerCompat";
import { haversineDistanceKm } from "../utils/distance";
import { pickSampleIntervalKm, sampleRouteAtInterval } from "../utils/routeSampling";
import { ChargerStation, Coordinates, RouteInfo } from "../types";
import { fetchNearbyChargers } from "./openChargeMap";

const MAX_STOPS_PER_SAMPLE = 4;

function nearestSampleIndex(point: Coordinates, samples: Coordinates[]): number {
  let bestIndex = 0;
  let bestDistance = Infinity;
  samples.forEach((sample, index) => {
    const distance = haversineDistanceKm(point, sample);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = index;
    }
  });
  return bestIndex;
}

/**
 * Finds Rivian-compatible DC fast chargers along a route, ordered along it.
 * Also returns the sample points it searched around (reused for sightseeing).
 */
export async function fetchChargingStopsAlongRoute(route: RouteInfo) {
  const intervalKm = pickSampleIntervalKm(route.distanceKm);
  const sampleCenters = sampleRouteAtInterval(route.coordinates, intervalKm);
  const searchRadiusKm = Math.min(intervalKm * 0.6, 40);

  // Cap to the strongest few chargers per sample point rather than every
  // charger in range - a dense city near the route can otherwise return
  // 100+ stations, which is noise for a road-trip stop list.
  const chargerResults = await Promise.all(
    sampleCenters.map((center) =>
      fetchNearbyChargers({
        center,
        distanceKm: searchRadiusKm,
        connectionTypeIds: RIVIAN_DC_FAST_CONNECTOR_IDS,
        minPowerKW: USEFUL_DC_FAST_MIN_KW,
        maxResults: 25,
      })
        .then((stations) =>
          stations
            .filter(isRivianDCFastCompatible)
            .sort((a, b) => (bestRivianPowerKW(b) ?? 0) - (bestRivianPowerKW(a) ?? 0))
            .slice(0, MAX_STOPS_PER_SAMPLE)
        )
        .catch(() => [] as ChargerStation[])
    )
  );
  const stopsById = new Map<number, ChargerStation>();
  chargerResults.flat().forEach((station) => stopsById.set(station.id, station));
  const stops = Array.from(stopsById.values()).sort(
    (a, b) =>
      nearestSampleIndex({ latitude: a.latitude, longitude: a.longitude }, sampleCenters) -
      nearestSampleIndex({ latitude: b.latitude, longitude: b.longitude }, sampleCenters)
  );

  return { sampleCenters, stops };
}
