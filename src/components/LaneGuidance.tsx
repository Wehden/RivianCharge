import Ionicons from "@expo/vector-icons/Ionicons";
import React from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../context/ThemeContext";
import { NavLane } from "../types";
import { laneArrows } from "../utils/lanes";

interface LaneGuidanceProps {
  lanes: NavLane[];
}

/** A row of lane arrows; lanes that lead to the next maneuver are highlighted. */
export function LaneGuidance({ lanes }: LaneGuidanceProps) {
  const { colors } = useTheme();
  const validCount = lanes.filter((l) => l.valid).length;
  return (
    <View
      style={[styles.row, { backgroundColor: colors.surface }]}
      accessible
      accessibilityLabel={`Lane guidance: ${validCount} of ${lanes.length} lanes lead to the next turn`}
    >
      {lanes.map((lane, i) => {
        const arrows = laneArrows(lane);
        return (
          <View
            key={i}
            style={[
              styles.lane,
              { borderColor: colors.border },
              i === 0 && { borderLeftWidth: 0 },
            ]}
          >
            {arrows.map((a, j) => (
              <Ionicons
                key={j}
                name="arrow-up"
                size={arrows.length > 1 ? 18 : 24}
                color={a.active ? colors.textPrimary : colors.textMuted}
                style={{
                  transform: [{ rotate: `${a.rotation}deg` }],
                  opacity: a.active ? 1 : 0.35,
                  marginHorizontal: arrows.length > 1 ? -3 : 0,
                }}
              />
            ))}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignSelf: "flex-start",
    borderRadius: 12,
    overflow: "hidden",
  },
  lane: {
    minWidth: 38,
    height: 44,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    borderLeftWidth: StyleSheet.hairlineWidth,
  },
});
