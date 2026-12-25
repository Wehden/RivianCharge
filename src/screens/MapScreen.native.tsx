import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomSheet, BottomSheetHandle } from "../components/BottomSheet";
import { ChargerCard } from "../components/ChargerCard";
import { MapButton } from "../components/MapButton";
import { FilterBar } from "../components/FilterBar";
import { LeafletMap, LeafletMapHandle, LeafletMarkerData } from "../components/LeafletMap";
import { fetchNearbyChargers } from "../api/openChargeMap";
import { fetchNearbySightseeing } from "../api/wikipedia";
import { useCurrentLocation } from "../hooks/useCurrentLocation";
import { useHomeCharger } from "../context/HomeChargerContext";
import { RADIUS, ThemeColors } from "../constants/theme";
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
  const sheetRef = useRef<BottomSheetHandle>(null);
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [selectedId, setSelectedId] = useState<number | null>(null);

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
      selectOnTap: true,
      emphasis: station.id === selectedId,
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
  }, [chargers, showSightseeing, spots, homeCharger, colors, selectedId]);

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
      if (station) {
        setSelectedId(station.id);
        sheetRef.current?.snapTo(1);
      }
    },
    [stationsById]
  );

  const selectStation = (station: ChargerStation) => {
    setSelectedId(station.id);
    mapRef.current?.recenter({ latitude: station.latitude, longitude: station.longitude }, 14);
  };

  const selected = selectedId != null ? stationsById.get(selectedId) ?? null : null;
  const nearby = useMemo(
    () => [...chargers].sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0)),
    [chargers]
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
      <LeafletMap
        ref={mapRef}
        style={StyleSheet.absoluteFill}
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

      <View style={[styles.topOverlay, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <View style={styles.searchCard}>
          <View style={styles.searchTitleRow}>
            <Ionicons name="flash" size={18} color={colors.success} />
            <Text style={styles.searchTitle}>Rivian-compatible chargers</Text>
            {isLoadingChargers ? <ActivityIndicator size="small" color={colors.brand} /> : null}
          </View>
          <FilterBar
            selectedConnectorIds={selectedConnectorIds}
            onToggleConnector={toggleConnector}
            showSightseeing={showSightseeing}
            onToggleSightseeing={() => setShowSightseeing((v) => !v)}
          />
        </View>
        {errorMessage ? <Text style={styles.banner}>{errorMessage}</Text> : null}
        {loadError ? <Text style={styles.banner}>{loadError}</Text> : null}
        <View style={styles.sideButtons} pointerEvents="box-none">
          {coords ? (
            <MapButton
              icon="locate"
              label="Center on my location"
              onPress={() => mapRef.current?.recenter(coords)}
            />
          ) : null}
        </View>
      </View>

      <BottomSheet
        ref={sheetRef}
        snapHeights={[96, Math.round(windowHeight * 0.42), Math.round(windowHeight * 0.78)]}
        header={
          selected ? (
            <View style={styles.sheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle} numberOfLines={1}>
                  {selected.title}
                </Text>
                {selected.operatorTitle ? (
                  <Text style={styles.sheetSub} numberOfLines={1}>
                    {selected.operatorTitle}
                  </Text>
                ) : null}
              </View>
              <Pressable
                onPress={() => setSelectedId(null)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close charger details"
              >
                <Ionicons name="close-circle" size={26} color={colors.textMuted} />
              </Pressable>
            </View>
          ) : (
            <View style={styles.sheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle}>
                  {chargers.length} charger{chargers.length === 1 ? "" : "s"} nearby
                </Text>
                <Text style={styles.sheetSub}>Swipe up for the list, or tap a pin</Text>
              </View>
            </View>
          )
        }
      >
        {selected ? (
          <View>
            <ChargerCard
              station={selected}
              onPress={() => navigation.navigate("ChargerDetail", { station: selected })}
            />
            <View style={styles.actionRow}>
              <Pressable
                style={styles.primaryAction}
                onPress={() =>
                  navigation.navigate("Navigation", {
                    destination: { latitude: selected.latitude, longitude: selected.longitude },
                    destinationLabel: selected.title,
                  })
                }
              >
                <Ionicons name="navigate" size={18} color={colors.brandText} />
                <Text style={styles.primaryActionText}>Start</Text>
              </Pressable>
              <Pressable
                style={styles.secondaryAction}
                onPress={() => navigation.navigate("ChargerDetail", { station: selected })}
              >
                <Text style={styles.secondaryActionText}>Details</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          nearby.map((station) => (
            <ChargerCard key={station.id} station={station} onPress={() => selectStation(station)} />
          ))
        )}
      </BottomSheet>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    centered: { flex: 1, alignItems: "center", justifyContent: "center" },
    loadingText: { marginTop: 8, color: colors.textSecondary },
    topOverlay: { position: "absolute", top: 0, left: 0, right: 0, paddingHorizontal: 12, gap: 8 },
    searchCard: {
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      paddingTop: 12,
      paddingBottom: 6,
      boxShadow: colors.cardShadow,
    },
    searchTitleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingHorizontal: 16,
    },
    searchTitle: { flex: 1, fontSize: 15, fontWeight: "700", color: colors.textPrimary },
    sideButtons: { alignSelf: "flex-end", gap: 10 },
    banner: {
      backgroundColor: colors.warningBg,
      color: colors.warning,
      fontSize: 12,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: RADIUS.md,
      overflow: "hidden",
    },
    sheetHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: 16,
      paddingBottom: 12,
    },
    sheetTitle: { fontSize: 18, fontWeight: "800", color: colors.textPrimary },
    sheetSub: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
    actionRow: { flexDirection: "row", gap: 10, paddingHorizontal: 16, marginTop: 8 },
    primaryAction: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      backgroundColor: colors.brand,
      height: 46,
      borderRadius: RADIUS.pill,
    },
    primaryActionText: { color: colors.brandText, fontWeight: "700", fontSize: 15 },
    secondaryAction: {
      paddingHorizontal: 22,
      height: 46,
      borderRadius: RADIUS.pill,
      backgroundColor: colors.surfaceMuted,
      alignItems: "center",
      justifyContent: "center",
    },
    secondaryActionText: { color: colors.textPrimary, fontWeight: "700", fontSize: 15 },
  });
}
