import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";

const PREFIX = "rivian-charge:flag:";

/** A boolean UI preference (e.g. "section collapsed") remembered between sessions. */
export function usePersistedFlag(id: string, initial: boolean) {
  const [value, setValue] = useState(initial);

  useEffect(() => {
    let isMounted = true;
    AsyncStorage.getItem(PREFIX + id)
      .then((raw) => {
        if (isMounted && (raw === "1" || raw === "0")) setValue(raw === "1");
      })
      .catch(() => {
        // Ignore corrupt/missing storage - keep the default.
      });
    return () => {
      isMounted = false;
    };
  }, [id]);

  const set = useCallback(
    (next: boolean) => {
      setValue(next);
      AsyncStorage.setItem(PREFIX + id, next ? "1" : "0").catch(() => {});
    },
    [id]
  );

  return [value, set] as const;
}
