import { ChargerStation, Connection } from "../types";
import { R2_DC_FAST_CONNECTOR_IDS } from "../constants/rivian";

export function getR2CompatibleConnections(station: ChargerStation): Connection[] {
  return station.connections.filter((c) =>
    R2_DC_FAST_CONNECTOR_IDS.includes(c.connectionTypeId)
  );
}

export function isR2DCFastCompatible(station: ChargerStation): boolean {
  return getR2CompatibleConnections(station).length > 0;
}

export function bestR2PowerKW(station: ChargerStation): number | null {
  const compatible = getR2CompatibleConnections(station);
  const powers = compatible.map((c) => c.powerKW).filter((p): p is number => p != null);
  if (powers.length === 0) return null;
  return Math.max(...powers);
}
