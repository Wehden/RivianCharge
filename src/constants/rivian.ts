export type RivianModel = "r1t" | "r1s" | "r2";

export const RIVIAN_MODELS: RivianModel[] = ["r1t", "r1s", "r2"];

export const VEHICLE_LABELS: Record<RivianModel, string> = {
  r1t: "R1T",
  r1s: "R1S",
  r2: "R2",
};

// Open Charge Map ConnectionTypeID values, confirmed against OCM's own
// reference data (openchargemap/ocm-app: src/assets/data/CoreReferenceData.json).
export const CONNECTOR_IDS = {
  CCS1: 32, // "CCS (Type 1)"
  NACS: 27, // "NACS / Tesla Supercharger"
  J1772: 1, // "Type 1 (J1772)" - AC Level 2, usable via either DC port above
} as const;

// Rivian's charge-port strategy changed for the 2026 model year: R2 launches
// with a native NACS port (CCS1 usable via Rivian's Combo CCS1 adapter) -
// the reverse of pre-MY2026 R1T/R1S, which have a native CCS1 port (NACS
// usable via Rivian's NACS adapter). Rivian has also said MY2026 R1T/R1S
// switch to native NACS too, but this app doesn't ask for model year, so
// R1T/R1S here assume the common pre-2026 CCS1-native configuration.
export const NATIVE_CONNECTOR_ID: Record<RivianModel, number> = {
  r1t: CONNECTOR_IDS.CCS1,
  r1s: CONNECTOR_IDS.CCS1,
  r2: CONNECTOR_IDS.NACS,
};

// DC fast chargers every current/announced Rivian model can use, one way or
// the other: CCS1 and NACS are both usable on every model - natively on
// one, via Rivian's official adapter on the other - so this filter doesn't
// need to vary by model. This is the primary compatibility filter for the app.
export const RIVIAN_DC_FAST_CONNECTOR_IDS: number[] = [CONNECTOR_IDS.CCS1, CONNECTOR_IDS.NACS];

// Also usable for AC destination/overnight charging via the CCS1 port.
export const RIVIAN_AC_CONNECTOR_IDS: number[] = [CONNECTOR_IDS.J1772];

export const RIVIAN_ALL_COMPATIBLE_CONNECTOR_IDS = [
  ...RIVIAN_DC_FAST_CONNECTOR_IDS,
  ...RIVIAN_AC_CONNECTOR_IDS,
];

// Not vehicle-specific (whether a connector needs an adapter depends on
// which model - see NATIVE_CONNECTOR_ID), so these stay adapter-agnostic.
export const CONNECTOR_LABELS: Record<number, string> = {
  [CONNECTOR_IDS.CCS1]: "CCS1",
  [CONNECTOR_IDS.NACS]: "NACS",
  [CONNECTOR_IDS.J1772]: "J1772 (L2)",
};

// Connector types exposed in the adapter-type filter UI, with a short label
// that fits a filter chip (CONNECTOR_LABELS' versions are more verbose,
// meant for the connector badges on a charger's detail screen).
export const FILTERABLE_CONNECTOR_TYPES: { id: number; label: string }[] = [
  { id: CONNECTOR_IDS.CCS1, label: "CCS1" },
  { id: CONNECTOR_IDS.NACS, label: "NACS" },
  { id: CONNECTOR_IDS.J1772, label: "L2" },
];

// Manufacturer-published (R1T/R1S) or manufacturer-estimated (R2, not yet
// in production) peak DC fast charge rates by pack size. Treat as
// approximate - Rivian has revised these across model years, and R2's are
// not locked yet. Update once current spec sheets are confirmed.
export const RIVIAN_ESTIMATED_PEAK_DC_KW: Record<
  RivianModel,
  { standardPack?: number; largePack?: number; maxPack: number }
> = {
  r1t: { standardPack: 170, largePack: 210, maxPack: 220 },
  r1s: { standardPack: 170, largePack: 210, maxPack: 220 },
  r2: { standardPack: 140, largePack: 180, maxPack: 220 },
};

// Below this, a DC "fast" charger is slow enough that it's not worth a
// road-trip stop - useful as a default list/map filter threshold.
export const USEFUL_DC_FAST_MIN_KW = 50;
