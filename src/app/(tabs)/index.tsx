import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type TrackerTab = {
  id: string;
  title: string;
  completedToday: boolean;
  // Accent color for this row's Done button.
  color: string;
};

// Hard-coded for the scaffold; the add form comes in S2.
const INITIAL_TABS: TrackerTab[] = [
  {
    id: "equipment",
    title: "Equipment",
    completedToday: false,
    color: "#FCBA28", // amber
  },
  {
    id: "maintenance-history",
    title: "Maintenance History",
    completedToday: false,
    color: "#60A5FA", // blue
  },
  {
    id: "settings",
    title: "Settings",
    completedToday: false,
    color: "#A78BFA", // violet
  },
];

export default function HomeScreen() {
  const [tabs, setTabs] = useState<TrackerTab[]>(INITIAL_TABS);

  function toggleDone(id: string) {
    setTabs((current) =>
      current.map((tab) =>
        tab.id === id ? { ...tab, completedToday: !tab.completedToday } : tab,
      ),
    );
  }

  return (
    // No header above, so pad the top; the tab bar handles the bottom.
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <Text style={styles.title}>Tracker</Text>
      <Text style={styles.subtitle}>
        Keeping you and your equipment running.
      </Text>

      <View style={styles.list}>
        {tabs.map((tab) => (
          <View key={tab.id} style={styles.row}>
            <Text
              style={[
                styles.rowTitle,
                tab.completedToday && styles.rowTitleDone,
              ]}
            >
              {tab.title}
            </Text>

            <Pressable
              onPress={() => toggleDone(tab.id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: tab.completedToday }}
              accessibilityLabel={`${tab.title} done today`}
              hitSlop={8}
              // Green outline by default. Once done, it fills with the tab's
              // own color, which comes from the data, so it can't live in
              // StyleSheet.create.
              style={({ pressed }) => [
                styles.doneButton,
                tab.completedToday && {
                  borderColor: tab.color,
                  backgroundColor: tab.color,
                },
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[
                  styles.doneText,
                  tab.completedToday && styles.doneTextActive,
                ]}
              >
                Done
              </Text>
            </Pressable>
          </View>
        ))}

        {/* No onPress yet: the add form comes in S2. */}
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
        >
          <Text style={styles.addText}>+ Add equipment</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const GREEN = "#4ADE80";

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
  rowTitleDone: {
    color: "#737373",
    textDecorationLine: "line-through",
  },
  // Default (not done) look: green outline. When done, the border and
  // background switch to the tab's own color in the JSX.
  doneButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: GREEN,
  },
  doneText: {
    fontSize: 15,
    fontWeight: "600",
    color: GREEN,
  },
  doneTextActive: {
    color: "#121212",
  },
  addButton: {
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#3A3A3A",
  },
  addText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#D4D4D4",
  },
  pressed: {
    opacity: 0.6,
  },
});
