import { useCallback } from "react";
import { Platform } from "react-native";
import { fetchChargersByIds } from "../api/openChargeMap";
import { useFavorites } from "../context/FavoritesContext";
import { scheduleFavoriteAlertNotification, useNotificationsSettings } from "../context/NotificationsContext";
import { describeConnectionStatus, summarizeConnectionStatus } from "../utils/chargerStatus";

/** Returns a function that re-fetches every favorited station and fires a
 * local notification for any whose connector status has changed since it
 * was last checked, then updates the cached favorite so the same change
 * isn't notified again. No-ops when the setting is off or unsupported
 * (web, or a native runtime without expo-notifications' native module).
 * Meant to be called when the Favorites screen gains focus. */
export function useFavoritesStatusCheck() {
  const { favorites, updateFavorite } = useFavorites();
  const { favoriteAlertsEnabled } = useNotificationsSettings();

  return useCallback(async () => {
    if (!favoriteAlertsEnabled || Platform.OS === "web" || favorites.length === 0) return;

    let fresh;
    try {
      fresh = await fetchChargersByIds(favorites.map((f) => f.id));
    } catch {
      // Silent - this is a background refresh, not a user-initiated fetch.
      return;
    }

    for (const station of fresh) {
      const cached = favorites.find((f) => f.id === station.id);
      if (!cached) continue;

      if (summarizeConnectionStatus(cached) !== summarizeConnectionStatus(station)) {
        await scheduleFavoriteAlertNotification(
          `${station.title} status changed`,
          describeConnectionStatus(station)
        );
      }
      updateFavorite(station);
    }
  }, [favorites, favoriteAlertsEnabled, updateFavorite]);
}
