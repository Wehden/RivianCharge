import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { DEFAULT_ENERGY_ESTIMATE } from "../constants/rivian";
import { useVehicle } from "./VehicleContext";

const STORAGE_KEY = "rivian-charge:battery";

interface Stored {
  percent: number;
  /** null = use the model's default estimate. */
  packKWh: number | null;
  kWhPer100km: number | null;
}

const DEFAULTS: Stored = { percent: 80, packKWh: null, kWhPer100km: null };

interface BatteryContextValue {
  /** Last battery level the user set, 0-100. */
  percent: number;
  setPercent: (percent: number) => void;
  /** Overrides, or null when the model default is in use. */
  packKWhOverride: number | null;
  kWhPer100kmOverride: number | null;
  setPackKWh: (kWh: number | null) => void;
  setKWhPer100km: (value: number | null) => void;
  /** The values actually used for estimates. */
  packKWh: number;
  kWhPerKm: number;
}

const BatteryContext = createContext<BatteryContextValue | undefined>(undefined);

export function BatteryProvider({ children }: { children: React.ReactNode }) {
  const { vehicle } = useVehicle();
  const [state, setState] = useState<Stored>(DEFAULTS);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        setState({
          percent: typeof parsed.percent === "number" ? parsed.percent : DEFAULTS.percent,
          packKWh: typeof parsed.packKWh === "number" ? parsed.packKWh : null,
          kWhPer100km: typeof parsed.kWhPer100km === "number" ? parsed.kWhPer100km : null,
        });
      })
      .catch(() => {
        // Ignore corrupt/missing storage - use defaults.
      });
  }, []);

  const update = useCallback((patch: Partial<Stored>) => {
    setState((current) => {
      const next = { ...current, ...patch };
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const defaults = DEFAULT_ENERGY_ESTIMATE[vehicle];
  const value: BatteryContextValue = {
    percent: state.percent,
    setPercent: (percent) => update({ percent: Math.max(0, Math.min(100, Math.round(percent))) }),
    packKWhOverride: state.packKWh,
    kWhPer100kmOverride: state.kWhPer100km,
    setPackKWh: (kWh) => update({ packKWh: kWh }),
    setKWhPer100km: (v) => update({ kWhPer100km: v }),
    packKWh: state.packKWh ?? defaults.packKWh,
    kWhPerKm: (state.kWhPer100km ?? defaults.kWhPer100km) / 100,
  };

  return <BatteryContext.Provider value={value}>{children}</BatteryContext.Provider>;
}

export function useBattery(): BatteryContextValue {
  const ctx = useContext(BatteryContext);
  if (!ctx) throw new Error("useBattery must be used within a BatteryProvider");
  return ctx;
}
