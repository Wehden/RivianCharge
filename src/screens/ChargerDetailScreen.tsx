import { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { ConnectorBadge } from "../components/ConnectorBadge";
import { SightseeingCard } from "../components/SightseeingCard";
import { fetchNearbySightseeing } from "../api/wikipedia";
import { useFavorites } from "../context/FavoritesContext";
import { RootStackParamList } from "../navigation/types";
import { SightseeingSpot } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "ChargerDetail">;

export function ChargerDetailScreen({ route }: Props) {
  const { station } = route.params;
  const { isFavorite, toggleFavorite } = useFavorites();
  const [spots, setSpots] = useState<SightseeingSpot[]>([]);
  const [isLoadingSpots, setIsLoadingSpots] = useState(true);
  const [spotsError, setSpotsError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    setIsLoadingSpots(true);
    fetchNearbySightseeing({
      center: { latitude: station.latitude, longitude: station.longitude },
    })
      .then((result) => {
        if (isMounted) setSpots(result);
      })
      .catch(() => {
        if (isMounted) setSpotsError("Couldn't load nearby sightseeing spots.");
      })
      .finally(() => {
        if (isMounted) setIsLoadingSpots(false);
      });
    return () => {
      isMounted = false;
    };
  }, [station.id]);

  const openInMaps = () => {
    const url = Platform.select({
      ios: `maps://?daddr=${station.latitude},${station.longitude}`,
      android: `google.navigation:q=${station.latitude},${station.longitude}`,
      default: `https://www.google.com/maps/dir/?api=1&destination=${station.latitude},${station.longitude}`,
    });
    if (url) Linking.openURL(url);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={styles.header}>
        <Text style={styles.title}>{station.title}</Text>
        <Pressable onPress={() => toggleFavorite(station)} hitSlop={12}>
          <Text style={styles.favoriteIcon}>{isFavorite(station.id) ? "★" : "☆"}</Text>
        </Pressable>
      </View>

      {station.operatorTitle ? (
        <Text style={styles.operator}>{station.operatorTitle}</Text>
      ) : null}
      <Text style={styles.address}>
        {[station.addressLine1, station.town, station.stateOrProvince, station.postcode]
          .filter(Boolean)
          .join(", ")}
      </Text>

      {station.usageCost ? (
        <Text style={styles.cost}>Cost: {station.usageCost}</Text>
      ) : null}

      <Pressable style={styles.directionsButton} onPress={openInMaps}>
        <Text style={styles.directionsButtonText}>Directions</Text>
      </Pressable>

      <Text style={styles.sectionTitle}>Connectors</Text>
      <View style={styles.badgeRow}>
        {station.connections.length === 0 ? (
          <Text style={styles.emptyText}>No connector details reported.</Text>
        ) : (
          station.connections.map((c) => <ConnectorBadge key={c.id} connection={c} />)
        )}
      </View>

      <Text style={styles.sectionTitle}>Sightseeing nearby</Text>
      {isLoadingSpots ? (
        <ActivityIndicator style={{ marginTop: 8 }} />
      ) : spotsError ? (
        <Text style={styles.emptyText}>{spotsError}</Text>
      ) : spots.length === 0 ? (
        <Text style={styles.emptyText}>Nothing notable found nearby.</Text>
      ) : (
        spots.map((spot) => <SightseeingCard key={spot.pageId} spot={spot} />)
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F6F5" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  title: { fontSize: 22, fontWeight: "800", color: "#111", flex: 1, marginRight: 12 },
  favoriteIcon: { fontSize: 28, color: "#0B3B36" },
  operator: { fontSize: 14, color: "#3A3A3A", paddingHorizontal: 16, marginTop: 4 },
  address: { fontSize: 14, color: "#6A6A6A", paddingHorizontal: 16, marginTop: 4 },
  cost: { fontSize: 14, color: "#3A3A3A", paddingHorizontal: 16, marginTop: 8 },
  directionsButton: {
    backgroundColor: "#0B3B36",
    marginHorizontal: 16,
    marginTop: 16,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  directionsButtonText: { color: "#FFFFFF", fontWeight: "700", fontSize: 15 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111",
    paddingHorizontal: 16,
    marginTop: 24,
    marginBottom: 8,
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 16,
  },
  emptyText: { fontSize: 13, color: "#6A6A6A", paddingHorizontal: 16 },
});
