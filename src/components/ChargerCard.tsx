import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ChargerStation } from "../types";
import { RADIUS, ThemeColors } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useUnits } from "../context/UnitsContext";
import { useVehicle } from "../context/VehicleContext";
import { VEHICLE_LABELS } from "../constants/rivian";
import { formatDistanceKm, formatPowerKW } from "../utils/format";
import { bestRivianPowerKW, isRivianDCFastCompatible } from "../utils/chargerCompat";

export function ChargerCard({
  station,
  onPress,
}: {
  station: ChargerStation;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { unit } = useUnits();
  const { vehicle } = useVehicle();
  const vehicleLabel = VEHICLE_LABELS[vehicle];
  const compatible = isRivianDCFastCompatible(station);
  const power = bestRivianPowerKW(station);

  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={1}>
          {station.title}
        </Text>
        {station.distanceKm != null ? (
          <Text style={styles.distance}>{formatDistanceKm(station.distanceKm, unit)}</Text>
        ) : null}
      </View>
      {station.operatorTitle ? (
        <Text style={styles.subtitle} numberOfLines={1}>
          {station.operatorTitle}
        </Text>
      ) : null}
      <Text style={styles.address} numberOfLines={1}>
        {[station.addressLine1, station.town, station.stateOrProvince]
          .filter(Boolean)
          .join(", ")}
      </Text>
      <View style={styles.footer}>
        <View
          style={[
            styles.compatPill,
            compatible ? styles.compatPillYes : styles.compatPillNo,
          ]}
        >
          <Text style={styles.compatPillText}>
            {compatible
              ? `${vehicleLabel} fast charge · ${formatPowerKW(power)}`
              : `No DC fast for ${vehicleLabel}`}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      padding: 16,
      marginHorizontal: 16,
      marginVertical: 7,
      boxShadow: colors.cardShadow,
    },
    header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    title: { fontSize: 16, fontWeight: "700", color: colors.textPrimary, flexShrink: 1 },
    distance: { fontSize: 13, color: colors.textMuted, marginLeft: 8 },
    subtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
    address: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
    footer: { flexDirection: "row", marginTop: 10 },
    compatPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: RADIUS.pill },
    compatPillYes: { backgroundColor: colors.success },
    compatPillNo: { backgroundColor: colors.textMuted },
    compatPillText: { color: colors.brandText, fontSize: 12, fontWeight: "600" },
  });
}
