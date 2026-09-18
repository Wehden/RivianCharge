import React, { useEffect, useRef } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";
import { OsmTileLayer } from "../components/OsmTileLayer";
import { TripPlannerForm } from "../components/TripPlannerForm";
import { TripResults } from "../components/TripResults";
import { useTripPlanner } from "../hooks/useTripPlanner";
import { isRivianDCFastCompatible } from "../utils/chargerCompat";

export function TripScreen() {
  const { fromText, setFromText, toText, setToText, isPlanning, error, plan, planTrip } =
    useTripPlanner();
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    if (plan && mapRef.current) {
      mapRef.current.fitToCoordinates(plan.route.coordinates, {
        edgePadding: { top: 40, right: 40, bottom: 40, left: 40 },
        animated: true,
      });
    }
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
        route={plan?.route ?? null}
      />

      {plan ? (
        <>
          <MapView ref={mapRef} style={styles.map} mapType="none">
            <OsmTileLayer />
            <Polyline
              coordinates={plan.route.coordinates}
              strokeColor="#0B3B36"
              strokeWidth={4}
            />
            {plan.stops.map((station) => (
              <Marker
                key={`stop-${station.id}`}
                coordinate={{ latitude: station.latitude, longitude: station.longitude }}
                pinColor={isRivianDCFastCompatible(station) ? "#1F8A5C" : "#B0B0B0"}
                title={station.title}
                description={station.operatorTitle ?? undefined}
              />
            ))}
            {plan.sightseeing.map((spot) => (
              <Marker
                key={`spot-${spot.pageId}`}
                coordinate={{ latitude: spot.latitude, longitude: spot.longitude }}
                pinColor="#D9822B"
                title={spot.title}
                description="Sightseeing"
              />
            ))}
          </MapView>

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
