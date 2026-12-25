import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useCallback, useState } from "react";
import { Alert, FlatList, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { RADIUS, ThemeColors } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useUnits } from "../context/UnitsContext";
import { RootStackParamList } from "../navigation/types";
import { TripSummaryData } from "../types";
import { formatDistanceMeters } from "../utils/format";
import { csvFileName, tripsToCsv } from "../utils/tripCsv";
import { shareCsv } from "../utils/shareCsv";
import { clearTrips, deleteTrip, loadTrips, tripId } from "../utils/tripHistory";
import { formatDuration } from "../utils/tripSummary";

function confirm(title: string, message: string, action: string, onConfirm: () => void) {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.confirm(`${title}\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: "Cancel", style: "cancel" },
    { text: action, style: "destructive", onPress: onConfirm },
  ]);
}

function formatWhen(ts: number): string {
  const d = new Date(ts);
  return `${d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })} · ${d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
}

export function TripHistoryScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { unit } = useUnits();
  const [trips, setTrips] = useState<TripSummaryData[] | null>(null);

  // Reload on focus so a trip that just ended shows up.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadTrips().then((t) => active && setTrips(t));
      return () => {
        active = false;
      };
    }, [])
  );

  if (trips == null) return <View style={styles.container} />;

  if (trips.length === 0) {
    return (
      <View style={[styles.container, styles.empty]}>
        <Ionicons name="time-outline" size={40} color={colors.textMuted} />
        <Text style={styles.emptyTitle}>No trips yet</Text>
        <Text style={styles.emptyText}>
          Trips you navigate in the app show up here after you arrive or end navigation.
        </Text>
      </View>
    );
  }

  const exportCsv = async () => {
    try {
      await shareCsv(csvFileName(), tripsToCsv(trips));
    } catch {
      Alert.alert("Couldn't export", "The trips couldn't be shared. Please try again.");
    }
  };

  const totalM = trips.reduce((sum, t) => sum + t.distanceM, 0);
  const totalS = trips.reduce((sum, t) => sum + t.durationS, 0);

  return (
    <View style={styles.container}>
      <FlatList
        data={trips}
        keyExtractor={tripId}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.totals}>
            <View style={{ flex: 1 }}>
              <Text style={styles.totalsMain}>
                {trips.length} trip{trips.length === 1 ? "" : "s"} ·{" "}
                {formatDistanceMeters(totalM, unit)}
              </Text>
              <Text style={styles.totalsSub}>{formatDuration(totalS)} driving in total</Text>
            </View>
            <Pressable
              style={styles.exportButton}
              onPress={exportCsv}
              accessibilityRole="button"
              accessibilityLabel="Export trips as CSV"
            >
              <Ionicons name="share-outline" size={16} color={colors.brandText} />
              <Text style={styles.exportText}>CSV</Text>
            </Pressable>
          </View>
        }
        ListFooterComponent={
          <Pressable
            style={styles.clearButton}
            onPress={() =>
              confirm("Clear trip history?", "This removes all saved trips.", "Clear", () =>
                clearTrips().then(() => setTrips([]))
              )
            }
          >
            <Text style={styles.clearText}>Clear history</Text>
          </Pressable>
        }
        renderItem={({ item }) => {
          const used = Math.max(0, item.startPercent - item.endPercent);
          return (
            <Pressable
              style={styles.row}
              onPress={() => navigation.navigate("TripSummary", { ...item, fromHistory: true })}
              accessibilityRole="button"
            >
              <View style={[styles.dot, !item.arrived && styles.dotEarly]}>
                <Ionicons
                  name={item.arrived ? "flag" : "stop"}
                  size={16}
                  color={item.arrived ? colors.brandText : colors.textPrimary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title} numberOfLines={1}>
                  {item.destinationLabel ?? "Trip"}
                  {item.arrived ? "" : " (ended early)"}
                </Text>
                <Text style={styles.when}>{formatWhen(item.endedAt)}</Text>
                <Text style={styles.stats}>
                  {formatDistanceMeters(item.distanceM, unit)} · {formatDuration(item.durationS)} ·
                  ~{used}% battery
                </Text>
              </View>
              <Pressable
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Delete trip"
                onPress={() =>
                  confirm("Delete this trip?", item.destinationLabel ?? "Trip", "Delete", () =>
                    deleteTrip(tripId(item)).then(setTrips)
                  )
                }
              >
                <Ionicons name="trash-outline" size={20} color={colors.textMuted} />
              </Pressable>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    list: { padding: 16, gap: 10 },
    empty: { alignItems: "center", justifyContent: "center", padding: 32, gap: 8 },
    emptyTitle: { fontSize: 18, fontWeight: "700", color: colors.textPrimary },
    emptyText: { fontSize: 14, color: colors.textMuted, textAlign: "center" },
    totals: { marginBottom: 6, flexDirection: "row", alignItems: "center", gap: 12 },
    exportButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: colors.brand,
      paddingHorizontal: 14,
      height: 38,
      borderRadius: RADIUS.pill,
    },
    exportText: { color: colors.brandText, fontWeight: "700", fontSize: 14 },
    totalsMain: { fontSize: 20, fontWeight: "800", color: colors.textPrimary },
    totalsSub: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      padding: 14,
      boxShadow: colors.cardShadow,
    },
    dot: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: colors.brand,
      alignItems: "center",
      justifyContent: "center",
    },
    dotEarly: { backgroundColor: colors.surfaceMuted },
    title: { fontSize: 16, fontWeight: "700", color: colors.textPrimary },
    when: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
    stats: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
    clearButton: { alignItems: "center", paddingVertical: 16 },
    clearText: { color: colors.danger, fontWeight: "600", fontSize: 14 },
  });
}
