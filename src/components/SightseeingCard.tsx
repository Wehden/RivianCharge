import React from "react";
import { Image, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { SightseeingSpot } from "../types";
import { ThemeColors } from "../constants/theme";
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
      borderRadius: 12,
      padding: 10,
      marginHorizontal: 16,
      marginVertical: 6,
      shadowColor: "#000",
      shadowOpacity: 0.06,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
      elevation: 2,
    },
    thumb: { width: 64, height: 64, borderRadius: 8, backgroundColor: colors.surfaceMuted },
    thumbPlaceholder: { alignItems: "center", justifyContent: "center" },
    thumbPlaceholderText: { fontSize: 22 },
    info: { flex: 1, marginLeft: 10, justifyContent: "center" },
    title: { fontSize: 15, fontWeight: "700", color: colors.textPrimary },
    distance: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
    extract: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },
  });
}
