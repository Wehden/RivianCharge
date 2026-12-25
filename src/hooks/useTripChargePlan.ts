import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useMemo } from "react";
import { RIVIAN_ESTIMATED_PEAK_DC_KW } from "../constants/rivian";
import { useBattery } from "../context/BatteryContext";
import { useVehicle } from "../context/VehicleContext";
import { ChargerStation, Coordinates, RouteInfo } from "../types";
import { bestRivianPowerKW } from "../utils/chargerCompat";
import { cumulativeDistances, distancesAlongRoute } from "../utils/routeProgress";
import { simulateTrip } from "../utils/tripEnergy";
import { useChargePlan } from "./useChargePlan";

const NO_DESTINATION: Coordinates = { latitude: 0, longitude: 0 };

export interface PlacedStop {
  station: ChargerStation;
  /** Distance from the start of the route. */
  distanceM: number;
  arrivalPercent: number;
  chargeMin: number;
  /** Target battery % if a charge is planned here. */
  plannedTarget: number | null;
}

/**
 * The charging plan for a planned trip, shared with in-app navigation
 * (same saved plan, keyed by the trip's destination). Simulates the whole
 * route from the user's saved battery level.
 */
export function useTripChargePlan(route: RouteInfo | null, stops: ChargerStation[]) {
  const destination = route
    ? route.coordinates[route.coordinates.length - 1]
    : NO_DESTINATION;
  const plan = useChargePlan(destination);
  const { vehicle } = useVehicle();
  const { percent, setPercent, packKWh, kWhPerKm } = useBattery();

  // Navigation may have changed the plan while this screen was in the background.
  const { reload } = plan;
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  const ordered = useMemo(() => {
    if (!route) return [];
    const cum = cumulativeDistances(route.coordinates);
    const along = distancesAlongRoute(
      stops.map((s) => ({ latitude: s.latitude, longitude: s.longitude })),
      route.coordinates,
      cum
    );
    return stops
      .map((station, i) => ({ station, distanceM: along[i] }))
      .sort((a, b) => a.distanceM - b.distanceM);
  }, [route, stops]);

  const peakKW =
    RIVIAN_ESTIMATED_PEAK_DC_KW[vehicle].largePack ?? RIVIAN_ESTIMATED_PEAK_DC_KW[vehicle].maxPack;
  const totalM = route ? route.distanceKm * 1000 : 0;

  const sim = useMemo(
    () =>
      simulateTrip({
        startPercent: percent,
        kWhPerKm,
        packKWh,
        vehiclePeakKW: peakKW,
        stops: ordered.map((s) => ({
          id: s.station.id,
          distanceM: s.distanceM,
          powerKW: bestRivianPowerKW(s.station),
        })),
        remainingM: totalM,
        plannedTargets: plan.plannedTargets,
      }),
    [percent, kWhPerKm, packKWh, peakKW, ordered, totalM, plan.plannedTargets]
  );

  const placed: PlacedStop[] = ordered.map((s, i) => ({
    station: s.station,
    distanceM: s.distanceM,
    arrivalPercent: sim.stops[i].arrivalPercent,
    chargeMin: sim.stops[i].chargeMin,
    plannedTarget: plan.plannedTargets[s.station.id] ?? null,
  }));
  const plannedCount = placed.filter((s) => s.plannedTarget != null).length;

  return {
    placed,
    plannedCount,
    startPercent: percent,
    setStartPercent: setPercent,
    destinationPercent: sim.destinationPercent,
    totalChargeMin: sim.totalChargeMin,
    driveMin: route?.durationMin ?? 0,
    chargeTarget: plan.chargeTarget,
    togglePlanned: plan.togglePlanned,
    changeChargeTarget: plan.changeChargeTarget,
  };
}

export type TripChargePlan = ReturnType<typeof useTripChargePlan>;
