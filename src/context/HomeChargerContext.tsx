import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Coordinates } from "../types";

const STORAGE_KEY = "rivian-charge:homeCharger";

export interface HomeCharger extends Coordinates {
  label: string;
  connectorId: number;
}

interface HomeChargerContextValue {
  homeCharger: HomeCharger | null;
  setHomeCharger: (charger: HomeCharger | null) => void;
}

const HomeChargerContext = createContext<HomeChargerContextValue | undefined>(undefined);

export function HomeChargerProvider({ children }: { children: React.ReactNode }) {
  const [homeCharger, setHomeChargerState] = useState<HomeCharger | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (
          typeof parsed?.latitude === "number" &&
          typeof parsed?.longitude === "number" &&
          typeof parsed?.label === "string" &&
          typeof parsed?.connectorId === "number"
        ) {
          setHomeChargerState(parsed);
        }
      })
      .catch(() => {
        // Ignore corrupt/missing storage - no home charger set.
      });
  }, []);

  const setHomeCharger = useCallback((charger: HomeCharger | null) => {
    setHomeChargerState(charger);
    if (charger) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(charger)).catch(() => {});
    } else {
      AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
    }
  }, []);

  return (
    <HomeChargerContext.Provider value={{ homeCharger, setHomeCharger }}>
      {children}
    </HomeChargerContext.Provider>
  );
}

export function useHomeCharger(): HomeChargerContextValue {
  const ctx = useContext(HomeChargerContext);
  if (!ctx) throw new Error("useHomeCharger must be used within a HomeChargerProvider");
  return ctx;
}
