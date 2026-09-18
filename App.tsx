import { StatusBar } from "expo-status-bar";
import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { FavoritesProvider } from "./src/context/FavoritesContext";
import { UnitsProvider } from "./src/context/UnitsContext";
import { VehicleProvider } from "./src/context/VehicleContext";
import { RootNavigator } from "./src/navigation";

export default function App() {
  return (
    <SafeAreaProvider>
      <VehicleProvider>
        <UnitsProvider>
          <FavoritesProvider>
            <RootNavigator />
            <StatusBar style="auto" />
          </FavoritesProvider>
        </UnitsProvider>
      </VehicleProvider>
    </SafeAreaProvider>
  );
}
