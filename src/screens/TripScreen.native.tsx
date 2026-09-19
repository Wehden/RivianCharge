import React, { useEffect, useMemo, useRef } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { LeafletMap, LeafletMapHandle, LeafletMarkerData } from "../components/LeafletMap";
import { TripPlannerForm } from "../components/TripPlannerForm";
import { TripResults } from "../components/TripResults";
import { ThemeColors } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useTripPlanner } from "../hooks/useTripPlanner";
import { isRivianDCFastCompatible } from "../utils/chargerCompat";

export function TripScreen() {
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

  useEffect(() => {
    if (selectedRoute) mapRef.current?.fitToCoordinates(selectedRoute.coordinates);
  }, [selectedRoute]);

  const markers: LeafletMarkerData[] = useMemo(() => {
    if (!plan) return [];
    const stopMarkers: LeafletMarkerData[] = plan.stops.map((station) => ({
      id: `stop-${station.id}`,
      latitude: station.latitude,
      longitude: station.longitude,
      color: isRivianDCFastCompatible(station) ? colors.success : colors.textMuted,
      title: station.title,
      subtitle: station.operatorTitle ?? undefined,
    }));
    const spotMarkers: LeafletMarkerData[] = plan.sightseeing.map((spot) => ({
      id: `spot-${spot.pageId}`,
      latitude: spot.latitude,
      longitude: spot.longitude,
      color: colors.accentOrange,
      title: spot.title,
      subtitle: "Sightseeing",
    }));
    return [...stopMarkers, ...spotMarkers];
  }, [plan, colors]);

  return (
    <View style={styles.container}>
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

          <ScrollView style={styles.results} contentContainerStyle={{ paddingBottom: 40 }}>
            <TripResults stops={plan.stops} sightseeing={plan.sightseeing} />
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
  });
}
