import * as Location from "expo-location";

// Web has no background tasks; just watch the position while the page is open.
export interface NavigationTracking {
  isBackground: boolean;
  stop: () => Promise<void>;
}

export async function startNavigationTracking(
  onFix: (location: Location.LocationObject) => void
): Promise<NavigationTracking> {
  const subscription = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 5 },
    onFix
  );
  return { isBackground: false, stop: async () => subscription.remove() };
}
