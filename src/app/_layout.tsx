import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Stack } from "expo-router";
import { useEffect } from "react";
import { Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { scheduleDailyReminder } from "@/lib/reminders";

// Sets how notifications behave and asks for permission to show them.
// Phones only: expo-notifications doesn't support the web.
async function setUpNotifications() {
  // How a notification shows while the app is open (SDK 58 handler shape;
  // the old shouldShowAlert is deprecated).
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  try {
    // Android 13+ only shows the permission prompt once a notification
    // channel exists, so create one first. Expo Go on Android can fail
    // here; that's not fatal, so carry on and still ask for permission.
    if (Platform.OS === "android") {
      try {
        await Notifications.setNotificationChannelAsync("default", {
          name: "Maintenance reminders",
          importance: AndroidImportance.DEFAULT,
        });
      } catch (error) {
        console.warn("Couldn't create the notification channel:", error);
      }
    }

    const permission = await Notifications.requestPermissionsAsync();
    console.log("Notification permission:", {
      status: permission.status,
      granted: permission.granted,
      canAskAgain: permission.canAskAgain,
    });

    if (permission.granted) {
      console.log("Notifications are allowed.");
      // Only with permission; replaces any earlier copy of the reminder.
      console.log(await scheduleDailyReminder());
    } else {
      console.warn(
        "Notifications are turned off for Lil-Buddy, so reminders won't " +
          "appear. They can be turned on in the phone's Settings app.",
      );
    }
  } catch (error) {
    // Never let a notification problem stop the app from starting.
    console.warn("Couldn't set up notifications:", error);
  }
}

export default function RootLayout() {
  // Once, when the app starts. Skipped in the browser.
  useEffect(() => {
    if (Platform.OS === "web") return;
    setUpNotifications();
  }, []);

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
