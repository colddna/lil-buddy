import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ResetDataRow from "@/components/ResetDataRow";
import { sendTestNotification } from "@/lib/reminders";

// Placeholder rows; nothing is tappable yet.
const SETTINGS = [
  { id: "theme", label: "Theme", value: "Dark" },
  { id: "reminders", label: "Reminders", value: "Off" },
  { id: "about", label: "About", value: "Lil-Buddy 1.0.0" },
];

export default function SettingsScreen() {
  // Result of the last test tap, shown under the button.
  const [testMessage, setTestMessage] = useState("");

  async function handleTestPress() {
    setTestMessage("Sending...");
    setTestMessage(await sendTestNotification());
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

      <Text style={styles.sectionLabel}>Notifications</Text>
      <Pressable
        onPress={handleTestPress}
        accessibilityRole="button"
        style={({ pressed }) => [styles.testButton, pressed && styles.pressed]}
      >
        <Text style={styles.testButtonText}>Send test notification</Text>
      </Pressable>
      {testMessage !== "" && (
        <Text style={styles.testMessage}>{testMessage}</Text>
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
  testButton: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FCBA28",
    alignItems: "center",
  },
  pressed: {
    opacity: 0.6,
  },
  testButtonText: {
    fontSize: 17,
    fontWeight: "600",
    color: "#FCBA28",
  },
  testMessage: {
    marginTop: 8,
    fontSize: 14,
    color: "#A3A3A3",
    textAlign: "center",
  },
});
