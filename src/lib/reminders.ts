import * as Notifications from "expo-notifications";
import { SchedulableTriggerInputTypes } from "expo-notifications";
import { Platform } from "react-native";

// Fixed id, so scheduling again replaces the reminder instead of adding a
// second copy (the app sets it up on every launch).
const DAILY_REMINDER_ID = "daily-maintenance-reminder";

// Schedules "Time to check your maintenance logs." for 8:00 AM every day.
// Returns a short message a screen can show the user. On the web nothing
// is scheduled, because notifications only work on phones.
export async function scheduleDailyReminder(): Promise<string> {
  if (Platform.OS === "web") {
    return "Reminders work on your phone.";
  }

  try {
    // Clear any earlier copy first (this is fine if there isn't one).
    await Notifications.cancelScheduledNotificationAsync(DAILY_REMINDER_ID);

    await Notifications.scheduleNotificationAsync({
      identifier: DAILY_REMINDER_ID,
      content: {
        title: "Lil-Buddy",
        body: "Time to check your maintenance logs.",
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DAILY,
        hour: 8,
        minute: 0,
      },
    });

    return "Daily reminder set for 8:00 AM.";
  } catch (error) {
    console.warn("Couldn't schedule the daily reminder:", error);
    return "Couldn't set the daily reminder.";
  }
}

// Sends a test notification 5 seconds from now, so reminders can be checked
// without waiting for 8 AM. Asks for permission first if needed. Returns a
// short message for the screen.
export async function sendTestNotification(): Promise<string> {
  if (Platform.OS === "web") {
    return "Reminders work on your phone.";
  }

  try {
    let permission = await Notifications.getPermissionsAsync();
    if (!permission.granted && permission.canAskAgain) {
      permission = await Notifications.requestPermissionsAsync();
    }
    if (!permission.granted) {
      return "Notifications are off. Turn them on in your phone's Settings app.";
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Lil-Buddy",
        body: "Test: Time to check your maintenance logs.",
      },
      trigger: {
        type: SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 5,
      },
    });
    return "Test notification coming in 5 seconds.";
  } catch (error) {
    console.warn("Couldn't send the test notification:", error);
    return "Couldn't send the test notification.";
  }
}
