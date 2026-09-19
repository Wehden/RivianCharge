import { ChargerStation, Connection, Coordinates } from "../types";
import { CONNECTOR_LABELS } from "../constants/rivian";

const BASE_URL = "https://api.openchargemap.io/v3";

// Required: OCM now rejects anonymous requests with a 403. Get a free key
// from https://openchargemap.org/site/develop/api and set it in a .env
// file as EXPO_PUBLIC_OCM_API_KEY (see README).
const API_KEY = process.env.EXPO_PUBLIC_OCM_API_KEY;

interface FetchChargersOptions {
  center: Coordinates;
  distanceKm?: number;
  connectionTypeIds?: number[];
  minPowerKW?: number;
  maxResults?: number;
}

// Raw shapes below mirror OCM's ExtendedPOIDetails (see
// openchargemap/ocm-app: src/app/model/CoreDataModel.ts), requested with
// compact=false so nested reference titles (connection type, operator,
// status) are included inline.
interface RawConnection {
  ID: number;
  ConnectionTypeID: number;
  ConnectionType?: { Title: string } | null;
  PowerKW: number | null;
  Quantity: number | null;
  StatusTypeID: number | null;
  StatusType?: { Title: string } | null;
}

interface RawPOI {
  ID: number;
  OperatorInfo?: { Title: string } | null;
  UsageCost: string | null;
  NumberOfPoints: number | null;
  AddressInfo: {
    Title: string;
    AddressLine1: string | null;
    Town: string | null;
    StateOrProvince: string | null;
    Postcode: string | null;
    Latitude: number;
    Longitude: number;
    Distance: number | null;
  };
  Connections: RawConnection[] | null;
}

function mapConnection(raw: RawConnection): Connection {
  return {
    id: raw.ID,
    connectionTypeId: raw.ConnectionTypeID,
    connectionTypeTitle:
      raw.ConnectionType?.Title ?? CONNECTOR_LABELS[raw.ConnectionTypeID] ?? "Unknown",
    powerKW: raw.PowerKW,
    quantity: raw.Quantity,
    statusTypeId: raw.StatusTypeID,
    statusTitle: raw.StatusType?.Title ?? null,
  };
}

function mapStation(raw: RawPOI): ChargerStation {
  return {
    id: raw.ID,
    title: raw.AddressInfo.Title,
    operatorTitle: raw.OperatorInfo?.Title ?? null,
    addressLine1: raw.AddressInfo.AddressLine1,
    town: raw.AddressInfo.Town,
    stateOrProvince: raw.AddressInfo.StateOrProvince,
    postcode: raw.AddressInfo.Postcode,
    latitude: raw.AddressInfo.Latitude,
    longitude: raw.AddressInfo.Longitude,
    distanceKm: raw.AddressInfo.Distance,
    numberOfPoints: raw.NumberOfPoints,
    usageCost: raw.UsageCost,
    connections: (raw.Connections ?? []).map(mapConnection),
  };
}

export async function fetchNearbyChargers({
  center,
  distanceKm = 40,
  connectionTypeIds,
  minPowerKW,
  maxResults = 200,
}: FetchChargersOptions): Promise<ChargerStation[]> {
  const params = new URLSearchParams({
    output: "json",
    latitude: String(center.latitude),
    longitude: String(center.longitude),
    distance: String(distanceKm),
    distanceunit: "KM",
    maxresults: String(maxResults),
    compact: "false",
    verbose: "false",
  });

  if (connectionTypeIds && connectionTypeIds.length > 0) {
    params.set("connectiontypeid", connectionTypeIds.join(","));
  }
  if (minPowerKW) {
    params.set("minpowerkw", String(minPowerKW));
  }

  const headers: Record<string, string> = {};
  if (API_KEY) {
    headers["X-API-Key"] = API_KEY;
  }

  const response = await fetch(`${BASE_URL}/poi/?${params.toString()}`, { headers });

  if (response.status === 401 || response.status === 403) {
    throw new Error(
      "Open Charge Map needs an API key. Set EXPO_PUBLIC_OCM_API_KEY in a .env file (see README)."
    );
  }
  if (!response.ok) {
    throw new Error(`Open Charge Map request failed (${response.status})`);
  }

  const raw: RawPOI[] = await response.json();
  return raw.map(mapStation);
}

// Used to refresh known stations (e.g. favorites) by ID, to check for
// status changes without re-searching a location.
export async function fetchChargersByIds(ids: number[]): Promise<ChargerStation[]> {
  if (ids.length === 0) return [];

  const params = new URLSearchParams({
    output: "json",
    chargepointid: ids.join(","),
    compact: "false",
    verbose: "false",
  });

  const headers: Record<string, string> = {};
  if (API_KEY) {
    headers["X-API-Key"] = API_KEY;
  }

  const response = await fetch(`${BASE_URL}/poi/?${params.toString()}`, { headers });

  if (response.status === 401 || response.status === 403) {
    throw new Error(
      "Open Charge Map needs an API key. Set EXPO_PUBLIC_OCM_API_KEY in a .env file (see README)."
    );
  }
  if (!response.ok) {
    throw new Error(`Open Charge Map request failed (${response.status})`);
  }

  const raw: RawPOI[] = await response.json();
  return raw.map(mapStation);
}
