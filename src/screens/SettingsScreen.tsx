import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useUnits } from "../context/UnitsContext";
import { useVehicle } from "../context/VehicleContext";
import {
  CONNECTOR_LABELS,
  R1_MODEL_YEARS,
  RIVIAN_ESTIMATED_PEAK_DC_KW,
  RIVIAN_MODELS,
  VEHICLE_LABELS,
  getNativeConnectorId,
} from "../constants/rivian";

export function SettingsScreen() {
  const { unit, setUnit } = useUnits();
  const { vehicle, setVehicle, modelYear, setModelYear } = useVehicle();
  const showYearPicker = vehicle === "r1t" || vehicle === "r1s";

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.sectionTitle}>Vehicle</Text>
      <View style={styles.optionGroup}>
        {RIVIAN_MODELS.map((model) => (
          <Option
            key={model}
            label={VEHICLE_LABELS[model]}
            description={`${CONNECTOR_LABELS[getNativeConnectorId(model, modelYear)]} native · up to ~${
              RIVIAN_ESTIMATED_PEAK_DC_KW[model].maxPack
            } kW DC fast charging (est., Max pack)`}
            selected={vehicle === model}
            onPress={() => setVehicle(model)}
          />
        ))}
      </View>

      {showYearPicker ? (
        <>
          <Text style={styles.subLabel}>Model year</Text>
          <View style={styles.yearRow}>
            {R1_MODEL_YEARS.map((year) => (
              <Pressable
                key={year}
                style={[styles.yearChip, year === modelYear && styles.yearChipActive]}
                onPress={() => setModelYear(year)}
              >
                <Text
                  style={[styles.yearChipText, year === modelYear && styles.yearChipTextActive]}
                >
                  {year}
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

      <Text style={styles.hint}>
        Rivian switched R1T/R1S to a native NACS port (CCS1 via Rivian's
        adapter) starting with the 2026 model year - earlier ones have a
        native CCS1 port instead (NACS via adapter). R2 always has a native
        NACS port. Either way, both connector types work on every model and
        year, so none of this changes which chargers show up - just which
        vehicle the app refers to in labels, and the native-vs-adapter info
        shown for a charger.
      </Text>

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
    </ScrollView>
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
  subLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#3A3A3A",
    paddingHorizontal: 16,
    marginTop: 14,
    marginBottom: 6,
  },
  optionGroup: { paddingHorizontal: 16, gap: 8 },
  yearRow: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 16, gap: 8 },
  yearChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#D0D0D0",
    backgroundColor: "#FFFFFF",
  },
  yearChipActive: { backgroundColor: "#0B3B36", borderColor: "#0B3B36" },
  yearChipText: { fontSize: 13, fontWeight: "600", color: "#3A3A3A" },
  yearChipTextActive: { color: "#FFFFFF" },
  hint: { fontSize: 12, color: "#6A6A6A", paddingHorizontal: 16, marginTop: 12 },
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
