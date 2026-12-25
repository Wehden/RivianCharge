import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useRef, useState } from "react";
import { Coordinates } from "../types";

const STORAGE_KEY = "rivian-charge:chargePlan";
const MIN_TARGET = 50;
const MAX_TARGET = 100;
const DEFAULT_TARGET = 80;

interface Stored {
  /** The "charge to" level - a general preference, kept across trips. */
  chargeTarget: number;
  /** Which trip the planned stops belong to. */
  destinationKey: string | null;
  targets: Record<string, number>;
}

const clampTarget = (n: number) => Math.max(MIN_TARGET, Math.min(MAX_TARGET, n));

/**
 * Planned charging stops (station id -> target battery %) for the current
 * trip, remembered between sessions. Plans are tied to the destination so a
 * different trip doesn't inherit stops that don't apply to it.
 */
export function useChargePlan(destination: Coordinates) {
  const destinationKey = `${destination.latitude.toFixed(3)},${destination.longitude.toFixed(3)}`;
  const [chargeTarget, setChargeTargetState] = useState(DEFAULT_TARGET);
  const [plannedTargets, setPlannedTargets] = useState<Record<number, number>>({});
  const isLoaded = useRef(false);
  // Only write once the user changes something, so merely opening navigation
  // to another destination doesn't erase a saved plan for a different trip.
  const isDirty = useRef(false);

  const load = useCallback(
    async (replace: boolean) => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const stored: Partial<Stored> = JSON.parse(raw);
          if (typeof stored.chargeTarget === "number") {
            setChargeTargetState(clampTarget(stored.chargeTarget));
          }
          const valid: Record<number, number> = {};
          if (stored.destinationKey === destinationKey && stored.targets) {
            for (const [id, target] of Object.entries(stored.targets)) {
              if (typeof target === "number") valid[Number(id)] = clampTarget(target);
            }
          }
          // Anything toggled before the first load finished wins over the
          // saved plan; a later refresh replaces the state outright.
          setPlannedTargets((current) => (replace ? valid : { ...valid, ...current }));
        }
      } catch {
        // Ignore corrupt/missing storage - start with no plan.
      } finally {
        isLoaded.current = true;
      }
    },
    [destinationKey]
  );

  // (Re)load whenever the destination changes, e.g. a new trip is planned.
  useEffect(() => {
    isLoaded.current = false;
    isDirty.current = false;
    setPlannedTargets({});
    load(false);
  }, [load]);

  /** Re-reads the saved plan - another screen may have changed it. */
  const reload = useCallback(() => load(true), [load]);

  useEffect(() => {
    if (!isLoaded.current || !isDirty.current) return;
    const stored: Stored = {
      chargeTarget,
      destinationKey,
      targets: plannedTargets,
    };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(stored)).catch(() => {});
  }, [chargeTarget, plannedTargets, destinationKey]);

  const togglePlanned = useCallback(
    (id: number) => {
      isDirty.current = true;
      setPlannedTargets((current) => {
        const next = { ...current };
        if (next[id] != null) delete next[id];
        else next[id] = chargeTarget;
        return next;
      });
    },
    [chargeTarget]
  );

  const changeChargeTarget = useCallback(
    (delta: number) => {
      isDirty.current = true;
      const next = clampTarget(chargeTarget + delta);
      setChargeTargetState(next);
      setPlannedTargets((current) =>
        Object.fromEntries(Object.keys(current).map((id) => [id, next]))
      );
    },
    [chargeTarget]
  );

  const clearPlan = useCallback(() => {
    isDirty.current = true;
    setPlannedTargets({});
  }, []);

  return { plannedTargets, chargeTarget, togglePlanned, changeChargeTarget, clearPlan, reload };
}
