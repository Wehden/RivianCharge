import React from "react";
import { Image, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { SightseeingSpot } from "../types";
import { RADIUS, ThemeColors } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { useUnits } from "../context/UnitsContext";
import { formatDistanceMeters } from "../utils/format";

export function SightseeingCard({ spot }: { spot: SightseeingSpot }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { unit } = useUnits();
  return (
    <Pressable style={styles.card} onPress={() => Linking.openURL(spot.wikipediaUrl)}>
      {spot.thumbnailUrl ? (
        <Image source={{ uri: spot.thumbnailUrl }} style={styles.thumb} />
      ) : (
        <View style={[styles.thumb, styles.thumbPlaceholder]}>
          <Text style={styles.thumbPlaceholderText}>📍</Text>
        </View>
      )}
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {spot.title}
        </Text>
        <Text style={styles.distance}>{formatDistanceMeters(spot.distanceMeters, unit)} away</Text>
        {spot.extract ? (
          <Text style={styles.extract} numberOfLines={2}>
            {spot.extract}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    card: {
      flexDirection: "row",
      backgroundColor: colors.surface,
      borderRadius: RADIUS.lg,
      padding: 12,
      marginHorizontal: 16,
      marginVertical: 7,
      boxShadow: colors.cardShadow,
    },
    thumb: { width: 64, height: 64, borderRadius: RADIUS.sm, backgroundColor: colors.surfaceMuted },
    thumbPlaceholder: { alignItems: "center", justifyContent: "center" },
    thumbPlaceholderText: { fontSize: 22 },
    info: { flex: 1, marginLeft: 10, justifyContent: "center" },
    title: { fontSize: 15, fontWeight: "700", color: colors.textPrimary },
    distance: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
    extract: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },
  });
}
