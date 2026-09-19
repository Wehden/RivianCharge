import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { ThemeColors } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { ChargerListScreen } from "./ChargerListScreen";

// The native map (LeafletMap, rendered via react-native-webview) isn't
// wired up for web yet - this platform-specific file (picked automatically
// by Metro over MapScreen.native.tsx when bundling for web) falls back to
// the list view instead.
export function MapScreen() {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Text style={styles.webBanner}>
        Interactive map isn't available on web yet - showing the list view.
        Try this app in Expo Go on iOS/Android for the full map.
      </Text>
      <ChargerListScreen />
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    webBanner: {
      backgroundColor: colors.warningBg,
      color: colors.warning,
      fontSize: 12,
      paddingHorizontal: 16,
      paddingVertical: 8,
    },
  });
}
