import * as Location from "expo-location";
import * as Speech from "expo-speech";
import { useEffect, useMemo, useRef, useState } from "react";
import { fetchRoutes } from "../api/routing";
import { startNavigationTracking, NavigationTracking } from "../tasks/navigationLocation";
import { UnitSystem } from "../context/UnitsContext";
import { speedLimitAt } from "../utils/speedLimit";
import { laneSpeech } from "../utils/lanes";
import { ChargerStation, Coordinates, NavStep, RouteInfo } from "../types";
import { haversineDistanceKm } from "../utils/distance";
import { cumulativeDistances, snapToRoute, stepPositions } from "../utils/routeProgress";

export type NavStatus = "locating" | "routing" | "navigating" | "arrived" | "error";

const OFF_ROUTE_M = 50;
const OFF_ROUTE_FIXES = 3;
const REROUTE_COOLDOWN_MS = 10000;
const ARRIVE_M = 30;
const MAX_ACCURACY_M = 80;
// Announce each upcoming maneuver at these distances (metres).
const ANNOUNCE_AT_M = [400, 100];
const STOP_ANNOUNCE_M = 3000;
// A charging stop counts as passed this far beyond its position on the route.
const STOP_PASSED_M = 200;

interface RouteGeo {
  route: RouteInfo;
  cum: number[];
  /** Distance along the route of each step's maneuver. */
  stepAlong: number[];
  totalM: number;
}

interface StopsGeo {
  stops: ChargerStation[];
  /** Distance along the route of each charging stop (parallel to `stops`). */
  stopAlong: number[];
}

const NO_STOPS: ChargerStation[] = [];

function buildStopsGeo(geo: RouteGeo | null, stops: ChargerStation[]): StopsGeo {
  if (!geo) return { stops, stopAlong: [] };
  return {
    stops,
    stopAlong: stops.map(
      (s) =>
        snapToRoute(
          { latitude: s.latitude, longitude: s.longitude },
          geo.route.coordinates,
          geo.cum,
          0,
          geo.route.coordinates.length
        ).alongM
    ),
  };
}

function buildGeo(route: RouteInfo): RouteGeo {
  const cum = cumulativeDistances(route.coordinates);
  return {
    route,
    cum,
    stepAlong: stepPositions(route.steps, route.coordinates, cum),
    totalM: cum[cum.length - 1],
  };
}

export interface NextStop {
  station: ChargerStation;
  distanceM: number;
  /** Estimated minutes until reaching it. */
  etaMin: number;
}

export interface Guidance {
  upcoming: NavStep | null;
  distanceToManeuverM: number;
  remainingM: number;
  remainingMin: number;
}

function nextStopIndex(geo: StopsGeo, alongM: number): number {
  let best = -1;
  geo.stopAlong.forEach((a, i) => {
    if (a > alongM - STOP_PASSED_M && (best === -1 || a < geo.stopAlong[best])) best = i;
  });
  return best;
}

function spokenDistance(meters: number, unit: UnitSystem): string {
  if (unit === "imperial") {
    const feet = meters * 3.28084;
    if (feet < 900) return `${Math.max(100, Math.round(feet / 100) * 100)} feet`;
    const miles = meters / 1609.344;
    return `${miles.toFixed(1)} miles`;
  }
  if (meters < 950) return `${Math.max(50, Math.round(meters / 50) * 50)} meters`;
  return `${(meters / 1000).toFixed(1)} kilometers`;
}

interface Options {
  /** Planned route to follow. Omit to route from the first GPS fix. */
  initialRoute?: RouteInfo;
  destination: Coordinates;
  /** Charging stops along the route. */
  stops?: ChargerStation[];
  unit: UnitSystem;
  voiceEnabled: boolean;
}

