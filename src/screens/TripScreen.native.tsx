import React, { useEffect, useMemo, useRef } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { LeafletMap, LeafletMapHandle, LeafletMarkerData } from "../components/LeafletMap";
import { TripPlannerForm } from "../components/TripPlannerForm";
import { TripResults } from "../components/TripResults";
import { useTripPlanner } from "../hooks/useTripPlanner";
import { isRivianDCFastCompatible } from "../utils/chargerCompat";

export function TripScreen() {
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
      color: isRivianDCFastCompatible(station) ? "#1F8A5C" : "#B0B0B0",
      title: station.title,
      subtitle: station.operatorTitle ?? undefined,
    }));
    const spotMarkers: LeafletMarkerData[] = plan.sightseeing.map((spot) => ({
      id: `spot-${spot.pageId}`,
      latitude: spot.latitude,
      longitude: spot.longitude,
      color: "#D9822B",
      title: spot.title,
      subtitle: "Sightseeing",
    }));
    return [...stopMarkers, ...spotMarkers];
  }, [plan]);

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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F6F5" },
  map: { height: 260 },
  results: { flex: 1 },
});
