import { StatusBar } from "expo-status-bar";
import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { FavoritesProvider } from "./src/context/FavoritesContext";
import { HomeChargerProvider } from "./src/context/HomeChargerContext";
import { UnitsProvider } from "./src/context/UnitsContext";
import { VehicleProvider } from "./src/context/VehicleContext";
import { RootNavigator } from "./src/navigation";

export default function App() {
  return (
    <SafeAreaProvider>
      <VehicleProvider>
        <UnitsProvider>
          <FavoritesProvider>
            <HomeChargerProvider>
              <RootNavigator />
              <StatusBar style="auto" />
            </HomeChargerProvider>
          </FavoritesProvider>
        </UnitsProvider>
      </VehicleProvider>
    </SafeAreaProvider>
  );
}
