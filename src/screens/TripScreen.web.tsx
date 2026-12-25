import React from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { CollapsibleSection } from "../components/CollapsibleSection";
import { TripPlannerForm } from "../components/TripPlannerForm";
import { TripResults } from "../components/TripResults";
import { ThemeColors } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useTripChargePlan } from "../hooks/useTripChargePlan";
import { ChargerStation } from "../types";
import { useTripPlanner } from "../hooks/useTripPlanner";

const NO_STOPS: ChargerStation[] = [];

export function TripScreen() {
  const { colors } = useTheme();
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
  const selectedRoute = plan?.routes[plan.selectedRouteIndex] ?? null;
  const chargePlan = useTripChargePlan(selectedRoute, plan?.stops ?? NO_STOPS);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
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
      {plan ? (
        <>
          <Text style={styles.webBanner}>
            Route map isn't available on web yet - showing stops as a list.
          </Text>
          <TripResults
              stops={plan.stops}
              sightseeing={plan.sightseeing}
              chargePlan={chargePlan}
            />
        </>
      ) : null}
    </ScrollView>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    webBanner: {
      backgroundColor: colors.warningBg,
      color: colors.warning,
      fontSize: 12,
      paddingHorizontal: 16,
      paddingVertical: 8,
    },
  });
}
