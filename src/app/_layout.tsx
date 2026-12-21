import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#0f172a" },
          headerTintColor: "#f8fafc",
          headerTitleStyle: { fontWeight: "700" },
          contentStyle: { backgroundColor: "#020617" },
        }}
      >
        <Stack.Screen
          name="index"
          options={{ title: "PulseOps Monitors" }}
        />
        <Stack.Screen
          name="monitor/[id]"
          options={{ title: "Monitor Details" }}
        />
        <Stack.Screen
          name="check"
          options={{ title: "Quick Health Check" }}
        />
      </Stack>
    </SafeAreaProvider>
  );
}
