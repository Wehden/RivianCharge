import Ionicons from "@expo/vector-icons/Ionicons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { RootStackParamList } from "../navigation/types";
import { geocodeLocation } from "../api/routing";
import { useCurrentLocation } from "../hooks/useCurrentLocation";
import { useHomeCharger } from "../context/HomeChargerContext";
import { ColorTheme, RADIUS, ThemeColors } from "../constants/theme";
import { ThemePreference, useTheme } from "../context/ThemeContext";
import { useNotificationsSettings } from "../context/NotificationsContext";
import { useBattery } from "../context/BatteryContext";
import { useUnits } from "../context/UnitsContext";
import { kWhPer100kmFromMilesPerKWh, milesPerKWhFromKWhPer100km } from "../utils/energy";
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

const THEME_OPTIONS: { value: ThemePreference; label: string; description: string }[] = [
  { value: "system", label: "System", description: "Match your device's setting" },
  { value: "light", label: "Light", description: "Always light" },
  { value: "dark", label: "Dark", description: "Always dark" },
];

const COLOR_THEME_OPTIONS: { value: ColorTheme; label: string; description: string; swatch: string }[] = [
  { value: "classic", label: "Classic", description: "The original Rivian forest green", swatch: "#0B3B36" },
  { value: "horizon", label: "Horizon", description: "A brighter, modern blue accent", swatch: "#0891B2" },
];

