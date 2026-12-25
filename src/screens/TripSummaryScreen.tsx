import Ionicons from "@expo/vector-icons/Ionicons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RADIUS, ThemeColors } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useUnits } from "../context/UnitsContext";
import { RootStackParamList } from "../navigation/types";
import { milesPerKWhFromKWhPer100km } from "../utils/energy";
import { formatClockTime, formatDistanceMeters } from "../utils/format";
import {
  averageSpeedKmh,
  consumptionKWhPer100km,
  formatDuration,
} from "../utils/tripSummary";

type Props = NativeStackScreenProps<RootStackParamList, "TripSummary">;

export function TripSummaryScreen({ route, navigation }: Props) {
  const s = route.params;
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const insets = useSafeAreaInsets();
  const { unit } = useUnits();
  const imperial = unit === "imperial";

  const speedUnit = imperial ? "mph" : "km/h";
  const toSpeed = (kmh: number) => Math.round(imperial ? kmh / 1.609344 : kmh);
  const avg = averageSpeedKmh(s.distanceM, s.durationS);
  const per100 = consumptionKWhPer100km(s.energyKWh, s.distanceM);
  const efficiency =
    per100 == null
      ? "-"
      : imperial
        ? `${milesPerKWhFromKWhPer100km(per100).toFixed(1)} mi/kWh`
        : `${per100.toFixed(1)} kWh/100km`;
  const usedPercent = Math.max(0, s.startPercent - s.endPercent);

  const stats: { label: string; value: string }[] = [
    { label: "Time", value: formatDuration(s.durationS) },
    { label: "Distance", value: formatDistanceMeters(s.distanceM, unit) },
    { label: "Average speed", value: avg == null ? "-" : `${toSpeed(avg)} ${speedUnit}` },
    {
      label: "Top speed",
      value: s.maxSpeedKmh == null ? "-" : `${toSpeed(s.maxSpeedKmh)} ${speedUnit}`,
    },
    { label: "Energy used", value: `~${s.energyKWh.toFixed(1)} kWh` },
    { label: "Efficiency", value: efficiency },
  ];

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 100 },
        ]}
      >
        <View style={[styles.badge, !s.arrived && styles.badgeEarly]}>
          <Ionicons
            name={s.arrived ? "flag" : "stop"}
            size={30}
            color={s.arrived ? colors.brandText : colors.textPrimary}
          />
        </View>
        <Text style={styles.title}>{s.arrived ? "You've arrived" : "Trip ended early"}</Text>
        <Text style={styles.subtitle}>
          {s.destinationLabel ? `${s.destinationLabel} · ` : ""}
          {formatClockTime(s.endedAt)}
        </Text>

        <View style={styles.batteryCard}>
          <Text style={styles.cardLabel}>Battery (estimated)</Text>
          <View style={styles.batteryRow}>
            <Text style={styles.batteryValue}>{s.startPercent}%</Text>
            <Ionicons name="arrow-forward" size={22} color={colors.textMuted} />
            <Text style={styles.batteryValue}>{s.endPercent}%</Text>
          </View>
          <Text style={styles.cardNote}>
            About {usedPercent} points used driving
            {s.plannedStopsPassed > 0
              ? `. You passed ${s.plannedStopsPassed} planned charging stop${s.plannedStopsPassed === 1 ? "" : "s"}; charging added there isn't counted.`
              : "."}
          </Text>
        </View>

        <View style={styles.grid}>
          {stats.map((stat) => (
            <View key={stat.label} style={styles.stat}>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.footnote}>
          Distance and speed come from GPS fixes while the app was tracking. Energy and battery
          are estimates from your battery settings, not readings from the vehicle.
        </Text>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Pressable
          style={styles.doneButton}
          onPress={() => (s.fromHistory ? navigation.goBack() : navigation.popTo("Tabs"))}
          accessibilityRole="button"
        >
          <Text style={styles.doneText}>{s.fromHistory ? "Back" : "Done"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { paddingHorizontal: 20, alignItems: "center" },
    badge: {
      width: 68,
      height: 68,
      borderRadius: 34,
      backgroundColor: colors.brand,
      alignItems: "center",
      justifyContent: "center",
    },
    badgeEarly: { backgroundColor: colors.surfaceMuted },
    title: { fontSize: 26, fontWeight: "800", color: colors.textPrimary, marginTop: 14 },
    subtitle: { fontSize: 14, color: colors.textMuted, marginTop: 4, textAlign: "center" },
    batteryCard: {
      alignSelf: "stretch",
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      padding: 16,
      marginTop: 24,
      boxShadow: colors.cardShadow,
    },
    cardLabel: { fontSize: 13, fontWeight: "600", color: colors.textMuted },
    batteryRow: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 6 },
    batteryValue: { fontSize: 34, fontWeight: "800", color: colors.textPrimary },
    cardNote: { fontSize: 13, color: colors.textSecondary, marginTop: 6 },
    grid: {
      alignSelf: "stretch",
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 10,
      marginTop: 12,
    },
    stat: {
      flexBasis: "48%",
      flexGrow: 1,
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      padding: 14,
      boxShadow: colors.cardShadow,
    },
    statValue: { fontSize: 18, fontWeight: "800", color: colors.textPrimary },
    statLabel: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
    footnote: { fontSize: 12, color: colors.textMuted, marginTop: 16, textAlign: "center" },
    footer: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      paddingHorizontal: 20,
      paddingTop: 12,
      backgroundColor: colors.background,
    },
    doneButton: {
      height: 52,
      borderRadius: RADIUS.pill,
      backgroundColor: colors.brand,
      alignItems: "center",
      justifyContent: "center",
    },
    doneText: { color: colors.brandText, fontSize: 16, fontWeight: "700" },
  });
}
