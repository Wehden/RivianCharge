import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useEffect, useMemo, useRef } from "react";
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
import { BottomSheet } from "../components/BottomSheet";
import { MapButton } from "../components/MapButton";
import { useCurrentLocation } from "../hooks/useCurrentLocation";
import { useUnits } from "../context/UnitsContext";
import { LeafletMap, LeafletMapHandle, LeafletMarkerData } from "../components/LeafletMap";
import { CollapsibleSection } from "../components/CollapsibleSection";
import { TripPlannerForm } from "../components/TripPlannerForm";
import { TripResults } from "../components/TripResults";
import { RADIUS, ThemeColors } from "../constants/theme";
import { ChargerStation } from "../types";
import { useTheme } from "../context/ThemeContext";
import { RootStackParamList } from "../navigation/types";
import { useTripChargePlan } from "../hooks/useTripChargePlan";
import { formatClockTime, formatDistanceKm } from "../utils/format";
import { buildPlanMarkers } from "../utils/planMarkers";
import { useTripPlanner } from "../hooks/useTripPlanner";
import { isRivianDCFastCompatible } from "../utils/chargerCompat";
import { openNavigation } from "../utils/navigation";

const NO_STOPS: ChargerStation[] = [];

function formatTripDuration(minutes: number): string {
  const total = Math.max(1, Math.round(minutes));
  const hours = Math.floor(total / 60);
  return hours === 0 ? `${total} min` : `${hours} hr ${total % 60} min`;
}

