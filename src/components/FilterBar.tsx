import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { FILTERABLE_CONNECTOR_TYPES } from "../constants/rivian";
import { ThemeColors } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";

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
  const { colors } = useTheme();
  const styles = createStyles(colors);
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={styles.rowLabel}>Adapter</Text>
        {FILTERABLE_CONNECTOR_TYPES.map((type) => (
          <Chip
            key={type.id}
            colors={colors}
            label={type.label}
            active={selectedConnectorIds.includes(type.id)}
            onPress={() => onToggleConnector(type.id)}
          />
        ))}
      </View>
      <View style={styles.row}>
        <Chip
          colors={colors}
          label="Sightseeing spots"
          active={showSightseeing}
          onPress={onToggleSightseeing}
        />
      </View>
    </View>
  );
}

function Chip({
  colors,
  label,
  active,
  onPress,
}: {
  colors: ThemeColors;
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const styles = createStyles(colors);
  return (
    <Pressable
      style={[styles.chip, active ? styles.chipActive : styles.chipInactive]}
      onPress={onPress}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4, gap: 6 },
    row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
    rowLabel: { fontSize: 12, color: colors.textMuted, fontWeight: "600", marginRight: 2 },
    chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
    chipActive: { backgroundColor: colors.brand, borderColor: colors.brand, boxShadow: colors.cardShadow },
    chipInactive: { backgroundColor: colors.surface, borderColor: colors.border },
    chipText: { fontSize: 13, fontWeight: "600", color: colors.textSecondary },
    chipTextActive: { color: colors.brandText },
  });
}