export function useTurnByTurn({
  initialRoute,
  destination,
  stops = NO_STOPS,
  unit,
  voiceEnabled,
}: Options) {
  const [routeGeo, setRouteGeo] = useState<RouteGeo | null>(() =>
    initialRoute ? buildGeo(initialRoute) : null
  );
  const [status, setStatus] = useState<NavStatus>("locating");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [position, setPosition] = useState<Coordinates | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [alongM, setAlongM] = useState(0);
  const [speedKmh, setSpeedKmh] = useState<number | null>(null);
  const [isRerouting, setIsRerouting] = useState(false);
  const [isBackgroundTracking, setIsBackgroundTracking] = useState(false);
  const [travelledM, setTravelledM] = useState(0);
  const lastFix = useRef<Coordinates | null>(null);
  const travelledRef = useRef(0);

  // Mutable state read from the location callback, which is created once.
  const geoRef = useRef(routeGeo);
  const segmentRef = useRef(0);
  const offRouteCount = useRef(0);
  const lastRerouteAt = useRef(0);
  const isFetchingRoute = useRef(false);
  const spoken = useRef(new Set<string>());
  const voiceRef = useRef(voiceEnabled);
  const unitRef = useRef(unit);
  const arrivedRef = useRef(false);

  voiceRef.current = voiceEnabled;
  unitRef.current = unit;

  // Recomputed when the route changes or stops arrive later, without
  // resetting navigation progress.
  const stopsGeo = useMemo(() => buildStopsGeo(routeGeo, stops), [routeGeo, stops]);
  const stopsGeoRef = useRef(stopsGeo);
  stopsGeoRef.current = stopsGeo;

  useEffect(() => {
    geoRef.current = routeGeo;
    segmentRef.current = 0;
    offRouteCount.current = 0;
    spoken.current = new Set();
    setAlongM(0);
  }, [routeGeo]);

  useEffect(() => {
    if (!voiceEnabled) Speech.stop();
  }, [voiceEnabled]);

  useEffect(() => {
    let tracking: NavigationTracking | null = null;
    let isMounted = true;

    const say = (text: string) => {
      if (voiceRef.current) Speech.speak(text, { rate: 0.95 });
    };

    const fetchRoute = async (from: Coordinates, isReroute: boolean) => {
      if (isFetchingRoute.current) return;
      isFetchingRoute.current = true;
      lastRerouteAt.current = Date.now();
      if (isReroute) setIsRerouting(true);
      else setStatus("routing");
      try {
        const [route] = await fetchRoutes(from, destination);
        if (!isMounted) return;
        setRouteGeo(buildGeo(route));
        setStatus("navigating");
        if (isReroute) say("Rerouting");
        else say("Starting navigation");
      } catch (e) {
        if (!isMounted) return;
        // A failed reroute keeps the old route; a failed first route is fatal.
        if (!isReroute) {
          setErrorMessage(e instanceof Error ? e.message : "Couldn't find a route.");
          setStatus("error");
        }
      } finally {
        isFetchingRoute.current = false;
        if (isMounted) setIsRerouting(false);
      }
    };

    const onFix = (loc: Location.LocationObject) => {
      const { latitude, longitude, accuracy, heading: h, speed } = loc.coords;
      if (accuracy != null && accuracy > MAX_ACCURACY_M) return;
      const p = { latitude, longitude };
      setPosition(p);
      // Total distance driven (survives reroutes), for the battery estimate.
      if (lastFix.current) {
        const stepM = haversineDistanceKm(lastFix.current, p) * 1000;
        if (stepM < 1000) {
          travelledRef.current += stepM;
          setTravelledM(travelledRef.current);
        }
      }
      lastFix.current = p;
      // Negative / null speed means the device doesn't know.
      setSpeedKmh(speed != null && speed >= 0 ? speed * 3.6 : null);
      // Heading is meaningless (-1) when stationary.
      if (h != null && h >= 0 && (speed ?? 0) > 1) setHeading(h);

      const geo = geoRef.current;
      if (!geo) {
        fetchRoute(p, false);
        return;
      }
      if (arrivedRef.current) return;

      const snap = snapToRoute(p, geo.route.coordinates, geo.cum, segmentRef.current);

      if (snap.distanceM > OFF_ROUTE_M) {
        offRouteCount.current += 1;
        if (
          offRouteCount.current >= OFF_ROUTE_FIXES &&
          Date.now() - lastRerouteAt.current > REROUTE_COOLDOWN_MS
        ) {
          fetchRoute(p, true);
        }
        return;
      }
      offRouteCount.current = 0;
      segmentRef.current = snap.segment;
      setAlongM(snap.alongM);
      setStatus((s) => (s === "locating" || s === "routing" ? "navigating" : s));

      if (geo.totalM - snap.alongM < ARRIVE_M) {
        arrivedRef.current = true;
        setStatus("arrived");
        say("You have arrived at your destination");
        return;
      }

      // Heads-up for the next charging stop.
      const sg = stopsGeoRef.current;
      const si = nextStopIndex(sg, snap.alongM);
      if (si !== -1) {
        const stopDist = sg.stopAlong[si] - snap.alongM;
        const key = `stop:${sg.stops[si].id}`;
        if (stopDist <= STOP_ANNOUNCE_M && !spoken.current.has(key)) {
          spoken.current.add(key);
          say(
            `Charging stop ahead in ${spokenDistance(stopDist, unitRef.current)}: ${sg.stops[si].title}`
          );
        }
      }

      // Voice prompts for the next maneuver.
      const k = geo.stepAlong.findIndex((a, i) => i > 0 && a > snap.alongM + 5);
      if (k === -1) return;
      const dist = geo.stepAlong[k] - snap.alongM;
      const due = ANNOUNCE_AT_M.filter((t) => dist <= t && !spoken.current.has(`${k}:${t}`));
      if (due.length === 0) return;
      due.forEach((t) => spoken.current.add(`${k}:${t}`));
      const instruction = geo.route.steps[k].instruction;
      if (Math.min(...due) <= 100) {
        say(instruction);
      } else {
        const lanes = geo.route.steps[k].lanes;
        const laneHint = lanes ? laneSpeech(lanes) : undefined;
        say(
          `In ${spokenDistance(dist, unitRef.current)}, ${instruction}` +
            (laneHint ? `. ${laneHint}` : "")
        );
      }
    };

    (async () => {
      const { status: permission } = await Location.requestForegroundPermissionsAsync();
      if (!isMounted) return;
      if (permission !== "granted") {
        setErrorMessage("Location permission is needed for turn-by-turn navigation.");
        setStatus("error");
        return;
      }
      try {
        tracking = await startNavigationTracking(onFix);
        if (!isMounted) {
          tracking.stop();
          return;
        }
        setIsBackgroundTracking(tracking.isBackground);
      } catch {
        if (isMounted) {
          setErrorMessage("Couldn't start location tracking.");
          setStatus("error");
        }
      }
    })();

    return () => {
      isMounted = false;
      tracking?.stop();
      Speech.stop();
    };
    // Starts once per screen; the destination is fixed for the session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Every stop still ahead, nearest first.
  const upcomingStops: NextStop[] = useMemo(() => {
    if (!routeGeo) return [];
    return stopsGeo.stops
      .map((station, i) => ({ station, along: stopsGeo.stopAlong[i] }))
      .filter((s) => s.along > alongM - STOP_PASSED_M)
      .sort((a, b) => a.along - b.along)
      .map(({ station, along }) => {
        const distanceM = Math.max(0, along - alongM);
        return {
          station,
          distanceM,
          etaMin:
            routeGeo.totalM > 0 ? routeGeo.route.durationMin * (distanceM / routeGeo.totalM) : 0,
        };
      });
  }, [routeGeo, stopsGeo, alongM]);
  const nextStop: NextStop | null = upcomingStops[0] ?? null;

  const guidance: Guidance | null = useMemo(() => {
    if (!routeGeo) return null;
    const k = routeGeo.stepAlong.findIndex((a, i) => i > 0 && a > alongM + 5);
    const remainingM = Math.max(0, routeGeo.totalM - alongM);
    const fraction = routeGeo.totalM > 0 ? remainingM / routeGeo.totalM : 0;
    return {
      upcoming: k === -1 ? null : routeGeo.route.steps[k],
      distanceToManeuverM: k === -1 ? remainingM : routeGeo.stepAlong[k] - alongM,
      remainingM,
      remainingMin: routeGeo.route.durationMin * fraction,
    };
  }, [routeGeo, alongM]);

  const speedLimitKmh = useMemo(
    () => (routeGeo ? speedLimitAt(routeGeo.route.speedLimits, routeGeo.cum, alongM) : null),
    [routeGeo, alongM]
  );

  return {
    status,
    errorMessage,
    speedKmh,
    speedLimitKmh,
    position,
    heading,
    route: routeGeo?.route ?? null,
    guidance,
    nextStop,
    upcomingStops,
    isRerouting,
    isBackgroundTracking,
    travelledM,
  };
}
