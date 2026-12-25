import Ionicons from "@expo/vector-icons/Ionicons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useKeepAwake } from "expo-keep-awake";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LeafletMap, LeafletMapHandle, LeafletMarkerData } from "../components/LeafletMap";
import { RADIUS, ThemeColors } from "../constants/theme";
import { useBattery } from "../context/BatteryContext";
import { useTheme } from "../context/ThemeContext";
import { useUnits } from "../context/UnitsContext";
import { useTurnByTurn } from "../hooks/useTurnByTurn";
import { RootStackParamList } from "../navigation/types";
import { ChargerStation } from "../types";
import { fetchChargingStopsAlongRoute } from "../api/tripStops";
import { haversineDistanceKm } from "../utils/distance";
import { bestRivianPowerKW, isRivianDCFastCompatible } from "../utils/chargerCompat";
import { formatDistanceMeters, formatPowerKW } from "../utils/format";
import { clampPercent, percentUsed } from "../utils/energy";
import { maneuverRotation } from "../utils/instructions";

const NO_STOPS: ChargerStation[] = [];

type Props = NativeStackScreenProps<RootStackParamList, "Navigation">;

export function NavigationScreen({ route: navRoute, navigation }: Props) {
  useKeepAwake();
  const { destination, destinationLabel, route: plannedRoute, stops: passedStops } = navRoute.params;
  const { colors, scheme } = useTheme();
  const styles = createStyles(colors);
  const insets = useSafeAreaInsets();
  const { unit } = useUnits();
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const mapRef = useRef<LeafletMapHandle>(null);
  const { percent: savedPercent, setPercent, packKWh, kWhPerKm } = useBattery();
  // Battery is estimated from the last level the user set, minus energy
  // used for the distance driven since. Adjusting it re-bases the estimate.
  const [batteryBase, setBatteryBase] = useState({ percent: savedPercent, travelledM: 0 });
  const [foundStops, setFoundStops] = useState<ChargerStation[]>(NO_STOPS);
  const stops = passedStops ?? foundStops;

  const { status, errorMessage, position, heading, route, guidance, nextStop, isRerouting, isBackgroundTracking, travelledM } =
    useTurnByTurn({
    initialRoute: plannedRoute,
    destination,
    stops,
    unit,
    voiceEnabled,
  });

  // When navigation starts without a planned trip (e.g. from a charger's
  // page), look up chargers along the route once it exists. The destination
  // itself isn't a "stop".
  const hasLookedUpStops = useRef(false);
  const isUnmounted = useRef(false);
  useEffect(
    () => () => {
      isUnmounted.current = true;
    },
    []
  );
  useEffect(() => {
    if (passedStops || !route || hasLookedUpStops.current) return;
    hasLookedUpStops.current = true;
    fetchChargingStopsAlongRoute(route)
      .then(({ stops: found }) => {
        if (!isUnmounted.current) {
          setFoundStops(found.filter((s) => haversineDistanceKm(s, destination) > 0.5));
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  useEffect(() => {
    if (position) mapRef.current?.setNavigationPosition(position, heading, true);
  }, [position, heading]);

  const markers: LeafletMarkerData[] = useMemo(
    () => [
      ...stops.map((station) => ({
        id: `stop-${station.id}`,
        latitude: station.latitude,
        longitude: station.longitude,
        color: isRivianDCFastCompatible(station) ? colors.success : colors.textMuted,
        title: station.title,
        subtitle: station.operatorTitle ?? "Charging stop",
      })),
      {
        id: "destination",
        latitude: destination.latitude,
        longitude: destination.longitude,
        color: colors.danger,
        title: destinationLabel ?? "Destination",
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [destination, destinationLabel, colors, stops]
  );

  const currentPercent = clampPercent(
    batteryBase.percent - percentUsed(travelledM - batteryBase.travelledM, kWhPerKm, packKWh)
  );
  const adjustBattery = (delta: number) => {
    const next = Math.round(clampPercent(currentPercent + delta));
    setBatteryBase({ percent: next, travelledM });
    setPercent(next);
  };
  const stopArrivalPercent = nextStop
    ? currentPercent - percentUsed(nextStop.distanceM, kWhPerKm, packKWh)
    : null;
  const stopEta = nextStop
    ? new Date(Date.now() + nextStop.etaMin * 60000).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      })
    : null;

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

  // Battery at the destination, assuming no charging on the way.
  const destinationPercent = guidance
    ? currentPercent - percentUsed(guidance.remainingM, kWhPerKm, packKWh)
    : null;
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

      {status === "navigating" ? (
        <View style={styles.batteryBar}>
          <Ionicons name="battery-half" size={18} color={colors.textSecondary} />
          <Text style={styles.batteryText}>Battery ~{Math.round(currentPercent)}%</Text>
          <View style={{ flex: 1 }} />
          <Pressable style={styles.batteryButton} onPress={() => adjustBattery(-5)} hitSlop={6}>
            <Ionicons name="remove" size={18} color={colors.textPrimary} />
          </Pressable>
          <Pressable style={styles.batteryButton} onPress={() => adjustBattery(5)} hitSlop={6}>
            <Ionicons name="add" size={18} color={colors.textPrimary} />
          </Pressable>
        </View>
      ) : null}

      {nextStop && status === "navigating" ? (
        <Pressable
          style={styles.stopBar}
          onPress={() => navigation.navigate("ChargerDetail", { station: nextStop.station })}
        >
          <Ionicons name="flash" size={18} color={colors.success} />
          <View style={{ flex: 1 }}>
            <Text style={styles.stopText} numberOfLines={1}>
              Next charger: {nextStop.station.title}
            </Text>
            <Text style={styles.stopMeta}>
              {formatDistanceMeters(nextStop.distanceM, unit)} · ETA {stopEta}
              {bestRivianPowerKW(nextStop.station)
                ? ` · ${formatPowerKW(bestRivianPowerKW(nextStop.station))}`
                : ""}
            </Text>
          </View>
          {stopArrivalPercent != null ? (
            <View style={styles.arrivalBox}>
              <Text
                style={[
                  styles.arrivalPercent,
                  stopArrivalPercent < 5
                    ? { color: colors.danger }
                    : stopArrivalPercent < 10
                      ? { color: colors.warning }
                      : null,
                ]}
              >
                {Math.max(0, Math.round(stopArrivalPercent))}%
              </Text>
              <Text style={styles.arrivalLabel}>
                {stopArrivalPercent < 0 ? "may not reach" : "on arrival"}
              </Text>
            </View>
          ) : null}
        </Pressable>
      ) : null}

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.footerStats}>
          {guidance ? (
            <>
              <Text style={styles.footerMain}>
                {formatDistanceMeters(guidance.remainingM, unit)} · {Math.max(1, Math.round(guidance.remainingMin))} min
              </Text>
              <Text style={styles.footerSub}>
                Arrive {eta}
                {destinationPercent != null && status === "navigating" ? (
                  <>
                    {" with "}
                    <Text
                      style={{
                        fontWeight: "700",
                        color:
                          destinationPercent < 5
                            ? colors.danger
                            : destinationPercent < 10
                              ? colors.warning
                              : colors.textSecondary,
                      }}
                    >
                      {destinationPercent < 0
                        ? "0% (may not reach)"
                        : `~${Math.round(destinationPercent)}%`}
                    </Text>
                    {nextStop ? " if you don't charge" : ""}
                  </>
                ) : null}
                {destinationLabel ? ` · ${destinationLabel}` : ""}
              </Text>
              {!isBackgroundTracking && status === "navigating" ? (
                <Text style={styles.footerSub}>
                  Guidance pauses if you leave the app. Allow "Always" location to keep it running.
                </Text>
              ) : null}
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
    stopBar: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: colors.successBg,
      paddingHorizontal: 16,
      paddingVertical: 10,
    },
    stopText: { color: colors.textPrimary, fontWeight: "600", fontSize: 14 },
    stopMeta: { color: colors.textSecondary, fontSize: 13, marginTop: 1 },
    arrivalBox: { alignItems: "flex-end" },
    arrivalPercent: { fontSize: 20, fontWeight: "800", color: colors.textPrimary },
    arrivalLabel: { fontSize: 11, color: colors.textMuted },
    batteryBar: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: colors.surface,
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    batteryText: { fontSize: 14, fontWeight: "600", color: colors.textPrimary },
    batteryButton: {
      width: 34,
      height: 34,
      borderRadius: RADIUS.sm,
      backgroundColor: colors.surfaceMuted,
      alignItems: "center",
      justifyContent: "center",
    },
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
