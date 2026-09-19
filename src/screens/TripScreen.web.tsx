import React from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { TripPlannerForm } from "../components/TripPlannerForm";
import { TripResults } from "../components/TripResults";
import { useTripPlanner } from "../hooks/useTripPlanner";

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

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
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
      {plan ? (
        <>
          <Text style={styles.webBanner}>
            Route map isn't available on web yet - showing stops as a list.
          </Text>
          <TripResults stops={plan.stops} sightseeing={plan.sightseeing} />
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F6F5" },
  webBanner: {
    backgroundColor: "#FFF4E5",
    color: "#7A4A00",
    fontSize: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
});
