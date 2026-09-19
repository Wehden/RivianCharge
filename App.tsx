import { StatusBar } from "expo-status-bar";
import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { FavoritesProvider } from "./src/context/FavoritesContext";
import { HomeChargerProvider } from "./src/context/HomeChargerContext";
import { ThemeProvider, useTheme } from "./src/context/ThemeContext";
import { UnitsProvider } from "./src/context/UnitsContext";
import { VehicleProvider } from "./src/context/VehicleContext";
import { RootNavigator } from "./src/navigation";

function ThemedApp() {
  const { scheme } = useTheme();
  return (
    <>
      <RootNavigator />
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <VehicleProvider>
          <UnitsProvider>
            <FavoritesProvider>
              <HomeChargerProvider>
                <ThemedApp />
              </HomeChargerProvider>
            </FavoritesProvider>
          </UnitsProvider>
        </VehicleProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
