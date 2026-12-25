import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { ChargerCard } from "./ChargerCard";
import { SightseeingCard } from "./SightseeingCard";
import { CollapsibleSection } from "./CollapsibleSection";
import { RootStackParamList } from "../navigation/types";
import { ChargerStation, SightseeingSpot } from "../types";
import { TripChargePlan } from "../hooks/useTripChargePlan";
import { useUnits } from "../context/UnitsContext";
import { formatDistanceMeters } from "../utils/format";
import { VEHICLE_LABELS } from "../constants/rivian";
import { RADIUS, ThemeColors } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useVehicle } from "../context/VehicleContext";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function TripResults({
  stops,
  sightseeing,
  chargePlan,
}: {
  stops: ChargerStation[];
  sightseeing: SightseeingSpot[];
  /** The trip's charging plan (owned by the screen so the map can show it too). */
  chargePlan?: TripChargePlan | null;
}) {
  const navigation = useNavigation<Nav>();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { vehicle } = useVehicle();
  const vehicleLabel = VEHICLE_LABELS[vehicle];
  const { unit } = useUnits();
  const plan = chargePlan ?? null;
  const placedById = new Map((plan?.placed ?? []).map((p) => [p.station.id, p]));
  const fmtDuration = (min: number) => {
    const total = Math.round(min);
    const h = Math.floor(total / 60);
    return h > 0 ? `${h} h ${total % 60} min` : `${total} min`;
  };
  const destPct = plan?.destinationPercent ?? 0;
  const pctColor = (pct: number) =>
    pct < 5 ? colors.danger : pct < 10 ? colors.warning : colors.textPrimary;

  return (
    <View>
      {plan && stops.length > 0 ? (
        <View style={styles.planCard}>
          <CollapsibleSection
            id="trip-plan"
            inset={0}
            title="Charging plan"
            summary={`${plan.plannedCount} planned · arrive ${
              destPct < 0 ? "0%" : `~${Math.round(destPct)}%`
            }`}
          >
          <View style={styles.planRow}>
            <Text style={styles.planLabel}>Starting battery</Text>
            <Stepper
              colors={colors}
              value={`${plan.startPercent}%`}
              onMinus={() => plan.setStartPercent(plan.startPercent - 5)}
              onPlus={() => plan.setStartPercent(plan.startPercent + 5)}
            />
          </View>
          <View style={styles.planRow}>
            <Text style={styles.planLabel}>Charge to</Text>
            <Stepper
              colors={colors}
              value={`${plan.chargeTarget}%`}
              onMinus={() => plan.changeChargeTarget(-10)}
              onPlus={() => plan.changeChargeTarget(10)}
            />
          </View>
          <Text style={styles.planSummary}>
            {plan.plannedCount === 0
              ? "No charging planned - tap a stop below to plan a charge."
              : `${plan.plannedCount} planned stop${plan.plannedCount === 1 ? "" : "s"} · ~${Math.round(plan.totalChargeMin)} min charging`}
          </Text>
          <Text style={styles.planSummary}>
            Total ~{fmtDuration(plan.driveMin + plan.totalChargeMin)} · arrive with{" "}
            <Text style={{ fontWeight: "700", color: pctColor(destPct) }}>
              {destPct < 0 ? "0% (may not reach)" : `~${Math.round(destPct)}%`}
            </Text>
          </Text>
          <Text style={styles.planHint}>
            Estimate from your battery settings; shared with navigation.
          </Text>
          </CollapsibleSection>
        </View>
      ) : null}

      <CollapsibleSection
        id="trip-stops"
        title={`Charging stops along the way (${stops.length})`}
      >
      {stops.length === 0 ? (
        <Text style={styles.emptyText}>
          No {vehicleLabel}-compatible fast chargers found along this route.
        </Text>
      ) : (
        stops.map((station) => {
          const placement = placedById.get(station.id);
          return (
            <View key={station.id}>
              <ChargerCard
                station={station}
                onPress={() => navigation.navigate("ChargerDetail", { station })}
              />
              {plan && placement ? (
                <Pressable
                  style={[styles.planToggle, placement.plannedTarget != null && styles.planToggleOn]}
                  onPress={() => plan.togglePlanned(station.id)}
                >
                  <Ionicons
                    name={placement.plannedTarget != null ? "flash" : "flash-outline"}
                    size={15}
                    color={placement.plannedTarget != null ? colors.brandText : colors.success}
                  />
                  <Text
                    style={[
                      styles.planToggleText,
                      placement.plannedTarget != null && { color: colors.brandText },
                    ]}
                  >
                    {formatDistanceMeters(placement.distanceM, unit)} in ·{" "}
                    {placement.arrivalPercent < 0
                      ? "can't reach"
                      : `arrive ~${Math.round(placement.arrivalPercent)}%`}
                    {placement.plannedTarget != null
                      ? ` · charging to ${placement.plannedTarget}% (~${Math.round(placement.chargeMin)} min)`
                      : " · tap to plan a charge"}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          );
        })
      )}
      </CollapsibleSection>

      <CollapsibleSection
        id="trip-sightseeing"
        title={`Sightseeing along the way (${sightseeing.length})`}
      >
        {sightseeing.length === 0 ? (
          <Text style={styles.emptyText}>Nothing notable found along this route.</Text>
        ) : (
          sightseeing.map((spot) => <SightseeingCard key={spot.pageId} spot={spot} />)
        )}
      </CollapsibleSection>
    </View>
  );
}

function Stepper({
  colors,
  value,
  onMinus,
  onPlus,
}: {
  colors: ThemeColors;
  value: string;
  onMinus: () => void;
  onPlus: () => void;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <Pressable onPress={onMinus} hitSlop={8}>
        <Ionicons name="remove-circle-outline" size={24} color={colors.textSecondary} />
      </Pressable>
      <Text style={{ fontSize: 15, fontWeight: "700", color: colors.textPrimary, minWidth: 44, textAlign: "center" }}>
        {value}
      </Text>
      <Pressable onPress={onPlus} hitSlop={8}>
        <Ionicons name="add-circle-outline" size={24} color={colors.textSecondary} />
      </Pressable>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    sectionTitle: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.textPrimary,
      paddingHorizontal: 16,
      marginTop: 16,
      marginBottom: 4,
    },
    planCard: {
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      paddingHorizontal: 16,
      paddingBottom: 12,
      marginHorizontal: 16,
      marginTop: 12,
      marginBottom: 6,
      boxShadow: colors.cardShadow,
    },
    planRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 4,
    },
    planLabel: { fontSize: 14, color: colors.textSecondary },
    planSummary: { fontSize: 14, color: colors.textPrimary, marginTop: 8 },
    planHint: { fontSize: 12, color: colors.textMuted, marginTop: 8 },
    planToggle: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginHorizontal: 16,
      marginTop: -2,
      marginBottom: 8,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: RADIUS.md,
      backgroundColor: colors.successBg,
    },
    planToggleOn: { backgroundColor: colors.brand },
    planToggleText: { flex: 1, fontSize: 12, fontWeight: "600", color: colors.textPrimary },
    emptyText: { fontSize: 13, color: colors.textMuted, paddingHorizontal: 16 },
  });
}
