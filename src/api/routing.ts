import { parseLanes } from "../utils/lanes";
import { parseMaxspeed } from "../utils/speedLimit";
import { Coordinates, FerrySegment, GeocodeResult, NavStep, RouteInfo } from "../types";
import { buildInstruction } from "../utils/instructions";

// Both of these hit OpenStreetMap's shared public demo servers, which are
// fine for light/personal use but explicitly not meant for production
// traffic (rate limits apply, no uptime guarantee). Swap in a self-hosted
// or paid instance before shipping this to real users - see README.
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const PUBLIC_OSRM_URL = "https://router.project-osrm.org/route/v1/driving";
// Optional self-hosted OSRM (e.g. http://host:5000/route/v1/driving). The
// public demo server rejects `annotations=maxspeed` outright, so posted speed
// limits are only requested when a custom server is configured.
const CUSTOM_OSRM_URL = process.env.EXPO_PUBLIC_OSRM_URL;
const OSRM_URL = CUSTOM_OSRM_URL || PUBLIC_OSRM_URL;
const SUPPORTS_MAXSPEED = !!CUSTOM_OSRM_URL;

// Nominatim's usage policy wants a User-Agent identifying the app. Browsers
// silently drop this header on `fetch` (send Referer instead, which also
// satisfies the policy), but native platforms honor it.
const USER_AGENT = "RivianChargeApp/1.0 (https://github.com/Wehden/Rivian.Charge)";

export async function geocodeLocation(query: string): Promise<GeocodeResult | null> {
  const params = new URLSearchParams({
    q: query,
    format: "jsonv2",
    limit: "1",
  });

  const response = await fetch(`${NOMINATIM_URL}?${params.toString()}`, {
    headers: { "User-Agent": USER_AGENT },
  });
  if (!response.ok) {
    throw new Error(`Location search failed (${response.status})`);
  }

  const results: { lat: string; lon: string; display_name: string }[] = await response.json();
  if (results.length === 0) return null;

  const [first] = results;
  return {
    latitude: parseFloat(first.lat),
    longitude: parseFloat(first.lon),
    label: first.display_name,
  };
}

// Returns every route OSRM offers between two points, cheapest/fastest
// first. Usually just one - alternatives only come back when a genuinely
// different, comparable path exists (confirmed: multiple for SF-LA, just
// one for most shorter/simpler trips), so callers should handle both.
export async function fetchRoutes(
  origin: Coordinates,
  destination: Coordinates
): Promise<RouteInfo[]> {
  const coordsPath = `${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}`;
  const params = new URLSearchParams({
    overview: "full",
    geometries: "geojson",
    // Needed to detect ferry legs (OSRM marks them with step.mode "ferry") -
    // see README for a caveat about some ferry crossings missing from the
    // free routing data this app uses.
    steps: "true",
    alternatives: "true",
  });
  // Posted speed limits, per route segment, for the navigation sign.
  if (SUPPORTS_MAXSPEED) params.set("annotations", "maxspeed");

  const response = await fetch(`${OSRM_URL}/${coordsPath}?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`Route request failed (${response.status})`);
  }

  const json = await response.json();
  if (json.code !== "Ok" || !json.routes?.length) {
    throw new Error("No route found between those locations.");
  }

  return json.routes.map((route: any) => {
    const coordinates: Coordinates[] = route.geometry.coordinates.map(
      ([lon, lat]: [number, number]) => ({ latitude: lat, longitude: lon })
    );

    const ferrySegments: FerrySegment[] = (route.legs ?? [])
      .flatMap((leg: any) => leg.steps ?? [])
      .filter((step: any) => step.mode === "ferry")
      .map((step: any) => ({
        name: step.name || "Ferry",
        distanceKm: step.distance / 1000,
        durationMin: step.duration / 60,
      }));

    const steps: NavStep[] = (route.legs ?? [])
      .flatMap((leg: any) => leg.steps ?? [])
      .map((step: any) => ({
        instruction: buildInstruction(step),
        type: step.maneuver?.type ?? "continue",
        modifier: step.maneuver?.modifier,
        location: {
          latitude: step.maneuver.location[1],
          longitude: step.maneuver.location[0],
        },
        distanceM: step.distance,
        durationS: step.duration,
        lanes: parseLanes(step.intersections?.[0]?.lanes),
      }));

    // One entry per route segment. Only trusted if it lines up with the
    // geometry; otherwise a mismatch would show the wrong limit.
    const limits = (route.legs ?? []).flatMap((leg: any) =>
      parseMaxspeed(leg.annotation?.maxspeed)
    );
    const speedLimits =
      limits.length === coordinates.length - 1 && limits.some((v: number | null) => v != null)
        ? limits
        : undefined;

    return {
      coordinates,
      steps,
      speedLimits,
      distanceKm: route.distance / 1000,
      durationMin: route.duration / 60,
      ferrySegments,
    };
  });
}
