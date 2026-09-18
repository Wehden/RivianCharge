import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useUnits } from "../context/UnitsContext";

export function SettingsScreen() {
  const { unit, setUnit } = useUnits();

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Units</Text>
      <View style={styles.optionGroup}>
        <Option
          label="Kilometers"
          description="km, kW"
          selected={unit === "metric"}
          onPress={() => setUnit("metric")}
        />
        <Option
          label="Miles"
          description="mi, kW"
          selected={unit === "imperial"}
          onPress={() => setUnit("imperial")}
        />
      </View>
    </View>
  );
}

function Option({
  label,
  description,
  selected,
  onPress,
}: {
  label: string;
  description: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable style={[styles.option, selected && styles.optionSelected]} onPress={onPress}>
      <View>
        <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>{label}</Text>
        <Text style={styles.optionDescription}>{description}</Text>
      </View>
      {selected ? <Text style={styles.checkmark}>✓</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F6F5" },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111",
    paddingHorizontal: 16,
    marginTop: 20,
    marginBottom: 8,
  },
  optionGroup: { paddingHorizontal: 16, gap: 8 },
  option: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D0D0D0",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  optionSelected: { borderColor: "#0B3B36", borderWidth: 2 },
  optionLabel: { fontSize: 15, fontWeight: "600", color: "#111" },
  optionLabelSelected: { color: "#0B3B36" },
  optionDescription: { fontSize: 12, color: "#6A6A6A", marginTop: 2 },
  checkmark: { fontSize: 18, fontWeight: "700", color: "#0B3B36" },
});
