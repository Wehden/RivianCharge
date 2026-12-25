import { StatusBar } from "expo-status-bar";
import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { BatteryProvider } from "./src/context/BatteryContext";
import { FavoritesProvider } from "./src/context/FavoritesContext";
import { HomeChargerProvider } from "./src/context/HomeChargerContext";
import { NotificationsProvider } from "./src/context/NotificationsContext";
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
          <BatteryProvider>
            <UnitsProvider>
              <FavoritesProvider>
                <HomeChargerProvider>
                  <NotificationsProvider>
                    <ThemedApp />
                  </NotificationsProvider>
                </HomeChargerProvider>
              </FavoritesProvider>
            </UnitsProvider>
          </BatteryProvider>
        </VehicleProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
