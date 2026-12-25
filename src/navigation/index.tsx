import Ionicons from "@expo/vector-icons/Ionicons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { DarkTheme, DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import React from "react";
import { Platform } from "react-native";
import { ChargerDetailScreen } from "../screens/ChargerDetailScreen";
import { ChargerListScreen } from "../screens/ChargerListScreen";
import { FavoritesScreen } from "../screens/FavoritesScreen";
import { NavigationScreen } from "../screens/NavigationScreen";
import { MapScreen } from "../screens/MapScreen";
import { SettingsScreen } from "../screens/SettingsScreen";
import { AboutScreen } from "../screens/AboutScreen";
import { TripHistoryScreen } from "../screens/TripHistoryScreen";
import { TripSummaryScreen } from "../screens/TripSummaryScreen";
import { TripScreen } from "../screens/TripScreen";
import { useTheme } from "../context/ThemeContext";
import { RootStackParamList, RootTabParamList } from "./types";

// The map tabs draw their own floating UI on phones. The web build keeps a header
// for its list screens; EXPO_PUBLIC_NATIVE_LAYOUT=1 makes web match the native
// layout (used by scripts/store-screenshots to render the real phone screens).
const NATIVE_LAYOUT = Platform.OS !== "web" || process.env.EXPO_PUBLIC_NATIVE_LAYOUT === "1";

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

const TAB_ICONS: Record<keyof RootTabParamList, keyof typeof Ionicons.glyphMap> = {
  Map: "map",
  Trip: "navigate",
  Chargers: "flash",
  Favorites: "star",
  Settings: "settings",
};
const TAB_ICONS_OUTLINE: Record<keyof RootTabParamList, keyof typeof Ionicons.glyphMap> = {
  Map: "map-outline",
  Trip: "navigate-outline",
  Chargers: "flash-outline",
  Favorites: "star-outline",
  Settings: "settings-outline",
};

function Tabs() {
  const { colors } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerTitleStyle: { fontWeight: "700" },
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 0,
          boxShadow: colors.cardShadow,
        },
        tabBarIcon: ({ focused, color, size }) => (
          <Ionicons name={focused ? TAB_ICONS[route.name] : TAB_ICONS_OUTLINE[route.name]} size={size} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Map" component={MapScreen} options={{ title: "Map", headerShown: !NATIVE_LAYOUT }} />
      <Tab.Screen name="Trip" component={TripScreen} options={{ title: "Trip", headerShown: !NATIVE_LAYOUT }} />
      <Tab.Screen name="Chargers" component={ChargerListScreen} options={{ title: "Chargers" }} />
      <Tab.Screen name="Favorites" component={FavoritesScreen} options={{ title: "Favorites" }} />
      <Tab.Screen name="Settings" component={SettingsScreen} options={{ title: "Settings" }} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { scheme, colors } = useTheme();
  const navTheme = {
    ...(scheme === "dark" ? DarkTheme : DefaultTheme),
    colors: {
      ...(scheme === "dark" ? DarkTheme.colors : DefaultTheme.colors),
      primary: colors.brand,
      background: colors.background,
      card: colors.surface,
      text: colors.textPrimary,
      border: colors.border,
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator>
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen
          name="ChargerDetail"
          component={ChargerDetailScreen}
          options={({ route }) => ({ title: route.params.station.title })}
        />
        <Stack.Screen
          name="Navigation"
          component={NavigationScreen}
          options={{ headerShown: false, gestureEnabled: false }}
        />
        <Stack.Screen
          name="TripSummary"
          component={TripSummaryScreen}
          options={{ headerShown: false, gestureEnabled: false }}
        />
        <Stack.Screen
          name="TripHistory"
          component={TripHistoryScreen}
          options={{ title: "Trip history" }}
        />
        <Stack.Screen name="About" component={AboutScreen} options={{ title: "About & data sources" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
