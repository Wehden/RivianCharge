import { Alert, Linking, Platform } from "react-native";
import { Coordinates } from "../types";

// Hands a destination (plus optional intermediate stops) off to the
// device's maps app for live turn-by-turn navigation. Only uses
// Linking.openURL - no canOpenURL, which would need extra per-platform
// app-visibility config. iOS opens Apple Maps; Android and web use Google
// Maps (the app if installed, otherwise the browser).

// Google Maps URLs accept at most 9 waypoints.
const MAX_WAYPOINTS = 9;

const fmt = (c: Coordinates) => `${c.latitude},${c.longitude}`;

export function buildDirectionsUrl(
  destination: Coordinates,
  waypoints: Coordinates[] = [],
  origin?: Coordinates
): string {
  const stops = waypoints.slice(0, MAX_WAYPOINTS);

  if (Platform.OS === "ios") {
    // Apple Maps chains stops with "+to:". Omitting saddr uses the
    // user's current location.
    const daddr = [...stops, destination].map(fmt).join("+to:");
    const saddr = origin ? `&saddr=${fmt(origin)}` : "";
    return `maps://?daddr=${daddr}${saddr}&dirflg=d`;
  }

  const params = [
    "api=1",
    `destination=${fmt(destination)}`,
    "travelmode=driving",
  ];
  if (origin) params.push(`origin=${fmt(origin)}`);
  if (stops.length > 0) params.push(`waypoints=${stops.map(fmt).join("%7C")}`);
  return `https://www.google.com/maps/dir/?${params.join("&")}`;
}

export async function openNavigation(
  destination: Coordinates,
  waypoints: Coordinates[] = [],
  origin?: Coordinates
): Promise<void> {
  try {
    await Linking.openURL(buildDirectionsUrl(destination, waypoints, origin));
  } catch {
    Alert.alert("Couldn't open maps", "No maps app was available to start navigation.");
  }
}
