import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { VEHICLE_LABELS } from "../constants/rivian";
import { useVehicle } from "../context/VehicleContext";

interface FilterBarProps {
  dcFastOnly: boolean;
  onToggleDcFastOnly: () => void;
  showSightseeing: boolean;
  onToggleSightseeing: () => void;
}

export function FilterBar({
  dcFastOnly,
  onToggleDcFastOnly,
  showSightseeing,
  onToggleSightseeing,
}: FilterBarProps) {
  const { vehicle } = useVehicle();
  return (
    <View style={styles.row}>
      <Chip
        label={`${VEHICLE_LABELS[vehicle]} fast charge only`}
        active={dcFastOnly}
        onPress={onToggleDcFastOnly}
      />
      <Chip
        label="Sightseeing spots"
        active={showSightseeing}
        onPress={onToggleSightseeing}
      />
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
  row: { flexDirection: "row", paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  chipActive: { backgroundColor: "#0B3B36", borderColor: "#0B3B36" },
  chipInactive: { backgroundColor: "#FFFFFF", borderColor: "#D0D0D0" },
  chipText: { fontSize: 13, fontWeight: "600", color: "#3A3A3A" },
  chipTextActive: { color: "#FFFFFF" },
});
