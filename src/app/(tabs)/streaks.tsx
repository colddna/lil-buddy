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
    // Top and bottom are handled by the tab header and tab bar.
    <SafeAreaView style={styles.container} edges={["left", "right"]}>
      <Text style={styles.heading}>Maintenance History</Text>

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
  status: {
    fontSize: 15,
    fontWeight: "600",
    color: "#A3A3A3",
  },
});
