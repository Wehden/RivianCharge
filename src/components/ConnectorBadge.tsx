import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Connection } from "../types";
import { RIVIAN_DC_FAST_CONNECTOR_IDS } from "../constants/rivian";
import { RADIUS, ThemeColors } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { formatPowerKW } from "../utils/format";

export function ConnectorBadge({ connection }: { connection: Connection }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const isCompatible = RIVIAN_DC_FAST_CONNECTOR_IDS.includes(connection.connectionTypeId);

  return (
    <View style={[styles.badge, isCompatible ? styles.compatible : styles.other]}>
      <Text style={styles.title}>{connection.connectionTypeTitle}</Text>
      <Text style={styles.power}>{formatPowerKW(connection.powerKW)}</Text>
      {connection.quantity ? (
        <Text style={styles.qty}>x{connection.quantity}</Text>
      ) : null}
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    badge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: RADIUS.pill,
      marginRight: 8,
      marginBottom: 8,
    },
    compatible: {
      backgroundColor: colors.successBg,
      borderWidth: 1,
      borderColor: colors.success,
    },
    other: {
      backgroundColor: colors.surfaceMuted,
      borderWidth: 1,
      borderColor: colors.border,
    },
    title: { fontWeight: "600", fontSize: 13, color: colors.textPrimary },
    power: { fontSize: 13, color: colors.textSecondary },
    qty: { fontSize: 12, color: colors.textMuted },
  });
}
