import Ionicons from "@expo/vector-icons/Ionicons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useKeepAwake } from "expo-keep-awake";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LeafletMap, LeafletMapHandle, LeafletMarkerData } from "../components/LeafletMap";
import { RADIUS, ThemeColors } from "../constants/theme";
import { useBattery } from "../context/BatteryContext";
import { useTheme } from "../context/ThemeContext";
import { useUnits } from "../context/UnitsContext";
import { useVehicle } from "../context/VehicleContext";
import { RIVIAN_ESTIMATED_PEAK_DC_KW } from "../constants/rivian";
import { simulateTrip } from "../utils/tripEnergy";
import { usePersistedFlag } from "../hooks/usePersistedFlag";
import { useChargePlan } from "../hooks/useChargePlan";
import { useTurnByTurn } from "../hooks/useTurnByTurn";
import { RootStackParamList } from "../navigation/types";
import { ChargerStation } from "../types";
import { fetchChargingStopsAlongRoute } from "../api/tripStops";
import { haversineDistanceKm } from "../utils/distance";
import { bestRivianPowerKW, isRivianDCFastCompatible } from "../utils/chargerCompat";
import { formatClockTime, formatDistanceMeters, formatPowerKW } from "../utils/format";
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
  const { vehicle } = useVehicle();
  const [panelCollapsed, setPanelCollapsed] = usePersistedFlag("nav-panel-collapsed", false);
  // Stops the user plans to charge at (station id -> target battery %),
  // remembered between sessions for this destination.
  const { plannedTargets, chargeTarget, togglePlanned, changeChargeTarget, clearPlan } =
    useChargePlan(destination);
  const [foundStops, setFoundStops] = useState<ChargerStation[]>(NO_STOPS);
  const stops = passedStops ?? foundStops;

  const { status, errorMessage, position, heading, route, guidance, nextStop, upcomingStops, isRerouting, isBackgroundTracking, travelledM } =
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

  const stopMarkers: LeafletMarkerData[] = useMemo(
    () =>
      stops.map((station) => ({
        id: `stop-${station.id}`,
        latitude: station.latitude,
        longitude: station.longitude,
        color:
          plannedTargets[station.id] != null
            ? colors.accentBlue
            : isRivianDCFastCompatible(station)
              ? colors.success
              : colors.textMuted,
        title: station.title,
        subtitle:
          plannedTargets[station.id] != null
            ? `Charging to ${plannedTargets[station.id]}%`
            : station.operatorTitle ?? "Charging stop",
        emphasis: plannedTargets[station.id] != null,
        badge: plannedTargets[station.id] != null ? `→ ${plannedTargets[station.id]}%` : undefined,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [colors, stops, plannedTargets]
  );

  const currentPercent = clampPercent(
    batteryBase.percent - percentUsed(travelledM - batteryBase.travelledM, kWhPerKm, packKWh)
  );
  const adjustBattery = (delta: number) => {
    const next = Math.round(clampPercent(currentPercent + delta));
    setBatteryBase({ percent: next, travelledM });
    setPercent(next);
  };
  const peakKW =
    RIVIAN_ESTIMATED_PEAK_DC_KW[vehicle].largePack ?? RIVIAN_ESTIMATED_PEAK_DC_KW[vehicle].maxPack;
  const sim = simulateTrip({
    startPercent: currentPercent,
    kWhPerKm,
    packKWh,
    vehiclePeakKW: peakKW,
    stops: upcomingStops.map((s) => ({
      id: s.station.id,
      distanceM: s.distanceM,
      powerKW: bestRivianPowerKW(s.station),
    })),
    remainingM: guidance?.remainingM ?? 0,
    plannedTargets,
  });
  const stopArrivalPercent = nextStop ? sim.stops[0]?.arrivalPercent ?? null : null;
  const nextStopPlan = nextStop ? sim.stops[0] : null;
  const hasPlannedCharging = upcomingStops.some((s) => plannedTargets[s.station.id] != null);

  const stopEta = nextStop
    ? formatClockTime(Date.now() + nextStop.etaMin * 60000)
    : null;

  // The trip is done, so don't carry its charging plan into the next one.
  useEffect(() => {
    if (status === "arrived") clearPlan();
  }, [status, clearPlan]);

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

  // Battery at the destination, including any charging planned on the way.
  const destinationPercent = guidance ? sim.destinationPercent : null;
  const eta = guidance
    ? formatClockTime(Date.now() + (guidance.remainingMin + sim.totalChargeMin) * 60000)
    : null;

  // Destination pin shows the arrival time. It only changes when the
  // minute-rounded estimate does, so the pins aren't redrawn every GPS fix.
  const markers: LeafletMarkerData[] = useMemo(
    () => [
      ...stopMarkers,
      {
        id: "destination",
        latitude: destination.latitude,
        longitude: destination.longitude,
        color: colors.danger,
        title: destinationLabel ?? "Destination",
        subtitle: eta ? `Arrive ${eta}` : undefined,
        badge: eta ?? undefined,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stopMarkers, destination, destinationLabel, colors, eta]
  );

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
        <Pressable
          style={styles.panelHeader}
          onPress={() => setPanelCollapsed(!panelCollapsed)}
          accessibilityRole="button"
          accessibilityState={{ expanded: !panelCollapsed }}
          accessibilityLabel={`Battery and charging panel, ${panelCollapsed ? "collapsed" : "expanded"}`}
        >
          <Ionicons name="battery-half" size={16} color={colors.textSecondary} />
          <Text style={styles.panelHeaderText}>~{Math.round(currentPercent)}%</Text>
          {nextStop ? (
            <>
              <Ionicons name="flash" size={16} color={colors.success} />
              <Text style={[styles.panelHeaderText, { flexShrink: 1 }]} numberOfLines={1}>
                {nextStop.station.title} · {formatDistanceMeters(nextStop.distanceM, unit)}
                {stopArrivalPercent != null
                  ? ` · ${Math.max(0, Math.round(stopArrivalPercent))}%`
                  : ""}
              </Text>
            </>
          ) : null}
          <View style={{ flex: 1 }} />
          <Ionicons
            name={panelCollapsed ? "chevron-up" : "chevron-down"}
            size={20}
            color={colors.textMuted}
          />
        </Pressable>
      ) : null}

      {panelCollapsed ? null : (
        <>
      {status === "navigating" && upcomingStops.length > 0 ? (
        <View style={styles.planStrip}>
          <View style={styles.targetPill}>
            <Text style={styles.targetLabel}>Charge to</Text>
            <Pressable onPress={() => changeChargeTarget(-10)} hitSlop={6}>
              <Ionicons name="remove-circle-outline" size={20} color={colors.textSecondary} />
            </Pressable>
            <Text style={styles.targetValue}>{chargeTarget}%</Text>
            <Pressable onPress={() => changeChargeTarget(10)} hitSlop={6}>
              <Ionicons name="add-circle-outline" size={20} color={colors.textSecondary} />
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {upcomingStops.slice(0, 12).map((s, i) => {
              const planned = plannedTargets[s.station.id] != null;
              const arrival = sim.stops[i]?.arrivalPercent ?? 0;
              return (
                <Pressable
                  key={s.station.id}
                  style={[styles.chip, planned && styles.chipActive]}
                  onPress={() => togglePlanned(s.station.id)}
                >
                  <Ionicons
                    name={planned ? "flash" : "flash-outline"}
                    size={14}
                    color={planned ? colors.brandText : colors.success}
                  />
                  <Text
                    style={[styles.chipText, planned && styles.chipTextActive]}
                    numberOfLines={1}
                  >
                    {s.station.title} · {formatDistanceMeters(s.distanceM, unit)} ·{" "}
                    {arrival < 0 ? "!" : `${Math.round(arrival)}%`}
                    {planned ? ` → ${plannedTargets[s.station.id]}%` : ""}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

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
            {nextStopPlan && nextStopPlan.chargeMin > 0 ? (
              <Text style={styles.stopMeta}>
                Charging to {plannedTargets[nextStop.station.id]}% · ~
                {Math.round(nextStopPlan.chargeMin)} min
              </Text>
            ) : null}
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

        </>
      )}

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.footerStats}>
          {guidance ? (
            <>
              <Text style={styles.footerMain}>
                {formatDistanceMeters(guidance.remainingM, unit)} · {Math.max(1, Math.round(guidance.remainingMin))} min
              </Text>
              <Text style={styles.footerSub}>
                Arrive {eta}
                {sim.totalChargeMin > 0 ? ` (incl. ${Math.round(sim.totalChargeMin)} min charging)` : ""}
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
                    {nextStop && !hasPlannedCharging ? " if you don't charge" : ""}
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
    panelHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: colors.surface,
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    panelHeaderText: { fontSize: 13, fontWeight: "600", color: colors.textPrimary },
    planStrip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: colors.surface,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    targetPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: RADIUS.pill,
      backgroundColor: colors.surfaceMuted,
    },
    targetLabel: { fontSize: 12, color: colors.textMuted },
    targetValue: { fontSize: 13, fontWeight: "700", color: colors.textPrimary },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      maxWidth: 260,
      paddingHorizontal: 10,
      paddingVertical: 7,
      borderRadius: RADIUS.pill,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    chipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
    chipText: { fontSize: 12, fontWeight: "600", color: colors.textPrimary, flexShrink: 1 },
    chipTextActive: { color: colors.brandText },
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
