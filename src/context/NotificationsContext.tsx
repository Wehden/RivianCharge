import AsyncStorage from "@react-native-async-storage/async-storage";
import type * as ExpoNotifications from "expo-notifications";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Platform } from "react-native";

const STORAGE_KEY = "rivian-charge:favorite-alerts-enabled";
const FAVORITE_ALERTS_CHANNEL_ID = "favorite-alerts";

export type FavoriteAlertsToggleResult = "enabled" | "disabled" | "unavailable" | "permission-denied";

// expo-notifications' native module has been stripped out of Expo Go on
// Android since SDK 53 - even unrelated calls into it (like setting up a
// notification channel) throw immediately, and a plain top-level
// `import * as Notifications from "expo-notifications"` throws the moment
// the app starts, crashing the whole app before any screen renders. It's
// only ever loaded with a dynamic import, and only once the user actually
// turns this setting on, so that failure degrades this one feature to
// "unavailable" instead of taking down the app. See README.
let modulePromise: Promise<typeof ExpoNotifications | null> | null = null;
function loadNotifications(): Promise<typeof ExpoNotifications | null> {
  if (!modulePromise) {
    modulePromise = import("expo-notifications")
      .then((mod) => {
        mod.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: false,
            shouldSetBadge: false,
          }),
        });
        return mod;
      })
      .catch(() => null);
  }
  return modulePromise;
}

/** Best-effort - silently does nothing if notifications aren't available
 * or set up (e.g. permission was never granted). */
export async function scheduleFavoriteAlertNotification(title: string, body: string): Promise<void> {
  const mod = await loadNotifications();
  if (!mod) return;
  try {
    if (Platform.OS === "android") {
      await mod.setNotificationChannelAsync(FAVORITE_ALERTS_CHANNEL_ID, {
        name: "Favorite charger alerts",
        importance: mod.AndroidImportance.DEFAULT,
      });
    }
    await mod.scheduleNotificationAsync({
      content: { title, body },
      trigger: Platform.OS === "android" ? ({ channelId: FAVORITE_ALERTS_CHANNEL_ID } as any) : null,
    });
  } catch {
    // Ignore - this is a background refresh, not a user-initiated action.
  }
}

interface NotificationsContextValue {
  favoriteAlertsEnabled: boolean;
  /** Requests permission (if turning on) and persists the setting.
   * "unavailable" covers both the web preview and native runtimes where
   * expo-notifications' native module isn't present (notably Expo Go on
   * Android, SDK 53+). */
  setFavoriteAlertsEnabled: (enabled: boolean) => Promise<FavoriteAlertsToggleResult>;
  isLoaded: boolean;
}

const NotificationsContext = createContext<NotificationsContextValue | undefined>(undefined);

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const [favoriteAlertsEnabled, setEnabledState] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => setEnabledState(raw === "true"))
      .catch(() => {})
      .finally(() => setIsLoaded(true));
  }, []);

  const setFavoriteAlertsEnabled = useCallback(
    async (enabled: boolean): Promise<FavoriteAlertsToggleResult> => {
      if (!enabled) {
        setEnabledState(false);
        AsyncStorage.setItem(STORAGE_KEY, "false").catch(() => {});
        return "disabled";
      }

      if (Platform.OS === "web") return "unavailable";

      const mod = await loadNotifications();
      if (!mod) return "unavailable";

      try {
        const { status } = await mod.requestPermissionsAsync();
        if (status !== "granted") {
          setEnabledState(false);
          AsyncStorage.setItem(STORAGE_KEY, "false").catch(() => {});
          return "permission-denied";
        }
      } catch {
        return "unavailable";
      }

      setEnabledState(true);
      AsyncStorage.setItem(STORAGE_KEY, "true").catch(() => {});
      return "enabled";
    },
    []
  );

  return (
    <NotificationsContext.Provider value={{ favoriteAlertsEnabled, setFavoriteAlertsEnabled, isLoaded }}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotificationsSettings(): NotificationsContextValue {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error("useNotificationsSettings must be used within a NotificationsProvider");
  return ctx;
}
