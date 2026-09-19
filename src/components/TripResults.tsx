import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { ChargerCard } from "./ChargerCard";
import { SightseeingCard } from "./SightseeingCard";
import { RootStackParamList } from "../navigation/types";
import { ChargerStation, SightseeingSpot } from "../types";
import { VEHICLE_LABELS } from "../constants/rivian";
import { ThemeColors } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useVehicle } from "../context/VehicleContext";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function TripResults({
  stops,
  sightseeing,
}: {
  stops: ChargerStation[];
  sightseeing: SightseeingSpot[];
}) {
  const navigation = useNavigation<Nav>();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { vehicle } = useVehicle();
  const vehicleLabel = VEHICLE_LABELS[vehicle];

  return (
    <View>
      <Text style={styles.sectionTitle}>
        Charging stops along the way ({stops.length})
      </Text>
      {stops.length === 0 ? (
        <Text style={styles.emptyText}>
          No {vehicleLabel}-compatible fast chargers found along this route.
        </Text>
      ) : (
        stops.map((station) => (
          <ChargerCard
            key={station.id}
            station={station}
            onPress={() => navigation.navigate("ChargerDetail", { station })}
          />
        ))
      )}

      <Text style={styles.sectionTitle}>Sightseeing along the way ({sightseeing.length})</Text>
      {sightseeing.length === 0 ? (
        <Text style={styles.emptyText}>Nothing notable found along this route.</Text>
      ) : (
        sightseeing.map((spot) => <SightseeingCard key={spot.pageId} spot={spot} />)
      )}
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    sectionTitle: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.textPrimary,
      paddingHorizontal: 16,
      marginTop: 16,
      marginBottom: 4,
    },
    emptyText: { fontSize: 13, color: colors.textMuted, paddingHorizontal: 16 },
  });
}
