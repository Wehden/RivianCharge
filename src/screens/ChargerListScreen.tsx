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
import { RIVIAN_DC_FAST_CONNECTOR_IDS, USEFUL_DC_FAST_MIN_KW } from "../constants/rivian";
import { isRivianDCFastCompatible } from "../utils/chargerCompat";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function ChargerListScreen() {
  const navigation = useNavigation<Nav>();
  const { coords, isLoading: isLocating } = useCurrentLocation();
  const [chargers, setChargers] = useState<ChargerStation[]>([]);
  const [dcFastOnly, setDcFastOnly] = useState(true);
  const [showSightseeing, setShowSightseeing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!coords) return;
    setIsLoading(true);
    setError(null);
    fetchNearbyChargers({
      center: coords,
      distanceKm: 60,
      connectionTypeIds: RIVIAN_DC_FAST_CONNECTOR_IDS,
      minPowerKW: USEFUL_DC_FAST_MIN_KW,
    })
      .then((result) => {
        result.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
        setChargers(result);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Couldn't load chargers. Pull down to retry.")
      )
      .finally(() => setIsLoading(false));
  }, [coords]);

  useEffect(() => {
    load();
  }, [load]);

  const visibleChargers = dcFastOnly ? chargers.filter(isRivianDCFastCompatible) : chargers;

  return (
    <View style={styles.container}>
      <FilterBar
        dcFastOnly={dcFastOnly}
        onToggleDcFastOnly={() => setDcFastOnly((v) => !v)}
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
          <ActivityIndicator size="large" color="#0B3B36" />
        </View>
      ) : (
        <FlatList
          data={visibleChargers}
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F6F5" },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  banner: {
    backgroundColor: "#FFF4E5",
    color: "#7A4A00",
    fontSize: 12,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  hint: { fontSize: 12, color: "#6A6A6A", paddingHorizontal: 16, paddingBottom: 4 },
  emptyText: { textAlign: "center", marginTop: 40, color: "#6A6A6A" },
});
