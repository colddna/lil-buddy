import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Placeholder data until real maintenance logs exist.
const MAINTENANCE = [
  { id: "mower", name: "Lawn mower", status: "Cleaned" },
  { id: "washer", name: "Pressure washer", status: "Lubed" },
  { id: "generator", name: "Generator", status: "Checked" },
];

export default function MaintenanceHistoryScreen() {
  return (
    // No header above, so pad the top; the tab bar handles the bottom.
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <Text style={styles.title}>Maintenance History</Text>
      <Text style={styles.subtitle}>
        What&rsquo;s been cleaned, lubed and checked.
      </Text>

      <View style={styles.list}>
        {MAINTENANCE.map((item) => (
          <View key={item.id} style={styles.row}>
            <Text style={styles.rowTitle}>{item.name}</Text>
            <Text style={styles.status}>{item.status}</Text>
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
  status: {
    fontSize: 15,
    fontWeight: "600",
    color: "#A3A3A3",
  },
});
