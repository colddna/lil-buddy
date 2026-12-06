import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ResetDataRow from "@/components/ResetDataRow";
import {
  changeReminderTime,
  DEFAULT_REMINDER_TIME,
  formatReminderTime,
  loadReminderTime,
  reminderTimeToDate,
  type ReminderTime,
} from "@/lib/reminders";

const AMBER = "#FCBA28";
const IS_WEB = Platform.OS === "web";

// Placeholder rows; nothing is tappable yet.
const SETTINGS = [
  { id: "theme", label: "Theme", value: "Dark" },
  { id: "about", label: "About", value: "Lil-Buddy 1.0.0" },
];

export default function SettingsScreen() {
  const [reminderTime, setReminderTime] = useState<ReminderTime>(
    DEFAULT_REMINDER_TIME,
  );
  // iOS only: the time on the open picker (null while the picker is closed).
  const [iosDraft, setIosDraft] = useState<Date | null>(null);
  // Result of the last change, shown under the card.
  const [reminderMessage, setReminderMessage] = useState("");

  // Show the saved time.
  useEffect(() => {
    loadReminderTime().then(setReminderTime);
  }, []);

  async function applyTime(date: Date) {
    const time = { hour: date.getHours(), minute: date.getMinutes() };
    setReminderTime(time);
    setIosDraft(null);
    setReminderMessage("Saving...");
    setReminderMessage(await changeReminderTime(time));
  }

  // Android uses its own pop-up clock; iOS opens a picker inside the card.
  function openPicker() {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: reminderTimeToDate(reminderTime),
        mode: "time",
        onValueChange: (_event, date) => applyTime(date),
      });
    } else {
      setIosDraft(reminderTimeToDate(reminderTime));
    }
  }

  return (
    // No header above, so pad the top; the tab bar handles the bottom.
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <Text style={styles.title}>Settings</Text>
      <Text style={styles.subtitle}>Make Lil-Buddy work your way.</Text>

      <View style={styles.list}>
        {SETTINGS.map((item) => (
          <View key={item.id} style={styles.row}>
            <Text style={styles.rowTitle}>{item.label}</Text>
            <Text style={styles.value}>{item.value}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.sectionLabel}>Reminders</Text>
      <View style={styles.reminderCard}>
        <Pressable
          onPress={openPicker}
          disabled={IS_WEB || iosDraft !== null}
          accessibilityRole="button"
          accessibilityLabel={`Daily reminder at ${formatReminderTime(reminderTime)}. Change time`}
          style={({ pressed }) => [
            styles.reminderRow,
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.reminderText}>
            <Text style={styles.rowTitle}>Daily reminder</Text>
            <Text style={styles.reminderHint}>
              {IS_WEB
                ? "Reminders work on your phone."
                : "Tap to change the time"}
            </Text>
          </View>
          <Text style={styles.reminderTime}>
            {formatReminderTime(reminderTime)}
          </Text>
        </Pressable>

        {iosDraft !== null && (
          <View style={styles.iosPicker}>
            <DateTimePicker
              value={iosDraft}
              mode="time"
              display="spinner"
              themeVariant="dark"
              textColor="#F5F5F5"
              accentColor={AMBER}
              onValueChange={(_event, date) => setIosDraft(date)}
            />
            <View style={styles.pickerButtons}>
              <Pressable
                onPress={() => setIosDraft(null)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.cancelButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => applyTime(iosDraft)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.saveButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.saveText}>Save</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
      {reminderMessage !== "" && (
        <Text style={styles.reminderMessage}>{reminderMessage}</Text>
      )}

      <Text style={styles.sectionLabel}>Data</Text>
      <ResetDataRow />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  title: {
    fontSize: 34,
    fontWeight: "700",
    color: "#F5F5F5",
    textAlign: "center",
  },
  subtitle: {
    marginTop: 4,
    fontSize: 16,
    color: "#A3A3A3",
    textAlign: "center",
  },
  list: {
    marginTop: 28,
    gap: 12,
  },
  sectionLabel: {
    marginTop: 28,
    marginBottom: 10,
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    color: "#737373",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  rowTitle: {
    flex: 1,
    marginRight: 12,
    fontSize: 17,
    color: "#F5F5F5",
  },
  value: {
    fontSize: 15,
    color: "#A3A3A3",
  },
  reminderCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2C2C2C",
    overflow: "hidden",
  },
  reminderRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  reminderText: {
    flex: 1,
    marginRight: 12,
  },
  reminderHint: {
    marginTop: 2,
    fontSize: 13,
    color: "#A3A3A3",
  },
  reminderTime: {
    fontSize: 17,
    fontWeight: "600",
    color: AMBER,
  },
  iosPicker: {
    borderTopWidth: 1,
    borderTopColor: "#2C2C2C",
    paddingBottom: 12,
    paddingHorizontal: 16,
  },
  pickerButtons: {
    flexDirection: "row",
    gap: 10,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#3A3A3A",
    alignItems: "center",
  },
  cancelText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#F5F5F5",
  },
  saveButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: AMBER,
    alignItems: "center",
  },
  saveText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#121212",
  },
  reminderMessage: {
    marginTop: 8,
    fontSize: 14,
    color: "#A3A3A3",
    textAlign: "center",
  },
  pressed: {
    opacity: 0.6,
  },
});
