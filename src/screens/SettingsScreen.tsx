import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { geocodeLocation } from "../api/routing";
import { useCurrentLocation } from "../hooks/useCurrentLocation";
import { useHomeCharger } from "../context/HomeChargerContext";
import { useUnits } from "../context/UnitsContext";
import { useVehicle } from "../context/VehicleContext";
import {
  CONNECTOR_IDS,
  CONNECTOR_LABELS,
  FILTERABLE_CONNECTOR_TYPES,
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

      <Text style={styles.sectionTitle}>Home Charger</Text>
      <HomeChargerSection />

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

function HomeChargerSection() {
  const { homeCharger, setHomeCharger } = useHomeCharger();
  const { coords: currentCoords } = useCurrentLocation();
  const [address, setAddress] = useState("");
  const [connectorId, setConnectorId] = useState<number>(CONNECTOR_IDS.J1772);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const saveAddress = async () => {
    if (!address.trim()) {
      setError("Enter an address first.");
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      const result = await geocodeLocation(address.trim());
      if (!result) {
        setError(`Couldn't find "${address.trim()}".`);
        return;
      }
      setHomeCharger({ ...result, connectorId });
      setAddress("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't look up that address.");
    } finally {
      setIsSaving(false);
    }
  };

  const useCurrentLocationAsHome = () => {
    if (!currentCoords) {
      setError("Couldn't get your current location.");
      return;
    }
    setError(null);
    setHomeCharger({ ...currentCoords, label: "Current location", connectorId });
  };

  if (homeCharger) {
    return (
      <View style={styles.homeChargerGroup}>
        <View style={styles.homeChargerSet}>
          <Text style={styles.homeChargerIcon}>🔴</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.homeChargerLabel}>
              Home charger set · {CONNECTOR_LABELS[homeCharger.connectorId]}
            </Text>
            <Text style={styles.homeChargerAddress} numberOfLines={2}>
              {homeCharger.label}
            </Text>
          </View>
        </View>
        <Pressable style={styles.removeButton} onPress={() => setHomeCharger(null)}>
          <Text style={styles.removeButtonText}>Remove</Text>
        </Pressable>
        <Text style={styles.hint}>Shown as a red pin on the map.</Text>
      </View>
    );
  }

  return (
    <View style={styles.homeChargerGroup}>
      <Text style={styles.subLabel}>Connector type</Text>
      <View style={styles.yearRow}>
        {FILTERABLE_CONNECTOR_TYPES.map((type) => (
          <Pressable
            key={type.id}
            style={[styles.yearChip, type.id === connectorId && styles.yearChipActive]}
            onPress={() => setConnectorId(type.id)}
          >
            <Text
              style={[styles.yearChipText, type.id === connectorId && styles.yearChipTextActive]}
            >
              {type.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <TextInput
        style={styles.input}
        placeholder="Home address"
        placeholderTextColor="#8A8A8A"
        value={address}
        onChangeText={setAddress}
        onSubmitEditing={saveAddress}
        returnKeyType="done"
      />
      <View style={styles.homeChargerButtonRow}>
        <Pressable style={styles.secondaryButton} onPress={useCurrentLocationAsHome}>
          <Text style={styles.secondaryButtonText}>Use my location</Text>
        </Pressable>
        <Pressable
          style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
          onPress={saveAddress}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.saveButtonText}>Save</Text>
          )}
        </Pressable>
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      <Text style={styles.hint}>
        If you have a charger installed at home, set its location here to
        show it on the map as a red pin, easy to tell apart from public
        chargers.
      </Text>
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
  homeChargerGroup: { paddingHorizontal: 16, gap: 8 },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D0D0D0",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: "#111",
  },
  homeChargerButtonRow: { flexDirection: "row", gap: 8 },
  secondaryButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#0B3B36",
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
  },
  secondaryButtonText: { color: "#0B3B36", fontWeight: "700", fontSize: 14 },
  saveButton: {
    flex: 1,
    backgroundColor: "#0B3B36",
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
  },
  saveButtonDisabled: { opacity: 0.7 },
  saveButtonText: { color: "#FFFFFF", fontWeight: "700", fontSize: 14 },
  errorText: { color: "#B00020", fontSize: 13 },
  homeChargerSet: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D0D0D0",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  homeChargerIcon: { fontSize: 20 },
  homeChargerLabel: { fontSize: 15, fontWeight: "600", color: "#111" },
  homeChargerAddress: { fontSize: 12, color: "#6A6A6A", marginTop: 2 },
  removeButton: {
    borderWidth: 1,
    borderColor: "#B00020",
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
  },
  removeButtonText: { color: "#B00020", fontWeight: "700", fontSize: 14 },
});
