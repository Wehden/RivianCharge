import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { RivianModel } from "../constants/rivian";

const STORAGE_KEY = "rivian-charge:vehicle";
const VALID_MODELS: RivianModel[] = ["r1t", "r1s", "r2"];

interface VehicleContextValue {
  vehicle: RivianModel;
  setVehicle: (vehicle: RivianModel) => void;
}

const VehicleContext = createContext<VehicleContextValue | undefined>(undefined);

export function VehicleProvider({ children }: { children: React.ReactNode }) {
  const [vehicle, setVehicleState] = useState<RivianModel>("r2");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw && VALID_MODELS.includes(raw as RivianModel)) {
          setVehicleState(raw as RivianModel);
        }
      })
      .catch(() => {
        // Ignore corrupt/missing storage - default to R2.
      });
  }, []);

  const setVehicle = useCallback((next: RivianModel) => {
    setVehicleState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  }, []);

  return (
    <VehicleContext.Provider value={{ vehicle, setVehicle }}>{children}</VehicleContext.Provider>
  );
}

export function useVehicle(): VehicleContextValue {
  const ctx = useContext(VehicleContext);
  if (!ctx) throw new Error("useVehicle must be used within a VehicleProvider");
  return ctx;
}
