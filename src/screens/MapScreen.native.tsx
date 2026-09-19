import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { FilterBar } from "../components/FilterBar";
import { LeafletMap, LeafletMapHandle, LeafletMarkerData } from "../components/LeafletMap";
import { fetchNearbyChargers } from "../api/openChargeMap";
import { fetchNearbySightseeing } from "../api/wikipedia";
import { useCurrentLocation } from "../hooks/useCurrentLocation";
import { useHomeCharger } from "../context/HomeChargerContext";
import { ThemeColors } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { RootStackParamList } from "../navigation/types";
import { ChargerStation, Coordinates, SightseeingSpot } from "../types";
import {
  CONNECTOR_IDS,
  CONNECTOR_LABELS,
  RIVIAN_ALL_COMPATIBLE_CONNECTOR_IDS,
  RIVIAN_DC_FAST_CONNECTOR_IDS,
  USEFUL_DC_FAST_MIN_KW,
} from "../constants/rivian";
import { isRivianDCFastCompatible } from "../utils/chargerCompat";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function MapScreen() {
  const navigation = useNavigation<Nav>();
  const { colors, scheme } = useTheme();
  const styles = createStyles(colors);
  const { coords, isLoading: isLocating, errorMessage } = useCurrentLocation();
  const { homeCharger } = useHomeCharger();
  const mapRef = useRef<LeafletMapHandle>(null);

  const [center, setCenter] = useState<Coordinates | null>(null);
  const [searchCenter, setSearchCenter] = useState<Coordinates | null>(null);
  const [chargers, setChargers] = useState<ChargerStation[]>([]);
  const [spots, setSpots] = useState<SightseeingSpot[]>([]);
  const [selectedConnectorIds, setSelectedConnectorIds] = useState<number[]>([
    ...RIVIAN_DC_FAST_CONNECTOR_IDS,
  ]);
  const [showSightseeing, setShowSightseeing] = useState(false);
  const [isLoadingChargers, setIsLoadingChargers] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (coords && !center) {
      setCenter(coords);
      setSearchCenter(coords);
    }
  }, [coords, center]);

  const load = useCallback(
    (region: Coordinates) => {
      setIsLoadingChargers(true);
      setLoadError(null);

      // Fetching exactly the selected connector type(s) (rather than
      // everything, filtered client-side) matters here: L2 destination
      // chargers are dense enough in some areas that they'd crowd DC fast
      // chargers out of the result cap otherwise.
      const connectorIds =
        selectedConnectorIds.length > 0 ? selectedConnectorIds : RIVIAN_ALL_COMPATIBLE_CONNECTOR_IDS;
      const minPowerKW =
        selectedConnectorIds.length > 0 && !selectedConnectorIds.includes(CONNECTOR_IDS.J1772)
          ? USEFUL_DC_FAST_MIN_KW
          : undefined;

      fetchNearbyChargers({
        center: region,
        distanceKm: 40,
        connectionTypeIds: connectorIds,
        minPowerKW,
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
    [selectedConnectorIds, showSightseeing]
  );

  useEffect(() => {
    if (searchCenter) load(searchCenter);
    // `load` already depends on selectedConnectorIds/showSightseeing, so it
    // re-runs on filter toggles even without the map re-panning.
  }, [searchCenter, load]);

  const markers: LeafletMarkerData[] = useMemo(() => {
    const chargerMarkers: LeafletMarkerData[] = chargers.map((station) => ({
      id: `charger-${station.id}`,
      latitude: station.latitude,
      longitude: station.longitude,
      color: isRivianDCFastCompatible(station) ? colors.success : colors.textMuted,
      title: station.title,
      subtitle: station.operatorTitle ?? "Unknown operator",
      navigable: true,
    }));
    const spotMarkers: LeafletMarkerData[] = showSightseeing
      ? spots.map((spot) => ({
          id: `spot-${spot.pageId}`,
          latitude: spot.latitude,
          longitude: spot.longitude,
          color: colors.accentOrange,
          title: spot.title,
          subtitle: "Sightseeing",
        }))
      : [];
    const homeMarker: LeafletMarkerData[] = homeCharger
      ? [
          {
            id: "home-charger",
            latitude: homeCharger.latitude,
            longitude: homeCharger.longitude,
            color: colors.danger,
            title: `Home charger · ${CONNECTOR_LABELS[homeCharger.connectorId]}`,
            subtitle: homeCharger.label,
          },
        ]
      : [];
    return [...chargerMarkers, ...spotMarkers, ...homeMarker];
  }, [chargers, showSightseeing, spots, homeCharger, colors]);

  const stationsById = useMemo(() => {
    const map = new Map<number, ChargerStation>();
    chargers.forEach((s) => map.set(s.id, s));
    return map;
  }, [chargers]);

  const handleMarkerPress = useCallback(
    (id: string) => {
      const match = id.match(/^charger-(\d+)$/);
      if (!match) return;
      const station = stationsById.get(Number(match[1]));
      if (station) navigation.navigate("ChargerDetail", { station });
    },
    [stationsById, navigation]
  );

  const toggleConnector = (id: number) => {
    setSelectedConnectorIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  if (!center) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.brand} />
        <Text style={styles.loadingText}>
          {isLocating ? "Finding your location…" : "Loading map…"}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FilterBar
        selectedConnectorIds={selectedConnectorIds}
        onToggleConnector={toggleConnector}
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
          initialPolylineColor={colors.brand}
          initialScheme={scheme}
          initialSurfaceColor={colors.surface}
          initialTextColor={colors.textPrimary}
          userLocation={coords}
          markers={markers}
          onMarkerPress={handleMarkerPress}
          onRegionChange={setSearchCenter}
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
            <ActivityIndicator size="small" color={colors.brand} />
            <Text style={styles.loadingPillText}>Loading chargers…</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    mapContainer: { flex: 1 },
    map: { flex: 1 },
    centered: { flex: 1, alignItems: "center", justifyContent: "center" },
    loadingText: { marginTop: 8, color: colors.textSecondary },
    banner: {
      backgroundColor: colors.warningBg,
      color: colors.warning,
      fontSize: 12,
      paddingHorizontal: 16,
      paddingVertical: 6,
    },
    recenterButton: {
      position: "absolute",
      bottom: 20,
      right: 16,
      backgroundColor: colors.surface,
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: "center",
      justifyContent: "center",
      boxShadow: colors.cardShadow,
    },
    recenterButtonText: { fontSize: 18 },
    loadingPill: {
      position: "absolute",
      bottom: 20,
      alignSelf: "center",
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 999,
      gap: 8,
      boxShadow: colors.cardShadow,
    },
    loadingPillText: { fontSize: 12, color: colors.textSecondary },
  });
}
