import { ThemeColors } from "../constants/theme";
import { LeafletMarkerData } from "../components/LeafletMap";
import { PlacedStop } from "../hooks/useTripChargePlan";
import { Coordinates } from "../types";
import { isRivianDCFastCompatible } from "./chargerCompat";

/**
 * Map markers for a trip's charging stops: planned charges get a larger
 * bolt pin with a "-> target%" badge, unplanned stops stay small, and the
 * destination shows the estimated arrival time and battery.
 */
export function buildPlanMarkers(
  placed: PlacedStop[],
  destination: Coordinates,
  destinationPercent: number,
  colors: ThemeColors,
  /** Estimated arrival clock time at the destination, e.g. "4:10 PM". */
  arrivalTime?: string | null
): LeafletMarkerData[] {
  const stops: LeafletMarkerData[] = placed.map((p) => {
    const arrival =
      p.arrivalPercent < 0 ? "Can't reach on current battery" : `Arrive ~${Math.round(p.arrivalPercent)}%`;
    const planned = p.plannedTarget != null;
    return {
      id: `stop-${p.station.id}`,
      latitude: p.station.latitude,
      longitude: p.station.longitude,
      color: planned
        ? colors.accentBlue
        : isRivianDCFastCompatible(p.station)
          ? colors.success
          : colors.textMuted,
      title: p.station.title,
      subtitle: planned
        ? `${arrival} · charging to ${p.plannedTarget}% (~${Math.round(p.chargeMin)} min)`
        : arrival,
      emphasis: planned,
      badge: planned ? `→ ${p.plannedTarget}%` : undefined,
    };
  });
  const pct = destinationPercent < 0 ? 0 : Math.round(destinationPercent);
  return [
    ...stops,
    {
      id: "destination",
      latitude: destination.latitude,
      longitude: destination.longitude,
      color: colors.danger,
      title: "Destination",
      subtitle:
        (arrivalTime ? `Arrive ${arrivalTime}` : "Arrive") +
        (destinationPercent < 0 ? " · may not reach on current battery" : ` with ~${pct}%`),
      badge: arrivalTime ? `${arrivalTime} · ${pct}%` : `${pct}%`,
    },
  ];
}
