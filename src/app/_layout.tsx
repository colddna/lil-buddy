import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack>
      {/* The home screen draws its own "Tracker" title, so hide the
          default header (which would just say "index"). */}
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  );
}
