import * as Location from "expo-location";
import { useEffect, useState } from "react";
import { Coordinates } from "../types";

interface LocationState {
  coords: Coordinates | null;
  errorMessage: string | null;
  isLoading: boolean;
}

// Default to Rivian's Irvine, CA headquarters when location access is
// unavailable, so the map always has somewhere sensible to open.
const FALLBACK_COORDS: Coordinates = { latitude: 33.6846, longitude: -117.8265 };

export function useCurrentLocation(): LocationState {
  const [state, setState] = useState<LocationState>({
    coords: null,
    errorMessage: null,
    isLoading: true,
  });

  useEffect(() => {
    let isMounted = true;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        if (isMounted) {
          setState({
            coords: FALLBACK_COORDS,
            errorMessage: "Location permission denied - showing a default area.",
            isLoading: false,
          });
        }
        return;
      }

      try {
        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (isMounted) {
          setState({
            coords: {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            },
            errorMessage: null,
            isLoading: false,
          });
        }
      } catch {
        if (isMounted) {
          setState({
            coords: FALLBACK_COORDS,
            errorMessage: "Couldn't get your location - showing a default area.",
            isLoading: false,
          });
        }
      }
    })();

    return () => {
      isMounted = false;
    };
  }, []);

  return state;
}
