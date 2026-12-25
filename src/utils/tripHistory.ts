import AsyncStorage from "@react-native-async-storage/async-storage";
import { TripSummaryData } from "../types";

const STORAGE_KEY = "rivian-charge:trip-history";
/** Oldest trips drop off past this, so storage can't grow forever. */
export const MAX_TRIPS = 100;

/** A trip is identified by when it ended. */
export const tripId = (trip: TripSummaryData) => String(trip.endedAt);

function isTrip(value: any): value is TripSummaryData {
  return (
    value != null &&
    typeof value.endedAt === "number" &&
    typeof value.durationS === "number" &&
    typeof value.distanceM === "number" &&
    typeof value.startPercent === "number" &&
    typeof value.endPercent === "number" &&
    typeof value.energyKWh === "number"
  );
}

/** Saved trips, newest first. Corrupt storage reads as empty. */
export async function loadTrips(): Promise<TripSummaryData[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isTrip).sort((a, b) => b.endedAt - a.endedAt);
  } catch {
    return [];
  }
}

async function write(trips: TripSummaryData[]) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(trips));
}

export async function addTrip(trip: TripSummaryData): Promise<void> {
  const existing = await loadTrips();
  const next = [trip, ...existing.filter((t) => tripId(t) !== tripId(trip))].slice(0, MAX_TRIPS);
  await write(next);
}

export async function deleteTrip(id: string): Promise<TripSummaryData[]> {
  const next = (await loadTrips()).filter((t) => tripId(t) !== id);
  await write(next);
  return next;
}

export async function clearTrips(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}
