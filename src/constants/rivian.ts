// Open Charge Map ConnectionTypeID values, confirmed against OCM's own
// reference data (openchargemap/ocm-app: src/assets/data/CoreReferenceData.json).
export const CONNECTOR_IDS = {
  CCS1: 32, // "CCS (Type 1)" - the R2's native DC fast charge port in North America
  NACS: 27, // "NACS / Tesla Supercharger" - usable via the Rivian NACS adapter
  J1772: 1, // "Type 1 (J1772)" - AC Level 2, usable via the CCS1 port
} as const;

// DC fast chargers the R2 can use natively (CCS1) or via Rivian's official
// NACS adapter. This is the primary compatibility filter for the app.
export const R2_DC_FAST_CONNECTOR_IDS: number[] = [CONNECTOR_IDS.CCS1, CONNECTOR_IDS.NACS];

// Also usable for AC destination/overnight charging via the CCS1 port.
export const R2_AC_CONNECTOR_IDS: number[] = [CONNECTOR_IDS.J1772];

export const R2_ALL_COMPATIBLE_CONNECTOR_IDS = [
  ...R2_DC_FAST_CONNECTOR_IDS,
  ...R2_AC_CONNECTOR_IDS,
];

export const CONNECTOR_LABELS: Record<number, string> = {
  [CONNECTOR_IDS.CCS1]: "CCS1",
  [CONNECTOR_IDS.NACS]: "NACS (adapter)",
  [CONNECTOR_IDS.J1772]: "J1772 (L2)",
};

// Rivian has not published final, locked R2 charging specs as of this
// writing. These are manufacturer-estimated figures for reference only -
// treat as approximate and update once Rivian confirms production specs.
export const R2_ESTIMATED_PEAK_DC_KW = {
  standardPack: 140,
  largePack: 180,
  maxPack: 220,
} as const;

// Below this, a DC "fast" charger is slow enough that it's not worth a
// road-trip stop for the R2 - useful as a default list/map filter threshold.
export const USEFUL_DC_FAST_MIN_KW = 50;
