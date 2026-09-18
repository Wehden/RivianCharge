import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { FilterBar } from "../components/FilterBar";
import { LeafletMap, LeafletMapHandle, LeafletMarkerData } from "../components/LeafletMap";
import { fetchNearbyChargers } from "../api/openChargeMap";
import { fetchNearbySightseeing } from "../api/wikipedia";
import { useCurrentLocation } from "../hooks/useCurrentLocation";
import { RootStackParamList } from "../navigation/types";
import { ChargerStation, Coordinates, SightseeingSpot } from "../types";
import { RIVIAN_DC_FAST_CONNECTOR_IDS, USEFUL_DC_FAST_MIN_KW } from "../constants/rivian";
import { isRivianDCFastCompatible } from "../utils/chargerCompat";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function MapScreen() {
  const navigation = useNavigation<Nav>();
  const { coords, isLoading: isLocating, errorMessage } = useCurrentLocation();
  const mapRef = useRef<LeafletMapHandle>(null);

  const [center, setCenter] = useState<Coordinates | null>(null);
  const [chargers, setChargers] = useState<ChargerStation[]>([]);
  const [spots, setSpots] = useState<SightseeingSpot[]>([]);
  const [dcFastOnly, setDcFastOnly] = useState(true);
  const [showSightseeing, setShowSightseeing] = useState(false);
  const [isLoadingChargers, setIsLoadingChargers] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (coords && !center) setCenter(coords);
  }, [coords, center]);

  const loadForRegion = useCallback(
    (region: Coordinates) => {
      setIsLoadingChargers(true);
      setLoadError(null);
      fetchNearbyChargers({
        center: region,
        distanceKm: 40,
        connectionTypeIds: RIVIAN_DC_FAST_CONNECTOR_IDS,
        minPowerKW: USEFUL_DC_FAST_MIN_KW,
      })
        .then(setChargers)
        .catch((err) =>
          setLoadError(
            err instanceof Error ? err.message : "Couldn't load chargers. Pull down to retry."
          )
        )
        .finally(() => setIsLoadingChargers(false));

      if (showSightseeing) {
        fetchNearbySightseeing({ center: region, radiusMeters: 10000, limit: 25 })
          .then(setSpots)
          .catch(() => {});
      }
    },
    [showSightseeing]
  );

  useEffect(() => {
    if (center) loadForRegion(center);
    // Only reload automatically once we have an initial center; further
    // reloads happen on user map movement (onRegionChange) or filter toggles.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!center, showSightseeing]);

  const visibleChargers = dcFastOnly ? chargers.filter(isRivianDCFastCompatible) : chargers;

  const markers: LeafletMarkerData[] = useMemo(() => {
    const chargerMarkers: LeafletMarkerData[] = visibleChargers.map((station) => ({
      id: `charger-${station.id}`,
      latitude: station.latitude,
      longitude: station.longitude,
      color: isRivianDCFastCompatible(station) ? "#1F8A5C" : "#B0B0B0",
      title: station.title,
      subtitle: station.operatorTitle ?? "Unknown operator",
      navigable: true,
    }));
    const spotMarkers: LeafletMarkerData[] = showSightseeing
      ? spots.map((spot) => ({
          id: `spot-${spot.pageId}`,
          latitude: spot.latitude,
          longitude: spot.longitude,
          color: "#D9822B",
          title: spot.title,
          subtitle: "Sightseeing",
        }))
      : [];
    return [...chargerMarkers, ...spotMarkers];
  }, [visibleChargers, showSightseeing, spots]);

  const stationsById = useMemo(() => {
    const map = new Map<number, ChargerStation>();
    visibleChargers.forEach((s) => map.set(s.id, s));
    return map;
  }, [visibleChargers]);

  const handleMarkerPress = useCallback(
    (id: string) => {
      const match = id.match(/^charger-(\d+)$/);
      if (!match) return;
      const station = stationsById.get(Number(match[1]));
      if (station) navigation.navigate("ChargerDetail", { station });
    },
    [stationsById, navigation]
  );

  if (!center) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#0B3B36" />
        <Text style={styles.loadingText}>
          {isLocating ? "Finding your location…" : "Loading map…"}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FilterBar
        dcFastOnly={dcFastOnly}
        onToggleDcFastOnly={() => setDcFastOnly((v) => !v)}
        showSightseeing={showSightseeing}
        onToggleSightseeing={() => setShowSightseeing((v) => !v)}
      />
      {errorMessage ? <Text style={styles.banner}>{errorMessage}</Text> : null}
      {loadError ? <Text style={styles.banner}>{loadError}</Text> : null}

      <View style={styles.mapContainer}>
        <LeafletMap
          ref={mapRef}
          style={styles.map}
          initialCenter={center}
          userLocation={coords}
          markers={markers}
          onMarkerPress={handleMarkerPress}
          onRegionChange={loadForRegion}
        />

        {coords ? (
          <Pressable
            style={styles.recenterButton}
            onPress={() => mapRef.current?.recenter(coords)}
          >
            <Text style={styles.recenterButtonText}>📍</Text>
          </Pressable>
        ) : null}

        {isLoadingChargers ? (
          <View style={styles.loadingPill}>
            <ActivityIndicator size="small" color="#0B3B36" />
            <Text style={styles.loadingPillText}>Loading chargers…</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F6F5" },
  mapContainer: { flex: 1 },
  map: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  loadingText: { marginTop: 8, color: "#3A3A3A" },
  banner: {
    backgroundColor: "#FFF4E5",
    color: "#7A4A00",
    fontSize: 12,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  recenterButton: {
    position: "absolute",
    bottom: 20,
    right: 16,
    backgroundColor: "#FFFFFF",
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  recenterButtonText: { fontSize: 18 },
  loadingPill: {
    position: "absolute",
    bottom: 20,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    gap: 8,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  loadingPillText: { fontSize: 12, color: "#3A3A3A" },
});
