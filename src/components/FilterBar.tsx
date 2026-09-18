import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { FILTERABLE_CONNECTOR_TYPES } from "../constants/rivian";

interface FilterBarProps {
  selectedConnectorIds: number[];
  onToggleConnector: (id: number) => void;
  showSightseeing: boolean;
  onToggleSightseeing: () => void;
}

export function FilterBar({
  selectedConnectorIds,
  onToggleConnector,
  showSightseeing,
  onToggleSightseeing,
}: FilterBarProps) {
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Adapter</Text>
        {FILTERABLE_CONNECTOR_TYPES.map((type) => (
          <Chip
            key={type.id}
            label={type.label}
            active={selectedConnectorIds.includes(type.id)}
            onPress={() => onToggleConnector(type.id)}
          />
        ))}
      </View>
      <View style={styles.row}>
        <Chip
          label="Sightseeing spots"
          active={showSightseeing}
          onPress={onToggleSightseeing}
        />
      </View>
    </View>
  );
}

function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={[styles.chip, active ? styles.chipActive : styles.chipInactive]}
      onPress={onPress}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4, gap: 6 },
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  rowLabel: { fontSize: 12, color: "#6A6A6A", fontWeight: "600", marginRight: 2 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  chipActive: { backgroundColor: "#0B3B36", borderColor: "#0B3B36" },
  chipInactive: { backgroundColor: "#FFFFFF", borderColor: "#D0D0D0" },
  chipText: { fontSize: 13, fontWeight: "600", color: "#3A3A3A" },
  chipTextActive: { color: "#FFFFFF" },
});
