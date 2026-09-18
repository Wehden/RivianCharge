import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import MapView, { Callout, Marker, Region } from "react-native-maps";
import { FilterBar } from "../components/FilterBar";
import { OsmTileLayer } from "../components/OsmTileLayer";
import { fetchNearbyChargers } from "../api/openChargeMap";
import { fetchNearbySightseeing } from "../api/wikipedia";
import { useCurrentLocation } from "../hooks/useCurrentLocation";
import { RootStackParamList } from "../navigation/types";
import { ChargerStation, SightseeingSpot } from "../types";
import { RIVIAN_DC_FAST_CONNECTOR_IDS, USEFUL_DC_FAST_MIN_KW } from "../constants/rivian";
import { isRivianDCFastCompatible } from "../utils/chargerCompat";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export function MapScreen() {
  const navigation = useNavigation<Nav>();
  const { coords, isLoading: isLocating, errorMessage } = useCurrentLocation();

  const [region, setRegion] = useState<Region | null>(null);
  const [chargers, setChargers] = useState<ChargerStation[]>([]);
  const [spots, setSpots] = useState<SightseeingSpot[]>([]);
  const [dcFastOnly, setDcFastOnly] = useState(true);
  const [showSightseeing, setShowSightseeing] = useState(false);
  const [isLoadingChargers, setIsLoadingChargers] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (coords && !region) {
      setRegion({
        latitude: coords.latitude,
        longitude: coords.longitude,
        latitudeDelta: 0.3,
        longitudeDelta: 0.3,
      });
    }
  }, [coords, region]);

  const loadForRegion = useCallback(
    (center: { latitude: number; longitude: number }) => {
      setIsLoadingChargers(true);
      setLoadError(null);
      fetchNearbyChargers({
        center,
        distanceKm: 40,
        connectionTypeIds: RIVIAN_DC_FAST_CONNECTOR_IDS,
        minPowerKW: USEFUL_DC_FAST_MIN_KW,
      })
        .then(setChargers)
        .catch((err) =>
          setLoadError(
            err instanceof Error ? err.message : "Couldn't load chargers. Pull down to retry."
          )
        )
        .finally(() => setIsLoadingChargers(false));

      if (showSightseeing) {
        fetchNearbySightseeing({ center, radiusMeters: 10000, limit: 25 })
          .then(setSpots)
          .catch(() => {});
      }
    },
    [showSightseeing]
  );

  useEffect(() => {
    if (region) {
      loadForRegion({ latitude: region.latitude, longitude: region.longitude });
    }
    // Only reload automatically once we have an initial region; further
    // reloads happen on user map movement (onRegionChangeComplete) or filter toggles.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!region, showSightseeing]);

  const visibleChargers = dcFastOnly ? chargers.filter(isRivianDCFastCompatible) : chargers;

  if (!region) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#0B3B36" />
        <Text style={styles.loadingText}>
          {isLocating ? "Finding your location…" : "Loading map…"}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FilterBar
        dcFastOnly={dcFastOnly}
        onToggleDcFastOnly={() => setDcFastOnly((v) => !v)}
        showSightseeing={showSightseeing}
        onToggleSightseeing={() => setShowSightseeing((v) => !v)}
      />
      {errorMessage ? <Text style={styles.banner}>{errorMessage}</Text> : null}
      {loadError ? <Text style={styles.banner}>{loadError}</Text> : null}

      <MapView
        style={styles.map}
        initialRegion={region}
        mapType="none"
        showsUserLocation
        showsMyLocationButton
        onRegionChangeComplete={(r: Region) =>
          loadForRegion({ latitude: r.latitude, longitude: r.longitude })
        }
      >
        <OsmTileLayer />

        {visibleChargers.map((station) => (
          <Marker
            key={`charger-${station.id}`}
            coordinate={{ latitude: station.latitude, longitude: station.longitude }}
            pinColor={isRivianDCFastCompatible(station) ? "#1F8A5C" : "#B0B0B0"}
            onCalloutPress={() => navigation.navigate("ChargerDetail", { station })}
          >
            <Callout>
              <View style={{ maxWidth: 220 }}>
                <Text style={{ fontWeight: "700" }}>{station.title}</Text>
                <Text style={{ fontSize: 12, color: "#3A3A3A" }}>
                  {station.operatorTitle ?? "Unknown operator"}
                </Text>
                <Text style={{ fontSize: 12, color: "#1F8A5C", marginTop: 4 }}>
                  Tap for details
                </Text>
              </View>
            </Callout>
          </Marker>
        ))}

        {showSightseeing &&
          spots.map((spot) => (
            <Marker
              key={`spot-${spot.pageId}`}
              coordinate={{ latitude: spot.latitude, longitude: spot.longitude }}
              pinColor="#D9822B"
              title={spot.title}
              description="Sightseeing"
            />
          ))}
      </MapView>

      {isLoadingChargers ? (
        <View style={styles.loadingPill}>
          <ActivityIndicator size="small" color="#0B3B36" />
          <Text style={styles.loadingPillText}>Loading chargers…</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F6F5" },
  map: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  loadingText: { marginTop: 8, color: "#3A3A3A" },
  banner: {
    backgroundColor: "#FFF4E5",
    color: "#7A4A00",
    fontSize: 12,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  loadingPill: {
    position: "absolute",
    bottom: 20,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    gap: 8,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  loadingPillText: { fontSize: 12, color: "#3A3A3A" },
});
