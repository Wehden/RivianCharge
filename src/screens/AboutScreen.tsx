import React from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { RADIUS, ThemeColors } from "../constants/theme";
import { PRIVACY_POLICY_URL, PROVIDERS } from "../config/providers";
import { useTheme } from "../context/ThemeContext";

const SOURCES: { name: string; what: string; license: string; url: string }[] = [
  {
    name: "OpenStreetMap",
    what: "Map tiles, routing data and place search",
    license: "\u00a9 OpenStreetMap contributors, ODbL",
    url: "https://www.openstreetmap.org/copyright",
  },
  {
    name: "Open Charge Map",
    what: "Charging station locations, connectors and power",
    license: "Community data, CC BY 4.0",
    url: "https://openchargemap.org/site/about/license",
  },
  {
    name: "Wikipedia",
    what: "Nearby sightseeing suggestions",
    license: "Text under CC BY-SA 4.0",
    url: "https://en.wikipedia.org/wiki/Wikipedia:Copyrights",
  },
  {
    name: "OSRM",
    what: "Driving directions and turn-by-turn steps",
    license: "BSD 2-Clause, using OpenStreetMap data",
    url: "https://project-osrm.org",
  },
  {
    name: "Leaflet",
    what: "Interactive map display",
    license: "BSD 2-Clause",
    url: "https://leafletjs.com",
  },
];

/** Credits, data-source licenses and disclaimers. */
export function AboutScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const privacyUrl = PRIVACY_POLICY_URL;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Data sources</Text>
      {SOURCES.map((src) => (
        <Pressable
          key={src.name}
          style={styles.card}
          onPress={() => Linking.openURL(src.url)}
          accessibilityRole="link"
        >
          <Text style={styles.cardTitle}>{src.name}</Text>
          <Text style={styles.cardText}>{src.what}</Text>
          <Text style={styles.cardLicense}>{src.license}</Text>
        </Pressable>
      ))}

      {privacyUrl ? (
        <Pressable
          style={styles.card}
          onPress={() => Linking.openURL(privacyUrl)}
          accessibilityRole="link"
        >
          <Text style={styles.cardTitle}>Privacy policy</Text>
          <Text style={styles.cardText}>How your location and trip data are used</Text>
        </Pressable>
      ) : null}

      <Text style={styles.heading}>Please note</Text>
      <View style={styles.card}>
        <Text style={styles.cardText}>
          Battery, range, charging-time and arrival estimates are rough calculations from your
          settings and public data, not readings from your vehicle. Always check your actual
          charge level and plan extra margin for your trip.
        </Text>
        <Text style={[styles.cardText, styles.spaced]}>
          Charger availability and details can be out of date. Directions may not reflect traffic,
          closures or local rules; use your own judgement while driving.
        </Text>
        <Text style={[styles.cardText, styles.spaced]}>
          This app is independent and is not affiliated with, endorsed by or sponsored by Rivian
          Automotive. Rivian, R1T, R1S and R2 are trademarks of their respective owner.
        </Text>
      </View>

      {PROVIDERS.usesPublicDemoServers ? (
        <Text style={styles.devNote}>
          Development build: routing, search or map tiles are using OpenStreetMap's shared public
          servers, which are not meant for production use. See the README.
        </Text>
      ) : null}
    </ScrollView>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: 16, paddingBottom: 40, gap: 10 },
    heading: { fontSize: 16, fontWeight: "700", color: colors.textPrimary, marginTop: 8 },
    card: {
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      padding: 14,
      boxShadow: colors.cardShadow,
    },
    cardTitle: { fontSize: 15, fontWeight: "700", color: colors.textPrimary },
    cardText: { fontSize: 14, color: colors.textSecondary, marginTop: 2 },
    cardLicense: { fontSize: 12, color: colors.textMuted, marginTop: 4 },
    spaced: { marginTop: 10 },
    devNote: { fontSize: 12, color: colors.textMuted, marginTop: 6 },
  });
}
