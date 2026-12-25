import Ionicons from "@expo/vector-icons/Ionicons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ThemeColors } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";
import { usePersistedFlag } from "../hooks/usePersistedFlag";

interface Props {
  /** Stable id; the open/closed state is remembered under it. */
  id: string;
  title: string;
  /** Shown next to the title while collapsed, so the section stays useful. */
  summary?: string;
  defaultCollapsed?: boolean;
  /** Horizontal padding of the header row. */
  inset?: number;
  children: React.ReactNode;
}

export function CollapsibleSection({
  id,
  title,
  summary,
  defaultCollapsed = false,
  inset = 16,
  children,
}: Props) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [collapsed, setCollapsed] = usePersistedFlag(`collapsed:${id}`, defaultCollapsed);

  return (
    <View>
      <Pressable
        style={[styles.header, { paddingHorizontal: inset }]}
        onPress={() => setCollapsed(!collapsed)}
        accessibilityRole="button"
        accessibilityState={{ expanded: !collapsed }}
        accessibilityLabel={`${title}, ${collapsed ? "collapsed" : "expanded"}`}
      >
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {collapsed && summary ? (
          <Text style={styles.summary} numberOfLines={1}>
            {summary}
          </Text>
        ) : (
          <View style={{ flex: 1 }} />
        )}
        <Ionicons
          name={collapsed ? "chevron-down" : "chevron-up"}
          size={20}
          color={colors.textMuted}
        />
      </Pressable>
      {collapsed ? null : children}
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    header: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 10 },
    title: { fontSize: 16, fontWeight: "700", color: colors.textPrimary, flexShrink: 1 },
    summary: { flex: 1, fontSize: 13, color: colors.textMuted, textAlign: "right" },
  });
}
