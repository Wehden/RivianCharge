import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { ChargerCard } from "../components/ChargerCard";
import { FilterBar } from "../components/FilterBar";
import { fetchNearbyChargers } from "../api/openChargeMap";
import { useCurrentLocation } from "../hooks/useCurrentLocation";
import { RootStackParamList } from "../navigation/types";
import { ChargerStation } from "../types";
import {
  CONNECTOR_IDS,
  RIVIAN_ALL_COMPATIBLE_CONNECTOR_IDS,
  RIVIAN_DC_FAST_CONNECTOR_IDS,
  USEFUL_DC_FAST_MIN_KW,
} from "../constants/rivian";
import { ThemeColors } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function ChargerListScreen() {
  const navigation = useNavigation<Nav>();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { coords, isLoading: isLocating } = useCurrentLocation();
  const [chargers, setChargers] = useState<ChargerStation[]>([]);
  const [selectedConnectorIds, setSelectedConnectorIds] = useState<number[]>([
    ...RIVIAN_DC_FAST_CONNECTOR_IDS,
  ]);
  const [showSightseeing, setShowSightseeing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!coords) return;
    setIsLoading(true);
    setError(null);

    // Fetching exactly the selected connector type(s) (rather than fetching
    // everything and filtering client-side) matters here: L2 destination
    // chargers are dense enough in some areas that they'd crowd DC fast
    // chargers out of the result cap if we fetched both and filtered after.
    const connectorIds =
      selectedConnectorIds.length > 0 ? selectedConnectorIds : RIVIAN_ALL_COMPATIBLE_CONNECTOR_IDS;
    // A minimum power floor only makes sense while L2 isn't part of the
    // selection - L2 destination charging is always well under that anyway.
    const minPowerKW =
      selectedConnectorIds.length > 0 && !selectedConnectorIds.includes(CONNECTOR_IDS.J1772)
        ? USEFUL_DC_FAST_MIN_KW
        : undefined;

    fetchNearbyChargers({
      center: coords,
      distanceKm: 60,
      connectionTypeIds: connectorIds,
      minPowerKW,
    })
      .then((result) => {
        result.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
        setChargers(result);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Couldn't load chargers. Pull down to retry.")
      )
      .finally(() => setIsLoading(false));
  }, [coords, selectedConnectorIds]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleConnector = (id: number) => {
    setSelectedConnectorIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  return (
    <View style={styles.container}>
      <FilterBar
        selectedConnectorIds={selectedConnectorIds}
        onToggleConnector={toggleConnector}
        showSightseeing={showSightseeing}
        onToggleSightseeing={() => setShowSightseeing((v) => !v)}
      />
      {showSightseeing ? (
        <Text style={styles.hint}>
          Open a charger for sightseeing spots nearby.
        </Text>
      ) : null}
      {error ? <Text style={styles.banner}>{error}</Text> : null}

      {isLocating || (isLoading && chargers.length === 0) ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.brand} />
        </View>
      ) : (
        <FlatList
          data={chargers}
          keyExtractor={(item) => String(item.id)}
          refreshControl={<RefreshControl refreshing={isLoading} onRefresh={load} />}
          contentContainerStyle={{ paddingVertical: 8 }}
          renderItem={({ item }) => (
            <ChargerCard
              station={item}
              onPress={() => navigation.navigate("ChargerDetail", { station: item })}
            />
          )}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No chargers found nearby.</Text>
          }
        />
      )}
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    centered: { flex: 1, alignItems: "center", justifyContent: "center" },
    banner: {
      backgroundColor: colors.warningBg,
      color: colors.warning,
      fontSize: 12,
      paddingHorizontal: 16,
      paddingVertical: 6,
    },
    hint: { fontSize: 12, color: colors.textMuted, paddingHorizontal: 16, paddingBottom: 4 },
    emptyText: { textAlign: "center", marginTop: 40, color: colors.textMuted },
  });
}
