import { ChargerStation, Connection } from "../types";
import { RIVIAN_DC_FAST_CONNECTOR_IDS } from "../constants/rivian";

export function getRivianCompatibleConnections(station: ChargerStation): Connection[] {
  return station.connections.filter((c) =>
    RIVIAN_DC_FAST_CONNECTOR_IDS.includes(c.connectionTypeId)
  );
}

export function isRivianDCFastCompatible(station: ChargerStation): boolean {
  return getRivianCompatibleConnections(station).length > 0;
}

export function bestRivianPowerKW(station: ChargerStation): number | null {
  const compatible = getRivianCompatibleConnections(station);
  const powers = compatible.map((c) => c.powerKW).filter((p): p is number => p != null);
  if (powers.length === 0) return null;
  return Math.max(...powers);
}