export function SettingsScreen() {
  const rootNavigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors, preference, setPreference, colorTheme, setColorTheme } = useTheme();
  const styles = createStyles(colors);
  const { unit, setUnit } = useUnits();
  const { vehicle, setVehicle, modelYear, setModelYear } = useVehicle();
  const showYearPicker = vehicle === "r1t" || vehicle === "r1s";
  const { favoriteAlertsEnabled, setFavoriteAlertsEnabled } = useNotificationsSettings();
  const [notificationsError, setNotificationsError] = useState<string | null>(null);

  const handleToggleFavoriteAlerts = async (enabled: boolean) => {
    setNotificationsError(null);
    const result = await setFavoriteAlertsEnabled(enabled);
    if (result === "unavailable") {
      setNotificationsError(
        Platform.OS === "web"
          ? "Not available in the web preview - try this in Expo Go on iOS/Android."
          : "Not available in this app build - Expo Go on Android removed local notification support in SDK 53. This needs a custom development build instead (see README)."
      );
    } else if (result === "permission-denied") {
      setNotificationsError(
        "Notifications permission was denied. Enable it for this app in your device settings to use this."
      );
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.sectionTitle}>Trips</Text>
      <Pressable
        style={styles.linkRow}
        onPress={() => rootNavigation.navigate("TripHistory")}
        accessibilityRole="button"
      >
        <Ionicons name="time-outline" size={20} color={colors.textPrimary} />
        <Text style={styles.linkRowText}>Trip history</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </Pressable>

      <Text style={styles.sectionTitle}>Appearance</Text>
      <View style={styles.optionGroup}>
        {THEME_OPTIONS.map((opt) => (
          <Option
            key={opt.value}
            colors={colors}
            label={opt.label}
            description={opt.description}
            selected={preference === opt.value}
            onPress={() => setPreference(opt.value)}
          />
        ))}
      </View>

      <Text style={styles.subLabel}>Color theme</Text>
      <View style={styles.optionGroup}>
        {COLOR_THEME_OPTIONS.map((opt) => (
          <Option
            key={opt.value}
            colors={colors}
            label={opt.label}
            description={opt.description}
            swatchColor={opt.swatch}
            selected={colorTheme === opt.value}
            onPress={() => setColorTheme(opt.value)}
          />
        ))}
      </View>

      <Text style={styles.sectionTitle}>Vehicle</Text>
      <View style={styles.optionGroup}>
        {RIVIAN_MODELS.map((model) => (
          <Option
            key={model}
            colors={colors}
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
      <HomeChargerSection colors={colors} styles={styles} />

      <Text style={styles.sectionTitle}>Battery estimate</Text>
      <BatterySection colors={colors} styles={styles} />

      <Text style={styles.sectionTitle}>Units</Text>
      <View style={styles.optionGroup}>
        <Option
          colors={colors}
          label="Kilometers"
          description="km, kW"
          selected={unit === "metric"}
          onPress={() => setUnit("metric")}
        />
        <Option
          colors={colors}
          label="Miles"
          description="mi, kW"
          selected={unit === "imperial"}
          onPress={() => setUnit("imperial")}
        />
      </View>

      <Text style={styles.sectionTitle}>Notifications</Text>
      <View style={styles.optionGroup}>
        <Option
          colors={colors}
          label="Favorite status alerts"
          description="Notify me when a favorited charger's status changes"
          selected={favoriteAlertsEnabled}
          onPress={() => handleToggleFavoriteAlerts(true)}
        />
        <Option
          colors={colors}
          label="Off"
          description="Don't send favorite status notifications"
          selected={!favoriteAlertsEnabled}
          onPress={() => handleToggleFavoriteAlerts(false)}
        />
      </View>
      {notificationsError ? <Text style={styles.errorText}>{notificationsError}</Text> : null}
      <Text style={styles.hint}>
        Checked whenever you open the Favorites tab, by re-fetching your
        favorited chargers' current status from Open Charge Map.
      </Text>

      <Text style={styles.sectionTitle}>About</Text>
      <Pressable
        style={[styles.linkRow, { marginBottom: 32 }]}
        onPress={() => rootNavigation.navigate("About")}
        accessibilityRole="button"
      >
        <Ionicons name="information-circle-outline" size={20} color={colors.textPrimary} />
        <Text style={styles.linkRowText}>About & data sources</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </Pressable>
    </ScrollView>
  );
}

function HomeChargerSection({
  colors,
  styles,
}: {
  colors: ThemeColors;
  styles: ReturnType<typeof createStyles>;
}) {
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
        placeholderTextColor={colors.textMuted}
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
            <ActivityIndicator size="small" color={colors.brandText} />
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

function BatterySection({
  colors,
  styles,
}: {
  colors: ThemeColors;
  styles: ReturnType<typeof createStyles>;
}) {
  const { unit } = useUnits();
  const { packKWh, kWhPerKm, packKWhOverride, kWhPer100kmOverride, setPackKWh, setKWhPer100km } =
    useBattery();
  const imperial = unit === "imperial";
  const effKWhPer100 = kWhPer100kmOverride ?? kWhPerKm * 100;
  const display = (n: number) => String(Math.round(n * 10) / 10);

  const [packText, setPackText] = useState(packKWhOverride != null ? display(packKWhOverride) : "");
  const [effText, setEffText] = useState(
    kWhPer100kmOverride != null
      ? display(imperial ? milesPerKWhFromKWhPer100km(kWhPer100kmOverride) : kWhPer100kmOverride)
      : ""
  );

  const commitPack = () => {
    const v = parseFloat(packText);
    if (packText.trim() === "" || Number.isNaN(v) || v < 20 || v > 250) {
      setPackText("");
      setPackKWh(null);
    } else {
      setPackKWh(v);
    }
  };
  const commitEff = () => {
    const v = parseFloat(effText);
    const valid = imperial ? v >= 0.8 && v <= 6 : v >= 8 && v <= 80;
    if (effText.trim() === "" || Number.isNaN(v) || !valid) {
      setEffText("");
      setKWhPer100km(null);
    } else {
      setKWhPer100km(imperial ? kWhPer100kmFromMilesPerKWh(v) : v);
    }
  };

  return (
    <View>
      <Text style={styles.subLabel}>Usable battery (kWh)</Text>
      <TextInput
        style={styles.input}
        keyboardType="decimal-pad"
        placeholder={`${display(packKWh)} (default estimate)`}
        placeholderTextColor={colors.textMuted}
        value={packText}
        onChangeText={setPackText}
        onEndEditing={commitPack}
      />
      <Text style={styles.subLabel}>
        Consumption ({imperial ? "miles per kWh" : "kWh per 100 km"})
      </Text>
      <TextInput
        style={styles.input}
        keyboardType="decimal-pad"
        placeholder={`${display(imperial ? milesPerKWhFromKWhPer100km(effKWhPer100) : effKWhPer100)} (default estimate)`}
        placeholderTextColor={colors.textMuted}
        value={effText}
        onChangeText={setEffText}
        onEndEditing={commitEff}
      />
      <Text style={styles.hint}>
        Used to estimate your battery level on arrival at the next charger
        during navigation. The defaults are rough guesses for your model, not
        manufacturer specs - real range varies with pack, speed, weather, and
        load, so enter your own numbers for better estimates. Leave a field
        empty to use the default.
      </Text>
    </View>
  );
}

function Option({
  colors,
  label,
  description,
  selected,
  onPress,
  swatchColor,
}: {
  colors: ThemeColors;
  label: string;
  description: string;
  selected: boolean;
  onPress: () => void;
  swatchColor?: string;
}) {
  const styles = createStyles(colors);
  return (
    <Pressable style={[styles.option, selected && styles.optionSelected]} onPress={onPress}>
      <View style={styles.optionMain}>
        {swatchColor ? <View style={[styles.swatch, { backgroundColor: swatchColor }]} /> : null}
        <View>
          <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>{label}</Text>
          <Text style={styles.optionDescription}>{description}</Text>
        </View>
      </View>
      {selected ? <Text style={styles.checkmark}>✓</Text> : null}
    </Pressable>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    linkRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      marginHorizontal: 16,
      padding: 14,
      borderRadius: RADIUS.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    linkRowText: { flex: 1, fontSize: 15, fontWeight: "600", color: colors.textPrimary },
    sectionTitle: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.textPrimary,
      paddingHorizontal: 16,
      marginTop: 20,
      marginBottom: 8,
    },
    subLabel: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.textSecondary,
      paddingHorizontal: 16,
      marginTop: 14,
      marginBottom: 6,
    },
    optionGroup: { paddingHorizontal: 16, gap: 10 },
    yearRow: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 16, gap: 8 },
    yearChip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: RADIUS.pill,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    yearChipActive: {
      backgroundColor: colors.brand,
      borderColor: colors.brand,
      boxShadow: colors.cardShadow,
    },
    yearChipText: { fontSize: 13, fontWeight: "600", color: colors.textSecondary },
    yearChipTextActive: { color: colors.brandText },
    hint: { fontSize: 12, color: colors.textMuted, paddingHorizontal: 16, marginTop: 12 },
    option: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: RADIUS.md,
      paddingHorizontal: 14,
      paddingVertical: 14,
      boxShadow: colors.cardShadow,
    },
    optionSelected: { borderColor: colors.brand, borderWidth: 2 },
    optionMain: { flexDirection: "row", alignItems: "center", gap: 12 },
    swatch: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 2,
      borderColor: colors.surface,
      boxShadow: "0px 1px 3px rgba(0, 0, 0, 0.25)",
    },
    optionLabel: { fontSize: 15, fontWeight: "600", color: colors.textPrimary },
    optionLabelSelected: { color: colors.brand },
    optionDescription: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
    checkmark: { fontSize: 18, fontWeight: "700", color: colors.brand },
    homeChargerGroup: { paddingHorizontal: 16, gap: 10 },
    input: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: RADIUS.md,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 15,
      color: colors.textPrimary,
    },
    homeChargerButtonRow: { flexDirection: "row", gap: 10 },
    secondaryButton: {
      flex: 1,
      borderWidth: 1.5,
      borderColor: colors.brand,
      borderRadius: RADIUS.md,
      paddingVertical: 12,
      alignItems: "center",
    },
    secondaryButtonText: { color: colors.brand, fontWeight: "700", fontSize: 14 },
    saveButton: {
      flex: 1,
      backgroundColor: colors.brand,
      borderRadius: RADIUS.md,
      paddingVertical: 12,
      alignItems: "center",
      boxShadow: colors.cardShadow,
    },
    saveButtonDisabled: { opacity: 0.7 },
    saveButtonText: { color: colors.brandText, fontWeight: "700", fontSize: 14 },
    errorText: { color: colors.danger, fontSize: 13 },
    homeChargerSet: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      backgroundColor: colors.surface,
      borderRadius: RADIUS.md,
      paddingHorizontal: 14,
      paddingVertical: 14,
      boxShadow: colors.cardShadow,
    },
    homeChargerIcon: { fontSize: 20 },
    homeChargerLabel: { fontSize: 15, fontWeight: "600", color: colors.textPrimary },
    homeChargerAddress: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
    removeButton: {
      borderWidth: 1.5,
      borderColor: colors.danger,
      borderRadius: RADIUS.md,
      paddingVertical: 11,
      alignItems: "center",
    },
    removeButtonText: { color: colors.danger, fontWeight: "700", fontSize: 14 },
  });
}
