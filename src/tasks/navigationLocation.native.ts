import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";

// Location updates for turn-by-turn navigation. When the user grants
// "Always" location access this runs as a background task (an Android
// foreground service / iOS background location mode), so guidance keeps
// working with the screen off or another app in front. Otherwise - and in
// Expo Go, where background location isn't available - it falls back to
// ordinary foreground updates.
//
// TaskManager tasks must be defined at module scope so they exist when the
// OS wakes the app, which is why index.ts imports this file.

const TASK_NAME = "rivian-charge-navigation-location";

type Listener = (location: Location.LocationObject) => void;
const listeners = new Set<Listener>();

TaskManager.defineTask<{ locations: Location.LocationObject[] }>(TASK_NAME, async ({ data, error }) => {
  if (error || !data) return;
  for (const location of data.locations) {
    listeners.forEach((listener) => listener(location));
  }
});

export interface NavigationTracking {
  /** True when updates continue while the app is in the background. */
  isBackground: boolean;
  stop: () => Promise<void>;
}

const UPDATE_OPTIONS = {
  accuracy: Location.Accuracy.BestForNavigation,
  timeInterval: 1000,
  distanceInterval: 5,
};

export async function startNavigationTracking(onFix: Listener): Promise<NavigationTracking> {
  try {
    const { status } = await Location.requestBackgroundPermissionsAsync();
    if (status === "granted") {
      listeners.add(onFix);
      try {
        await Location.startLocationUpdatesAsync(TASK_NAME, {
          ...UPDATE_OPTIONS,
          activityType: Location.ActivityType.AutomotiveNavigation,
          pausesUpdatesAutomatically: false,
          showsBackgroundLocationIndicator: true,
          foregroundService: {
            notificationTitle: "Rivian.Charge navigation",
            notificationBody: "Guiding you to your destination",
            killServiceOnDestroy: true,
          },
        });
        return {
          isBackground: true,
          stop: async () => {
            listeners.delete(onFix);
            if (await Location.hasStartedLocationUpdatesAsync(TASK_NAME).catch(() => false)) {
              await Location.stopLocationUpdatesAsync(TASK_NAME).catch(() => {});
            }
          },
        };
      } catch {
        listeners.delete(onFix);
      }
    }
  } catch {
    // Fall through to foreground-only tracking.
  }

  const subscription = await Location.watchPositionAsync(UPDATE_OPTIONS, onFix);
  return { isBackground: false, stop: async () => subscription.remove() };
}
