import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Platform } from "react-native";

const STORAGE_KEY = "rivian-charge:favorite-alerts-enabled";
export const FAVORITE_ALERTS_CHANNEL_ID = "favorite-alerts";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

interface NotificationsContextValue {
  favoriteAlertsEnabled: boolean;
  /** Requests permission (if turning on) and persists the setting. Returns
   * whether the requested state was actually applied - false means
   * permission was denied. */
  setFavoriteAlertsEnabled: (enabled: boolean) => Promise<boolean>;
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

  useEffect(() => {
    if (Platform.OS !== "android") return;
    Notifications.setNotificationChannelAsync(FAVORITE_ALERTS_CHANNEL_ID, {
      name: "Favorite charger alerts",
      importance: Notifications.AndroidImportance.DEFAULT,
    }).catch(() => {});
  }, []);

  const setFavoriteAlertsEnabled = useCallback(async (enabled: boolean): Promise<boolean> => {
    // expo-notifications doesn't support scheduled/local notifications on
    // web - keep the setting off there rather than claim it works.
    if (enabled && Platform.OS === "web") {
      return false;
    }

    if (enabled) {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== "granted") {
        setEnabledState(false);
        AsyncStorage.setItem(STORAGE_KEY, "false").catch(() => {});
        return false;
      }
    }

    setEnabledState(enabled);
    AsyncStorage.setItem(STORAGE_KEY, String(enabled)).catch(() => {});
    return true;
  }, []);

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
