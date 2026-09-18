import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { ChargerListScreen } from "./ChargerListScreen";

// The native map (LeafletMap, rendered via react-native-webview) isn't
// wired up for web yet - this platform-specific file (picked automatically
// by Metro over MapScreen.native.tsx when bundling for web) falls back to
// the list view instead.
export function MapScreen() {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.webBanner}>
        Interactive map isn't available on web yet - showing the list view.
        Try this app in Expo Go on iOS/Android for the full map.
      </Text>
      <ChargerListScreen />
    </View>
  );
}

const styles = StyleSheet.create({
  webBanner: {
    backgroundColor: "#FFF4E5",
    color: "#7A4A00",
    fontSize: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
});
