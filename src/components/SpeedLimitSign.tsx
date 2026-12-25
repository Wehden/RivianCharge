import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { UnitSystem } from "../context/UnitsContext";

interface SpeedLimitSignProps {
  limitKmh: number;
  speedKmh: number | null;
  unit: UnitSystem;
}

// Allow a little over the limit (GPS noise, speedometer error) before warning.
const OVER_TOLERANCE_KMH = 3;

/** Posted limit as a road sign, plus the current speed, red when over. */
export function SpeedLimitSign({ limitKmh, speedKmh, unit }: SpeedLimitSignProps) {
  const imperial = unit === "imperial";
  const convert = (kmh: number) => Math.round(imperial ? kmh / 1.609344 : kmh);
  // Limits are posted in multiples of 5; snap away mph/km/h conversion noise.
  const limit = Math.round(convert(limitKmh) / 5) * 5;
  const current = speedKmh == null ? null : convert(speedKmh);
  const over = speedKmh != null && speedKmh > limitKmh + OVER_TOLERANCE_KMH;

  return (
    <View
      style={styles.wrap}
      accessible
      accessibilityLabel={`Speed limit ${limit} ${imperial ? "miles" : "kilometres"} per hour${
        over ? ", you are over the limit" : ""
      }`}
    >
      {imperial ? (
        <View style={styles.usSign}>
          <Text style={styles.usLabel}>SPEED{"\n"}LIMIT</Text>
          <Text style={styles.usNumber}>{limit}</Text>
        </View>
      ) : (
        <View style={styles.euSign}>
          <Text style={styles.euNumber}>{limit}</Text>
        </View>
      )}
      {current != null ? (
        <View style={[styles.current, over && styles.currentOver]}>
          <Text style={[styles.currentText, over && styles.currentTextOver]}>{current}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", gap: 6 },
  usSign: {
    width: 56,
    paddingVertical: 4,
    backgroundColor: "#fff",
    borderColor: "#111",
    borderWidth: 2,
    borderRadius: 6,
    alignItems: "center",
  },
  usLabel: { fontSize: 9, fontWeight: "700", color: "#111", textAlign: "center", lineHeight: 10 },
  usNumber: { fontSize: 26, fontWeight: "800", color: "#111", lineHeight: 30 },
  euSign: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#fff",
    borderColor: "#d32f2f",
    borderWidth: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  euNumber: { fontSize: 22, fontWeight: "800", color: "#111" },
  current: {
    minWidth: 44,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 14,
    backgroundColor: "rgba(0,0,0,0.75)",
    alignItems: "center",
  },
  currentOver: { backgroundColor: "#d32f2f" },
  currentText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  currentTextOver: { color: "#fff" },
});
