import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

// Fixed id, so scheduling again replaces the reminder instead of adding a
// second copy (the app sets it up on every launch).
const DAILY_REMINDER_ID = "daily-maintenance-reminder";

// Where the chosen reminder time is saved, so it survives a restart.
const REMINDER_TIME_KEY = "reminderTime";

export type ReminderTime = { hour: number; minute: number };

export const DEFAULT_REMINDER_TIME: ReminderTime = { hour: 8, minute: 0 };

// Today's date at the reminder time (the pickers work with Date objects).
export function reminderTimeToDate({ hour, minute }: ReminderTime): Date {
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date;
}

// "8:00 AM" (or "08:00" on phones set to 24-hour time).
export function formatReminderTime(time: ReminderTime): string {
  return reminderTimeToDate(time).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

function isReminderTime(value: unknown): value is ReminderTime {
  if (typeof value !== "object" || value === null) return false;
  const { hour, minute } = value as Record<string, unknown>;
  return (
    Number.isInteger(hour) &&
    Number.isInteger(minute) &&
    (hour as number) >= 0 &&
    (hour as number) <= 23 &&
    (minute as number) >= 0 &&
    (minute as number) <= 59
  );
}

// The saved time, or 8:00 AM if none was picked yet (or it's unreadable).
export async function loadReminderTime(): Promise<ReminderTime> {
  try {
    const saved = await AsyncStorage.getItem(REMINDER_TIME_KEY);
    if (saved !== null) {
      const parsed: unknown = JSON.parse(saved);
      if (isReminderTime(parsed)) return parsed;
    }
  } catch (error) {
    console.warn("Couldn't load the reminder time:", error);
  }
  return DEFAULT_REMINDER_TIME;
}

// Schedules "Time to check your maintenance logs." every day at the given
// time (or the saved time, if none is given). Returns a short message a
// screen can show the user. On the web nothing is scheduled, because
// notifications only work on phones.
export async function scheduleDailyReminder(
  time?: ReminderTime,
): Promise<string> {
  if (Platform.OS === "web") {
    return "Reminders work on your phone.";
  }

  const { hour, minute } = time ?? (await loadReminderTime());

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
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
    });

    return `Daily reminder set for ${formatReminderTime({ hour, minute })}.`;
  } catch (error) {
    console.warn("Couldn't schedule the daily reminder:", error);
    return "Couldn't set the daily reminder.";
  }
}

// Called when the user picks a new time: saves it, clears every scheduled
// notification, then schedules the daily reminder at the new time.
export async function changeReminderTime(time: ReminderTime): Promise<string> {
  try {
    await AsyncStorage.setItem(REMINDER_TIME_KEY, JSON.stringify(time));
  } catch (error) {
    console.warn("Couldn't save the reminder time:", error);
  }

  if (Platform.OS === "web") {
    return "Reminders work on your phone.";
  }

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();

    const permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) {
      return (
        `Time saved (${formatReminderTime(time)}), but notifications are ` +
        "off. Turn them on in your phone's Settings app."
      );
    }
  } catch (error) {
    console.warn("Couldn't update the reminder:", error);
    return "Couldn't set the daily reminder.";
  }

  return scheduleDailyReminder(time);
}
