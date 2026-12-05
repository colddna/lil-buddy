import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack>
      {/* The tab layout draws its own header for each tab, so hide the
          stack's header for the (tabs) group only. */}
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    </Stack>
  );
}
