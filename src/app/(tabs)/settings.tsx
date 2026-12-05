import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Placeholder rows; nothing is tappable yet.
const SETTINGS = [
  { id: "theme", label: "Theme", value: "Dark" },
  { id: "reminders", label: "Reminders", value: "Off" },
  { id: "about", label: "About", value: "Lil-Buddy 1.0.0" },
];

export default function SettingsScreen() {
  return (
    // Top and bottom are handled by the tab header and tab bar.
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      <Text style={styles.heading}>Settings</Text>

      <View style={styles.list}>
        {SETTINGS.map((item) => (
          <View key={item.id} style={styles.row}>
            <Text style={styles.rowTitle}>{item.label}</Text>
            <Text style={styles.value}>{item.value}</Text>
          </View>
        ))}
      </View>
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
  heading: {
    fontSize: 28,
    fontWeight: "700",
    color: "#F5F5F5",
  },
  list: {
    marginTop: 20,
    gap: 12,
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
});
