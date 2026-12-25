import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useEffect, useMemo, useRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LeafletMap, LeafletMapHandle, LeafletMarkerData } from "../components/LeafletMap";
import { CollapsibleSection } from "../components/CollapsibleSection";
import { TripPlannerForm } from "../components/TripPlannerForm";
import { TripResults } from "../components/TripResults";
import { RADIUS, ThemeColors } from "../constants/theme";
import { ChargerStation } from "../types";
import { useTheme } from "../context/ThemeContext";
import { RootStackParamList } from "../navigation/types";
import { useTripChargePlan } from "../hooks/useTripChargePlan";
import { formatClockTime } from "../utils/format";
import { buildPlanMarkers } from "../utils/planMarkers";
import { useTripPlanner } from "../hooks/useTripPlanner";
import { isRivianDCFastCompatible } from "../utils/chargerCompat";
import { openNavigation } from "../utils/navigation";

const NO_STOPS: ChargerStation[] = [];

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

  return (
    <View style={styles.container}>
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

      {plan && selectedRoute ? (
        <>
          <LeafletMap
            ref={mapRef}
            style={styles.map}
            initialCenter={selectedRoute.coordinates[0]}
            initialZoom={6}
            initialPolylineColor={colors.brand}
            initialScheme={scheme}
            initialSurfaceColor={colors.surface}
            initialTextColor={colors.textPrimary}
            markers={markers}
            polyline={selectedRoute.coordinates}
          />

          <View style={styles.navRow}>
            <Pressable
              style={[styles.navButton, { flex: 1 }]}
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
              <Text style={styles.navButtonText}>Start navigation</Text>
            </Pressable>
            <Pressable
              style={[styles.navButton, styles.navButtonSecondary]}
              onPress={() => {
                const coords = selectedRoute.coordinates;
                openNavigation(
                  coords[coords.length - 1],
                  plan.stops.map((s) => ({ latitude: s.latitude, longitude: s.longitude }))
                );
              }}
            >
              <Text style={styles.navButtonSecondaryText}>Open in Maps</Text>
            </Pressable>
          </View>

          <ScrollView style={styles.results} contentContainerStyle={{ paddingBottom: 40 }}>
            <TripResults
              stops={plan.stops}
              sightseeing={plan.sightseeing}
              chargePlan={chargePlan}
            />
          </ScrollView>
        </>
      ) : null}
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    map: { height: 260 },
    results: { flex: 1 },
    navRow: { flexDirection: "row", gap: 10, marginHorizontal: 16, marginTop: 12 },
    navButtonSecondary: { backgroundColor: colors.surfaceMuted, paddingHorizontal: 16 },
    navButtonSecondaryText: { color: colors.textPrimary, fontWeight: "700", fontSize: 15 },
    navButton: {
      backgroundColor: colors.brand,
      paddingVertical: 13,
      borderRadius: RADIUS.md,
      alignItems: "center",
    },
    navButtonText: { color: colors.brandText, fontWeight: "700", fontSize: 15 },
  });
}
