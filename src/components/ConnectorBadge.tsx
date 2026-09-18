import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Connection } from "../types";
import { RIVIAN_DC_FAST_CONNECTOR_IDS } from "../constants/rivian";
import { formatPowerKW } from "../utils/format";

export function ConnectorBadge({ connection }: { connection: Connection }) {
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

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  compatible: {
    backgroundColor: "#E4F5EC",
    borderWidth: 1,
    borderColor: "#1F8A5C",
  },
  other: {
    backgroundColor: "#F1F1F1",
    borderWidth: 1,
    borderColor: "#D0D0D0",
  },
  title: { fontWeight: "600", fontSize: 13, color: "#1A1A1A" },
  power: { fontSize: 13, color: "#3A3A3A" },
  qty: { fontSize: 12, color: "#6A6A6A" },
});
