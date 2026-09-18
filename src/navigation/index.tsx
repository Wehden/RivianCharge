import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import React from "react";
import { Text } from "react-native";
import { ChargerDetailScreen } from "../screens/ChargerDetailScreen";
import { ChargerListScreen } from "../screens/ChargerListScreen";
import { FavoritesScreen } from "../screens/FavoritesScreen";
import { MapScreen } from "../screens/MapScreen";
import { SettingsScreen } from "../screens/SettingsScreen";
import { TripScreen } from "../screens/TripScreen";
import { RootStackParamList, RootTabParamList } from "./types";

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

const TAB_ICONS: Record<keyof RootTabParamList, string> = {
  Map: "🗺️",
  Trip: "🧭",
  Chargers: "🔌",
  Favorites: "★",
  Settings: "⚙️",
};

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerTitleStyle: { fontWeight: "700" },
        tabBarActiveTintColor: "#0B3B36",
        tabBarIcon: () => <Text style={{ fontSize: 18 }}>{TAB_ICONS[route.name]}</Text>,
      })}
    >
      <Tab.Screen name="Map" component={MapScreen} options={{ title: "Map" }} />
      <Tab.Screen name="Trip" component={TripScreen} options={{ title: "Trip" }} />
      <Tab.Screen name="Chargers" component={ChargerListScreen} options={{ title: "Chargers" }} />
      <Tab.Screen name="Favorites" component={FavoritesScreen} options={{ title: "Favorites" }} />
      <Tab.Screen name="Settings" component={SettingsScreen} options={{ title: "Settings" }} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen
          name="ChargerDetail"
          component={ChargerDetailScreen}
          options={({ route }) => ({ title: route.params.station.title })}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
