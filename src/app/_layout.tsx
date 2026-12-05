import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";

export default function RootLayout() {
  return (
    // Gestures (swipes, drags) only work inside this root view, so it
    // wraps the whole app. flex: 1 makes it fill the screen.
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack>
        {/* The tab layout draws its own header for each tab, so hide the
            stack's header for the (tabs) group only. */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </GestureHandlerRootView>
  );
}
