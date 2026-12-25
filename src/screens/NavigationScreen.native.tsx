import Ionicons from "@expo/vector-icons/Ionicons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useKeepAwake } from "expo-keep-awake";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LeafletMap, LeafletMapHandle, LeafletMarkerData } from "../components/LeafletMap";
import { RADIUS, ThemeColors } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useUnits } from "../context/UnitsContext";
import { useTurnByTurn } from "../hooks/useTurnByTurn";
import { RootStackParamList } from "../navigation/types";
import { formatDistanceMeters } from "../utils/format";
import { maneuverRotation } from "../utils/instructions";

type Props = NativeStackScreenProps<RootStackParamList, "Navigation">;

export function NavigationScreen({ route: navRoute, navigation }: Props) {
  useKeepAwake();
  const { destination, destinationLabel, route: plannedRoute } = navRoute.params;
  const { colors, scheme } = useTheme();
  const styles = createStyles(colors);
  const insets = useSafeAreaInsets();
  const { unit } = useUnits();
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const mapRef = useRef<LeafletMapHandle>(null);

  const { status, errorMessage, position, heading, route, guidance, isRerouting } = useTurnByTurn({
    initialRoute: plannedRoute,
    destination,
    unit,
    voiceEnabled,
  });

  useEffect(() => {
    if (position) mapRef.current?.setNavigationPosition(position, heading, true);
  }, [position, heading]);

  const markers: LeafletMarkerData[] = useMemo(
    () => [
      {
        id: "destination",
        latitude: destination.latitude,
        longitude: destination.longitude,
        color: colors.danger,
        title: destinationLabel ?? "Destination",
      },
    ],
    [destination, destinationLabel, colors]
  );

  const upcoming = guidance?.upcoming;
  const isArrival = status === "arrived" || upcoming?.type === "arrive";
  const bannerTitle =
    status === "arrived"
      ? "You have arrived"
      : status === "locating"
        ? "Finding your location..."
        : status === "routing"
          ? "Finding a route..."
          : upcoming?.instruction ?? "Continue to your destination";

  const eta = guidance
    ? new Date(Date.now() + guidance.remainingMin * 60000).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      })
    : null;

  return (
    <View style={styles.container}>
      <View style={[styles.banner, { paddingTop: insets.top + 12 }]}>
        {status === "error" ? (
          <Text style={styles.bannerTitle}>{errorMessage}</Text>
        ) : (
          <>
            <View style={styles.bannerIcon}>
              {status === "locating" || status === "routing" ? (
                <ActivityIndicator color={colors.brandText} />
              ) : isArrival ? (
                <Ionicons name="flag" size={34} color={colors.brandText} />
              ) : (
                <Ionicons
                  name="arrow-up"
                  size={40}
                  color={colors.brandText}
                  style={{ transform: [{ rotate: `${maneuverRotation(upcoming?.modifier)}deg` }] }}
                />
              )}
            </View>
            <View style={styles.bannerText}>
              {guidance && status === "navigating" ? (
                <Text style={styles.bannerDistance}>
                  {formatDistanceMeters(guidance.distanceToManeuverM, unit)}
                </Text>
              ) : null}
              <Text style={styles.bannerTitle} numberOfLines={2}>
                {bannerTitle}
              </Text>
              {isRerouting ? <Text style={styles.bannerSub}>Rerouting...</Text> : null}
            </View>
          </>
        )}
      </View>

      <LeafletMap
        ref={mapRef}
        style={styles.map}
        initialCenter={position ?? destination}
        initialZoom={16}
        initialPolylineColor={colors.brand}
        initialScheme={scheme}
        initialSurfaceColor={colors.surface}
        initialTextColor={colors.textPrimary}
        markers={markers}
        polyline={route?.coordinates}
      />

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.footerStats}>
          {guidance ? (
            <>
              <Text style={styles.footerMain}>
                {formatDistanceMeters(guidance.remainingM, unit)} · {Math.max(1, Math.round(guidance.remainingMin))} min
              </Text>
              <Text style={styles.footerSub}>
                Arrive {eta}
                {destinationLabel ? ` · ${destinationLabel}` : ""}
              </Text>
            </>
          ) : null}
        </View>
        <Pressable
          style={styles.iconButton}
          onPress={() => setVoiceEnabled((v) => !v)}
          accessibilityLabel={voiceEnabled ? "Mute voice guidance" : "Unmute voice guidance"}
        >
          <Ionicons
            name={voiceEnabled ? "volume-high" : "volume-mute"}
            size={22}
            color={colors.textPrimary}
          />
        </Pressable>
        <Pressable style={styles.endButton} onPress={() => navigation.goBack()}>
          <Text style={styles.endButtonText}>{status === "arrived" ? "Done" : "End"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    map: { flex: 1 },
    banner: {
      backgroundColor: colors.brand,
      paddingHorizontal: 16,
      paddingBottom: 14,
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      minHeight: 96,
    },
    bannerIcon: { width: 48, alignItems: "center", justifyContent: "center" },
    bannerText: { flex: 1 },
    bannerDistance: { color: colors.brandText, fontSize: 26, fontWeight: "800" },
    bannerTitle: { color: colors.brandText, fontSize: 17, fontWeight: "600", flexShrink: 1 },
    bannerSub: { color: colors.brandText, opacity: 0.8, fontSize: 13, marginTop: 2 },
    footer: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      backgroundColor: colors.surface,
      paddingHorizontal: 16,
      paddingTop: 12,
      boxShadow: colors.cardShadow,
    },
    footerStats: { flex: 1 },
    footerMain: { fontSize: 17, fontWeight: "700", color: colors.textPrimary },
    footerSub: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
    iconButton: {
      width: 44,
      height: 44,
      borderRadius: RADIUS.md,
      backgroundColor: colors.surfaceMuted,
      alignItems: "center",
      justifyContent: "center",
    },
    endButton: {
      backgroundColor: colors.danger,
      paddingHorizontal: 20,
      height: 44,
      borderRadius: RADIUS.md,
      alignItems: "center",
      justifyContent: "center",
    },
    endButtonText: { color: "#FFFFFF", fontWeight: "700", fontSize: 15 },
  });
}
