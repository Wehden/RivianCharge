import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { ChargerStation } from "../types";

const STORAGE_KEY = "rivian-charge:favorites";

interface FavoritesContextValue {
  favorites: ChargerStation[];
  isFavorite: (id: number) => boolean;
  toggleFavorite: (station: ChargerStation) => void;
  /** Replaces a favorited station's cached data in place (e.g. after
   * re-fetching it to check for status changes), without changing
   * favorite membership. */
  updateFavorite: (station: ChargerStation) => void;
  isLoaded: boolean;
}

const FavoritesContext = createContext<FavoritesContextValue | undefined>(undefined);

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [favorites, setFavorites] = useState<ChargerStation[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setFavorites(JSON.parse(raw));
      })
      .catch(() => {
        // Ignore corrupt/missing storage - start with an empty list.
      })
      .finally(() => setIsLoaded(true));
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(favorites)).catch(() => {});
  }, [favorites, isLoaded]);

  const isFavorite = useCallback(
    (id: number) => favorites.some((f) => f.id === id),
    [favorites]
  );

  const toggleFavorite = useCallback((station: ChargerStation) => {
    setFavorites((prev) =>
      prev.some((f) => f.id === station.id)
        ? prev.filter((f) => f.id !== station.id)
        : [...prev, station]
    );
  }, []);

  const updateFavorite = useCallback((station: ChargerStation) => {
    setFavorites((prev) => prev.map((f) => (f.id === station.id ? station : f)));
  }, []);

  const value = useMemo(
    () => ({ favorites, isFavorite, toggleFavorite, updateFavorite, isLoaded }),
    [favorites, isFavorite, toggleFavorite, updateFavorite, isLoaded]
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesContextValue {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites must be used within a FavoritesProvider");
  return ctx;
}
