import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { RouteInfo } from "../types";
import { RADIUS, ThemeColors } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useUnits } from "../context/UnitsContext";
import { formatDistanceKm } from "../utils/format";

interface TripPlannerFormProps {
  fromText: string;
  onChangeFromText: (text: string) => void;
  toText: string;
  onChangeToText: (text: string) => void;
  onPlan: () => void;
  isPlanning: boolean;
  error: string | null;
  routes: RouteInfo[];
  selectedRouteIndex: number;
  onSelectRoute: (index: number) => void;
  isSwitchingRoute: boolean;
}

export function TripPlannerForm({
  fromText,
  onChangeFromText,
  toText,
  onChangeToText,
  onPlan,
  isPlanning,
  error,
  routes,
  selectedRouteIndex,
  onSelectRoute,
  isSwitchingRoute,
}: TripPlannerFormProps) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { unit } = useUnits();
  const route = routes[selectedRouteIndex] ?? null;
  const fastestIndex = routes.reduce(
    (best, r, i) => (r.durationMin < routes[best].durationMin ? i : best),
    0
  );

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        placeholder="From (leave blank to use your location)"
        placeholderTextColor={colors.textMuted}
        value={fromText}
        onChangeText={onChangeFromText}
        returnKeyType="next"
      />
      <TextInput
        style={styles.input}
        placeholder="To"
        placeholderTextColor={colors.textMuted}
        value={toText}
        onChangeText={onChangeToText}
        returnKeyType="go"
        onSubmitEditing={onPlan}
      />
      <Pressable
        style={[styles.button, isPlanning && styles.buttonDisabled]}
        onPress={onPlan}
        disabled={isPlanning}
      >
        {isPlanning ? (
          <ActivityIndicator size="small" color={colors.brandText} />
        ) : (
          <Text style={styles.buttonText}>Plan Route</Text>
        )}
      </Pressable>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {routes.length > 1 ? (
        <View style={styles.routeRow}>
          {routes.map((r, i) => {
            const isSelected = i === selectedRouteIndex;
            const label = i === fastestIndex ? "Fastest" : "Alternate";
            return (
              <Pressable
                key={i}
                style={[styles.routeChip, isSelected && styles.routeChipActive]}
                onPress={() => onSelectRoute(i)}
                disabled={isSwitchingRoute}
              >
                <Text style={[styles.routeChipText, isSelected && styles.routeChipTextActive]}>
                  {label} · {formatDuration(r.durationMin)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {isSwitchingRoute ? (
        <ActivityIndicator size="small" color={colors.brand} style={{ alignSelf: "flex-start" }} />
      ) : route ? (
        <>
          <Text style={styles.summary}>
            {formatDistanceKm(route.distanceKm, unit)} · {formatDuration(route.durationMin)}
          </Text>
          {route.ferrySegments.map((ferry, i) => (
            <Text key={i} style={styles.ferry}>
              ⛴ Includes {ferry.name} · {formatDuration(ferry.durationMin)} crossing
            </Text>
          ))}
        </>
      ) : null}
    </View>
  );
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hours === 0) return `${mins} min`;
  return `${hours} hr ${mins} min`;
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8, gap: 10 },
    input: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.md,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 15,
      color: colors.textPrimary,
    },
    button: {
      backgroundColor: colors.brand,
      borderRadius: RADIUS.md,
      paddingVertical: 13,
      alignItems: "center",
      boxShadow: colors.cardShadow,
    },
    buttonDisabled: { opacity: 0.7 },
    buttonText: { color: colors.brandText, fontWeight: "700", fontSize: 15 },
    error: { color: colors.danger, fontSize: 13 },
    routeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    routeChip: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    routeChipActive: { backgroundColor: colors.brand, borderColor: colors.brand, boxShadow: colors.cardShadow },
    routeChipText: { fontSize: 13, fontWeight: "600", color: colors.textSecondary },
    routeChipTextActive: { color: colors.brandText },
    summary: { fontSize: 14, fontWeight: "600", color: colors.textSecondary },
    ferry: { fontSize: 13, color: colors.accentBlue, fontWeight: "600" },
  });
}
