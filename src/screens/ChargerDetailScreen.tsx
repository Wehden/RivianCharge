import { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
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
import { RADIUS, ThemeColors } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useVehicle } from "../context/VehicleContext";
import { VEHICLE_LABELS, getNativeConnectorId } from "../constants/rivian";
import { RootStackParamList } from "../navigation/types";
import { SightseeingSpot } from "../types";
import { getRivianCompatibleConnections } from "../utils/chargerCompat";
import { formatPowerKW } from "../utils/format";
import { openNavigation } from "../utils/navigation";

type Props = NativeStackScreenProps<RootStackParamList, "ChargerDetail">;

export function ChargerDetailScreen({ route, navigation }: Props) {
  const { station } = route.params;
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { isFavorite, toggleFavorite } = useFavorites();
  const { vehicle, modelYear } = useVehicle();
  const vehicleLabel =
    vehicle === "r2" ? "R2" : `${modelYear} ${VEHICLE_LABELS[vehicle]}`;
  const nativeConnectorId = getNativeConnectorId(vehicle, modelYear);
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

  const openInMaps = () =>
    openNavigation({ latitude: station.latitude, longitude: station.longitude });

  const compatibleConnections = getRivianCompatibleConnections(station);
  const isCompatible = compatibleConnections.length > 0;
  const bestConnection = compatibleConnections.reduce<(typeof compatibleConnections)[number] | null>(
    (best, c) => ((c.powerKW ?? 0) > (best?.powerKW ?? 0) ? c : best),
    null
  );
  const otherConnectorTitles = Array.from(
    new Set(
      station.connections
        .filter((c) => !compatibleConnections.includes(c))
        .map((c) => c.connectionTypeTitle)
    )
  );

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

      <View style={[styles.compatBanner, isCompatible ? styles.compatBannerYes : styles.compatBannerNo]}>
        <Text
          style={[
            styles.compatBannerIcon,
            { color: isCompatible ? colors.success : colors.danger },
          ]}
        >
          {isCompatible ? "✓" : "✕"}
        </Text>
        <View style={styles.compatBannerText}>
          <Text style={styles.compatBannerTitle}>
            {isCompatible ? `Compatible with your ${vehicleLabel}` : `Not compatible with your ${vehicleLabel}`}
          </Text>
          <Text style={styles.compatBannerSubtitle}>
            {isCompatible
              ? `DC fast charge via ${bestConnection?.connectionTypeTitle} (${
                  bestConnection?.connectionTypeId === nativeConnectorId
                    ? "native"
                    : "adapter needed"
                }) · up to ${formatPowerKW(bestConnection?.powerKW ?? null)}`
              : otherConnectorTitles.length > 0
                ? `No CCS1 or NACS port here - only ${otherConnectorTitles.join(", ")}`
                : "No CCS1 or NACS port reported here"}
          </Text>
        </View>
      </View>

      {Platform.OS !== "web" ? (
        <Pressable
          style={styles.directionsButton}
          onPress={() =>
            navigation.navigate("Navigation", {
              destination: { latitude: station.latitude, longitude: station.longitude },
              destinationLabel: station.title,
            })
          }
        >
          <Text style={styles.directionsButtonText}>Start navigation</Text>
        </Pressable>
      ) : null}
      <Pressable
        style={[
          styles.directionsButton,
          Platform.OS !== "web" && styles.directionsButtonSecondary,
        ]}
        onPress={openInMaps}
      >
        <Text
          style={[
            styles.directionsButtonText,
            Platform.OS !== "web" && { color: colors.textPrimary },
          ]}
        >
          Open in Maps
        </Text>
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

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      paddingHorizontal: 16,
      paddingTop: 16,
    },
    title: { fontSize: 22, fontWeight: "800", color: colors.textPrimary, flex: 1, marginRight: 12 },
    favoriteIcon: { fontSize: 28, color: colors.brand },
    operator: { fontSize: 14, color: colors.textSecondary, paddingHorizontal: 16, marginTop: 4 },
    address: { fontSize: 14, color: colors.textMuted, paddingHorizontal: 16, marginTop: 4 },
    cost: { fontSize: 14, color: colors.textSecondary, paddingHorizontal: 16, marginTop: 8 },
    compatBanner: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 10,
      marginHorizontal: 16,
      marginTop: 16,
      padding: 14,
      borderRadius: RADIUS.lg,
      boxShadow: colors.cardShadow,
    },
    compatBannerYes: { backgroundColor: colors.successBg },
    compatBannerNo: { backgroundColor: colors.surfaceMuted },
    compatBannerIcon: { fontSize: 18, fontWeight: "700", marginTop: 1 },
    compatBannerText: { flex: 1 },
    compatBannerTitle: { fontSize: 15, fontWeight: "700", color: colors.textPrimary },
    compatBannerSubtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
    directionsButton: {
      backgroundColor: colors.brand,
      marginHorizontal: 16,
      marginTop: 16,
      paddingVertical: 13,
      borderRadius: RADIUS.md,
      alignItems: "center",
      boxShadow: colors.cardShadow,
    },
    directionsButtonSecondary: { backgroundColor: colors.surfaceMuted, marginTop: 10 },
    directionsButtonText: { color: colors.brandText, fontWeight: "700", fontSize: 15 },
    sectionTitle: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.textPrimary,
      paddingHorizontal: 16,
      marginTop: 24,
      marginBottom: 8,
    },
    badgeRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      paddingHorizontal: 16,
    },
    emptyText: { fontSize: 13, color: colors.textMuted, paddingHorizontal: 16 },
  });
}
