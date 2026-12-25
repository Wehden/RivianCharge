import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { Animated, PanResponder, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { RADIUS } from "../constants/theme";
import { useTheme } from "../context/ThemeContext";

export interface BottomSheetHandle {
  snapTo: (index: number) => void;
}

interface Props {
  /** Sheet heights in px, ascending; the first is the collapsed "peek". */
  snapHeights: number[];
  initialIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Always visible; dragging it (or tapping the grabber) resizes the sheet. */
  header: React.ReactNode;
  /** Scrollable body, shown once the sheet is above the peek height. */
  children?: React.ReactNode;
}

const MOVE_THRESHOLD = 4;

/**
 * A Google Maps-style bottom sheet: sits over the map, drags between a few
 * snap heights, and scrolls its content when expanded. Only the header
 * region drags, so the body's ScrollView never competes with the gesture.
 */
export const BottomSheet = forwardRef<BottomSheetHandle, Props>(function BottomSheet(
  { snapHeights, initialIndex = 0, onIndexChange, header, children },
  ref
) {
  const { colors } = useTheme();
  const height = useRef(new Animated.Value(snapHeights[initialIndex])).current;
  const [index, setIndex] = useState(initialIndex);

  // Refs so the (memoized) PanResponder always sees current values.
  const snaps = useRef(snapHeights);
  const current = useRef(snapHeights[initialIndex]);
  const startHeight = useRef(0);
  const indexRef = useRef(initialIndex);
  const onIndexChangeRef = useRef(onIndexChange);
  onIndexChangeRef.current = onIndexChange;
  snaps.current = snapHeights;

  useEffect(() => {
    const id = height.addListener(({ value }) => {
      current.current = value;
    });
    return () => height.removeListener(id);
  }, [height]);

  const snapTo = (i: number) => {
    const clamped = Math.max(0, Math.min(snaps.current.length - 1, i));
    indexRef.current = clamped;
    setIndex(clamped);
    onIndexChangeRef.current?.(clamped);
    Animated.spring(height, {
      toValue: snaps.current[clamped],
      useNativeDriver: false,
      bounciness: 0,
      speed: 18,
    }).start();
  };
  const snapToRef = useRef(snapTo);
  snapToRef.current = snapTo;

  useImperativeHandle(ref, () => ({ snapTo: (i) => snapToRef.current(i) }));

  // Re-fit when the available heights change (rotation, window resize).
  const snapKey = snapHeights.join(",");
  useEffect(() => {
    height.setValue(snapHeights[Math.min(indexRef.current, snapHeights.length - 1)]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapKey]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        // Leave plain taps to the header's own buttons; claim vertical drags.
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dy) > MOVE_THRESHOLD && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderGrant: () => {
          height.stopAnimation((value) => {
            startHeight.current = value;
          });
        },
        onPanResponderMove: (_, g) => {
          const lo = snaps.current[0];
          const hi = snaps.current[snaps.current.length - 1];
          height.setValue(Math.max(lo, Math.min(hi, startHeight.current - g.dy)));
        },
        onPanResponderRelease: (_, g) => {
          // Project forward with the release velocity, then pick the nearest snap.
          const projected = current.current - g.vy * 120;
          let best = 0;
          snaps.current.forEach((h, i) => {
            if (Math.abs(h - projected) < Math.abs(snaps.current[best] - projected)) best = i;
          });
          snapToRef.current(best);
        },
      }),
    [height]
  );

  const styles = createStyles(colors.surface, colors.cardShadow, colors.border);
  const last = snapHeights.length - 1;

  return (
    <Animated.View style={[styles.sheet, { height }]}>
      <View {...pan.panHandlers}>
        <Pressable
          style={styles.grabberArea}
          onPress={() => snapTo(index >= last ? 0 : index + 1)}
          accessibilityRole="button"
          accessibilityLabel={index >= last ? "Collapse panel" : "Expand panel"}
          hitSlop={8}
        >
          <View style={styles.grabber} />
        </Pressable>
        {header}
      </View>
      <ScrollView
        style={{ flex: 1 }}
        scrollEnabled={index > 0}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        {children}
      </ScrollView>
    </Animated.View>
  );
});

function createStyles(surface: string, shadow: string, border: string) {
  return StyleSheet.create({
    sheet: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: surface,
      borderTopLeftRadius: RADIUS.lg + 6,
      borderTopRightRadius: RADIUS.lg + 6,
      boxShadow: shadow,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: border,
      overflow: "hidden",
    },
    grabberArea: { alignItems: "center", paddingTop: 8, paddingBottom: 6 },
    grabber: { width: 40, height: 4, borderRadius: 2, backgroundColor: border },
  });
}
