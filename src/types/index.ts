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

export interface RouteInfo {
  coordinates: Coordinates[];
  distanceKm: number;
  durationMin: number;
  ferrySegments: FerrySegment[];
}