export function TripScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors, scheme } = useTheme();
  const styles = createStyles(colors);
  const {
    fromText,
    setFromText,
    toText,
    setToText,
    isPlanning,
    isSwitchingRoute,
    error,
    plan,
    planTrip,
    selectRoute,
  } = useTripPlanner();
  const mapRef = useRef<LeafletMapHandle>(null);
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { unit } = useUnits();
  const { coords, isLoading: isLocating } = useCurrentLocation();
  // The map mounts once we know where to center it (the hook falls back to a
  // default area if location is denied).
  const mapCenter = isLocating ? null : coords;
  const selectedRoute = plan?.routes[plan.selectedRouteIndex] ?? null;
  const chargePlan = useTripChargePlan(selectedRoute, plan?.stops ?? NO_STOPS);

  useEffect(() => {
    if (selectedRoute) mapRef.current?.fitToCoordinates(selectedRoute.coordinates);
  }, [selectedRoute]);

  // Assumes leaving now: drive time plus any planned charging.
  const arrivalTime = selectedRoute
    ? formatClockTime(Date.now() + (chargePlan.driveMin + chargePlan.totalChargeMin) * 60000)
    : null;

  const markers: LeafletMarkerData[] = useMemo(() => {
    if (!plan) return [];
    const stopMarkers = buildPlanMarkers(
      chargePlan.placed,
      selectedRoute?.coordinates[selectedRoute.coordinates.length - 1] ?? { latitude: 0, longitude: 0 },
      chargePlan.destinationPercent,
      colors,
      arrivalTime
    );
    const spotMarkers: LeafletMarkerData[] = plan.sightseeing.map((spot) => ({
      id: `spot-${spot.pageId}`,
      latitude: spot.latitude,
      longitude: spot.longitude,
      color: colors.accentOrange,
      title: spot.title,
      subtitle: "Sightseeing",
    }));
    return [...stopMarkers, ...spotMarkers];
  }, [plan, colors, chargePlan.placed, chargePlan.destinationPercent, selectedRoute, arrivalTime]);

  const sheetPeek = 104;
  const sheetHalf = Math.round(windowHeight * 0.45);
  const sheetFull = Math.round(windowHeight * 0.78);
  const totalMin = chargePlan.driveMin + chargePlan.totalChargeMin;
  const destPct = chargePlan.destinationPercent;

  return (
    <View style={styles.container}>
      {mapCenter ? (
        <LeafletMap
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          initialCenter={mapCenter}
          initialZoom={selectedRoute ? 6 : 11}
          initialPolylineColor={colors.brand}
          initialScheme={scheme}
          initialSurfaceColor={colors.surface}
          initialTextColor={colors.textPrimary}
          userLocation={coords}
          markers={markers}
          polyline={selectedRoute?.coordinates}
        />
      ) : (
        <ActivityIndicator style={StyleSheet.absoluteFill} size="large" color={colors.brand} />
      )}

      <View style={[styles.topOverlay, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <View style={styles.formCard}>
          <CollapsibleSection
            id="trip-planner"
            title="Plan a trip"
            summary={toText.trim() ? `to ${toText.trim()}` : undefined}
          >
            <TripPlannerForm
              fromText={fromText}
              onChangeFromText={setFromText}
              toText={toText}
              onChangeToText={setToText}
              onPlan={planTrip}
              isPlanning={isPlanning}
              error={error}
              routes={plan?.routes ?? []}
              selectedRouteIndex={plan?.selectedRouteIndex ?? 0}
              onSelectRoute={selectRoute}
              isSwitchingRoute={isSwitchingRoute}
            />
          </CollapsibleSection>
        </View>
        <View style={styles.sideButtons} pointerEvents="box-none">
          {selectedRoute ? (
            <MapButton
              icon="git-compare-outline"
              label="Show whole route"
              onPress={() => mapRef.current?.fitToCoordinates(selectedRoute.coordinates)}
            />
          ) : null}
          {coords ? (
            <MapButton
              icon="locate"
              label="Center on my location"
              onPress={() => mapRef.current?.recenter(coords, 13)}
            />
          ) : null}
        </View>
      </View>

      {plan && selectedRoute ? (
        <BottomSheet
          snapHeights={[sheetPeek, sheetHalf, sheetFull]}
          initialIndex={1}
          header={
            <View style={styles.sheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.etaMain} numberOfLines={1}>
                  <Text style={{ color: colors.success }}>{formatTripDuration(totalMin)}</Text>
                  <Text style={styles.etaDistance}>
                    {"  "}({formatDistanceKm(selectedRoute.distanceKm, unit)})
                  </Text>
                </Text>
                <Text style={styles.sheetSub} numberOfLines={2}>
                  Arrive {arrivalTime} with{" "}
                  <Text style={{ fontWeight: "700" }}>
                    {destPct < 0 ? "0% (may not reach)" : `~${Math.round(destPct)}%`}
                  </Text>
                  {chargePlan.plannedCount > 0
                    ? ` · ${chargePlan.plannedCount} charging stop${chargePlan.plannedCount === 1 ? "" : "s"}`
                    : ""}
                </Text>
              </View>
              <Pressable
                style={styles.startButton}
                onPress={() => {
                  const coords = selectedRoute.coordinates;
                  navigation.navigate("Navigation", {
                    destination: coords[coords.length - 1],
                    destinationLabel: toText,
                    route: selectedRoute,
                    stops: plan.stops,
                  });
                }}
              >
                <Ionicons name="navigate" size={18} color={colors.brandText} />
                <Text style={styles.startButtonText}>Start</Text>
              </Pressable>
            </View>
          }
        >
          <Pressable
            style={styles.mapsLink}
            onPress={() => {
              const coords = selectedRoute.coordinates;
              openNavigation(
                coords[coords.length - 1],
                plan.stops.map((s) => ({ latitude: s.latitude, longitude: s.longitude }))
              );
            }}
          >
            <Ionicons name="open-outline" size={16} color={colors.textSecondary} />
            <Text style={styles.mapsLinkText}>Open in Google/Apple Maps instead</Text>
          </Pressable>
          <TripResults
            stops={plan.stops}
            sightseeing={plan.sightseeing}
            chargePlan={chargePlan}
          />
        </BottomSheet>
      ) : null}
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    topOverlay: { position: "absolute", top: 0, left: 0, right: 0, paddingHorizontal: 12, gap: 10 },
    formCard: {
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      boxShadow: colors.cardShadow,
      overflow: "hidden",
    },
    sideButtons: { alignSelf: "flex-end", gap: 10 },
    sheetHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: 16,
      paddingBottom: 12,
    },
    etaMain: { fontSize: 24, fontWeight: "800" },
    etaDistance: { fontSize: 16, fontWeight: "600", color: colors.textMuted },
    sheetSub: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
    startButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: colors.brand,
      paddingHorizontal: 18,
      height: 46,
      borderRadius: RADIUS.pill,
    },
    startButtonText: { color: colors.brandText, fontWeight: "700", fontSize: 15 },
    mapsLink: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 16,
      paddingVertical: 8,
    },
    mapsLinkText: { fontSize: 13, color: colors.textSecondary, fontWeight: "600" },
  });
}
