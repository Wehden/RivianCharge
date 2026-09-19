import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { NACS_NATIVE_MODEL_YEAR, RivianModel } from "../constants/rivian";

const VEHICLE_STORAGE_KEY = "rivian-charge:vehicle";
const MODEL_YEAR_STORAGE_KEY = "rivian-charge:modelYear";
const VALID_MODELS: RivianModel[] = ["r1t", "r1s", "r2"];

// Default to the last pre-NACS-native model year, representing the common
// existing R1T/R1S already on the road rather than an unreleased one.
const DEFAULT_MODEL_YEAR = NACS_NATIVE_MODEL_YEAR - 1;

interface VehicleContextValue {
  vehicle: RivianModel;
  setVehicle: (vehicle: RivianModel) => void;
  modelYear: number;
  setModelYear: (year: number) => void;
}

const VehicleContext = createContext<VehicleContextValue | undefined>(undefined);

export function VehicleProvider({ children }: { children: React.ReactNode }) {
  const [vehicle, setVehicleState] = useState<RivianModel>("r2");
  const [modelYear, setModelYearState] = useState<number>(DEFAULT_MODEL_YEAR);

  useEffect(() => {
    AsyncStorage.getItem(VEHICLE_STORAGE_KEY)
      .then((raw) => {
        if (raw && VALID_MODELS.includes(raw as RivianModel)) {
          setVehicleState(raw as RivianModel);
        }
      })
      .catch(() => {
        // Ignore corrupt/missing storage - default to R2.
      });

    AsyncStorage.getItem(MODEL_YEAR_STORAGE_KEY)
      .then((raw) => {
        const year = raw ? parseInt(raw, 10) : NaN;
        if (!Number.isNaN(year)) setModelYearState(year);
      })
      .catch(() => {
        // Ignore corrupt/missing storage - keep the default model year.
      });
  }, []);

  const setVehicle = useCallback((next: RivianModel) => {
    setVehicleState(next);
    AsyncStorage.setItem(VEHICLE_STORAGE_KEY, next).catch(() => {});
  }, []);

  const setModelYear = useCallback((year: number) => {
    setModelYearState(year);
    AsyncStorage.setItem(MODEL_YEAR_STORAGE_KEY, String(year)).catch(() => {});
  }, []);

  return (
    <VehicleContext.Provider value={{ vehicle, setVehicle, modelYear, setModelYear }}>
      {children}
    </VehicleContext.Provider>
  );
}

export function useVehicle(): VehicleContextValue {
  const ctx = useContext(VehicleContext);
  if (!ctx) throw new Error("useVehicle must be used within a VehicleProvider");
  return ctx;
}
