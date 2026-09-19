import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { RouteInfo } from "../types";
import { useUnits } from "../context/UnitsContext";
import { formatDistanceKm } from "../utils/format";

interface TripPlannerFormProps {
  fromText: string;
  onChangeFromText: (text: string) => void;
  toText: string;
  onChangeToText: (text: string) => void;
  onPlan: () => void;
  isPlanning: boolean;
  error: string | null;
  route: RouteInfo | null;
}

export function TripPlannerForm({
  fromText,
  onChangeFromText,
  toText,
  onChangeToText,
  onPlan,
  isPlanning,
  error,
  route,
}: TripPlannerFormProps) {
  const { unit } = useUnits();
  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        placeholder="From (leave blank to use your location)"
        placeholderTextColor="#8A8A8A"
        value={fromText}
        onChangeText={onChangeFromText}
        returnKeyType="next"
      />
      <TextInput
        style={styles.input}
        placeholder="To"
        placeholderTextColor="#8A8A8A"
        value={toText}
        onChangeText={onChangeToText}
        returnKeyType="go"
        onSubmitEditing={onPlan}
      />
      <Pressable
        style={[styles.button, isPlanning && styles.buttonDisabled]}
        onPress={onPlan}
        disabled={isPlanning}
      >
        {isPlanning ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>Plan Route</Text>
        )}
      </Pressable>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {route ? (
        <Text style={styles.summary}>
          {formatDistanceKm(route.distanceKm, unit)} · {formatDuration(route.durationMin)}
        </Text>
      ) : null}

      {route?.ferrySegments.map((ferry, i) => (
        <Text key={i} style={styles.ferry}>
          ⛴ Includes {ferry.name} · {formatDuration(ferry.durationMin)} crossing
        </Text>
      ))}
    </View>
  );
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hours === 0) return `${mins} min`;
  return `${hours} hr ${mins} min`;
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8, gap: 8 },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D0D0D0",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: "#111",
  },
  button: {
    backgroundColor: "#0B3B36",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: "#FFFFFF", fontWeight: "700", fontSize: 15 },
  error: { color: "#B00020", fontSize: 13 },
  summary: { fontSize: 14, fontWeight: "600", color: "#3A3A3A" },
  ferry: { fontSize: 13, color: "#0B6E8C", fontWeight: "600" },
});
