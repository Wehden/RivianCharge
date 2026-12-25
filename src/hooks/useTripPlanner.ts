import { useCallback, useState } from "react";
import { fetchRoutes, geocodeLocation } from "../api/routing";
import { fetchChargingStopsAlongRoute } from "../api/tripStops";
import { fetchNearbySightseeing } from "../api/wikipedia";
import { ChargerStation, Coordinates, RouteInfo, SightseeingSpot } from "../types";
import { useCurrentLocation } from "./useCurrentLocation";

export interface TripPlan {
  routes: RouteInfo[];
  selectedRouteIndex: number;
  sampleCenters: Coordinates[];
  stops: ChargerStation[];
  sightseeing: SightseeingSpot[];
}

// Stops/sightseeing are computed per-route (samples walk that route's own
// polyline), so this runs again whenever the selected route changes -
// not just once at plan time.
async function computeStopsAndSightseeing(route: RouteInfo) {
  const { sampleCenters, stops } = await fetchChargingStopsAlongRoute(route);

  const sightseeingResults = await Promise.all(
    sampleCenters.map((center) =>
      fetchNearbySightseeing({ center, radiusMeters: 8000, limit: 6 }).catch(
        () => [] as SightseeingSpot[]
      )
    )
  );
  const spotsById = new Map<number, SightseeingSpot>();
  sightseeingResults.flat().forEach((spot) => spotsById.set(spot.pageId, spot));

  return { sampleCenters, stops, sightseeing: Array.from(spotsById.values()) };
}

export function useTripPlanner() {
  const { coords: currentCoords } = useCurrentLocation();
  const [fromText, setFromText] = useState("");
  const [toText, setToText] = useState("");
  const [isPlanning, setIsPlanning] = useState(false);
  const [isSwitchingRoute, setIsSwitchingRoute] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<TripPlan | null>(null);

  const planTrip = useCallback(async () => {
    setIsPlanning(true);
    setError(null);
    try {
      let origin: Coordinates;
      if (fromText.trim()) {
        const geocoded = await geocodeLocation(fromText.trim());
        if (!geocoded) throw new Error(`Couldn't find "${fromText.trim()}".`);
        origin = geocoded;
      } else if (currentCoords) {
        origin = currentCoords;
      } else {
        throw new Error("Enter a starting location, or allow location access.");
      }

      if (!toText.trim()) throw new Error("Enter a destination.");
      const destination = await geocodeLocation(toText.trim());
      if (!destination) throw new Error(`Couldn't find "${toText.trim()}".`);

      const routes = await fetchRoutes(origin, destination);
      const computed = await computeStopsAndSightseeing(routes[0]);

      setPlan({ routes, selectedRouteIndex: 0, ...computed });
    } catch (err) {
      setPlan(null);
      setError(err instanceof Error ? err.message : "Couldn't plan that route.");
    } finally {
      setIsPlanning(false);
    }
  }, [fromText, toText, currentCoords]);

  const selectRoute = useCallback(
    async (index: number) => {
      if (!plan || index === plan.selectedRouteIndex || !plan.routes[index]) return;

      setIsSwitchingRoute(true);
      setError(null);
      try {
        const computed = await computeStopsAndSightseeing(plan.routes[index]);
        setPlan((current) =>
          current ? { ...current, selectedRouteIndex: index, ...computed } : current
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't load that route.");
      } finally {
        setIsSwitchingRoute(false);
      }
    },
    [plan]
  );

  return {
    fromText,
    setFromText,
    toText,
    setToText,
    isPlanning,
    isSwitchingRoute,
    error,
    plan,
    planTrip,
    selectRoute,
  };
}
