export interface Connection {
  id: number;
  connectionTypeId: number;
  connectionTypeTitle: string;
  powerKW: number | null;
  quantity: number | null;
  statusTypeId: number | null;
  statusTitle: string | null;
}

export interface ChargerStation {
  id: number;
  title: string;
  operatorTitle: string | null;
  addressLine1: string | null;
  town: string | null;
  stateOrProvince: string | null;
  postcode: string | null;
  latitude: number;
  longitude: number;
  distanceKm: number | null;
  numberOfPoints: number | null;
  usageCost: string | null;
  connections: Connection[];
}

export interface SightseeingSpot {
  pageId: number;
  title: string;
  latitude: number;
  longitude: number;
  distanceMeters: number;
  extract?: string;
  thumbnailUrl?: string;
  wikipediaUrl: string;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface GeocodeResult {
  latitude: number;
  longitude: number;
  label: string;
}

export interface FerrySegment {
  name: string;
  distanceKm: number;
  durationMin: number;
}

export interface NavLane {
  /** Directions painted on the lane, e.g. ["straight", "right"]. */
  indications: string[];
  /** Whether this lane leads to the next maneuver. */
  valid: boolean;
  /** For a valid multi-arrow lane, the arrow that is the route's direction. */
  validIndication?: string;
}

export interface NavStep {
  /** Human-readable maneuver, e.g. "Turn left onto Main St". */
  instruction: string;
  type: string;
  modifier?: string;
  /** Where the maneuver happens. */
  location: Coordinates;
  distanceM: number;
  durationS: number;
  /** Lanes at the maneuver intersection, when the map data has them. */
  lanes?: NavLane[];
}

export interface RouteInfo {
  coordinates: Coordinates[];
  steps: NavStep[];
  distanceKm: number;
  durationMin: number;
  ferrySegments: FerrySegment[];
  /** Posted limit in km/h for each route segment (null = unknown). Absent if the server gave none. */
  speedLimits?: (number | null)[];
}

/** What the trip summary screen shows after navigation ends (JSON-serializable). */
export interface TripSummaryData {
  destinationLabel?: string;
  /** True if the destination was reached; false if the user ended early. */
  arrived: boolean;
  endedAt: number;
  durationS: number;
  distanceM: number;
  maxSpeedKmh: number | null;
  /** Estimated battery % when navigation started and ended. */
  startPercent: number;
  endPercent: number;
  /** Estimated energy used driving (kWh); charging added at stops is not counted. */
  energyKWh: number;
  /** Planned charging stops the driver passed. */
  plannedStopsPassed: number;
}
