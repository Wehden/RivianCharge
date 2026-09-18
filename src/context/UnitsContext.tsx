import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type UnitSystem = "metric" | "imperial";

const STORAGE_KEY = "rivian-charge:units";

interface UnitsContextValue {
  unit: UnitSystem;
  setUnit: (unit: UnitSystem) => void;
}

const UnitsContext = createContext<UnitsContextValue | undefined>(undefined);

export function UnitsProvider({ children }: { children: React.ReactNode }) {
  const [unit, setUnitState] = useState<UnitSystem>("metric");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw === "metric" || raw === "imperial") setUnitState(raw);
      })
      .catch(() => {
        // Ignore corrupt/missing storage - default to metric.
      });
  }, []);

  const setUnit = useCallback((next: UnitSystem) => {
    setUnitState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  }, []);

  return <UnitsContext.Provider value={{ unit, setUnit }}>{children}</UnitsContext.Provider>;
}

export function useUnits(): UnitsContextValue {
  const ctx = useContext(UnitsContext);
  if (!ctx) throw new Error("useUnits must be used within a UnitsProvider");
  return ctx;
}
