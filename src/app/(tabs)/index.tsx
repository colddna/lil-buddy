import { useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Equipment = {
  id: string;
  title: string;
  maintenanceTask: string;
  completedToday: boolean;
};

const SEED_EQUIPMENT: Equipment[] = [
  {
    id: "1",
    title: "Miller XMT 400",
    maintenanceTask: "Inspect welding cables",
    completedToday: false,
  },
  {
    id: "2",
    title: "Air Compressor",
    maintenanceTask: "Change oil",
    completedToday: false,
  },
  {
    id: "3",
    title: "Plasma Cutter",
    maintenanceTask: "Inspect consumables",
    completedToday: false,
  },
];

const AMBER = "#FCBA28";
const GREEN = "#4ADE80";

// A tapped Done button fills with one of these, cycling by position in
// the list, so neighbouring cards get different colors.
const DONE_COLORS = [AMBER, "#60A5FA", "#A78BFA"]; // amber, blue, violet

export default function HomeScreen() {
  const [equipment, setEquipment] = useState<Equipment[]>(SEED_EQUIPMENT);
  const [newEquipment, setNewEquipment] = useState("");
  const [newMaintenance, setNewMaintenance] = useState("");

  const canAdd =
    newEquipment.trim().length > 0 && newMaintenance.trim().length > 0;

  function addEquipment() {
    if (!canAdd) return;
    setEquipment((current) => [
      ...current,
      {
        id: Date.now().toString(),
        title: newEquipment.trim(),
        maintenanceTask: newMaintenance.trim(),
        completedToday: false,
      },
    ]);
    setNewEquipment("");
    setNewMaintenance("");
  }

  function toggleDone(id: string) {
    setEquipment((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, completedToday: !item.completedToday }
          : item,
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

      <View style={styles.form}>
        <TextInput
          style={styles.input}
          value={newEquipment}
          onChangeText={setNewEquipment}
          placeholder="Equipment (e.g. Miller XMT 400)"
          placeholderTextColor="#737373"
          accessibilityLabel="New equipment name"
          returnKeyType="next"
        />
        <TextInput
          style={styles.input}
          value={newMaintenance}
          onChangeText={setNewMaintenance}
          placeholder="Maintenance task (e.g. Change oil)"
          placeholderTextColor="#737373"
          accessibilityLabel="Maintenance task"
          returnKeyType="done"
          onSubmitEditing={addEquipment}
        />
        <Pressable
          onPress={addEquipment}
          disabled={!canAdd}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canAdd }}
          style={({ pressed }) => [
            styles.addButton,
            !canAdd && styles.addButtonDisabled,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.addText}>Add</Text>
        </Pressable>
      </View>

      <FlatList
        data={equipment}
        keyExtractor={(item) => item.id}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item, index }) => {
          const doneColor = DONE_COLORS[index % DONE_COLORS.length];
          return (
            <View style={styles.card}>
              <View style={styles.cardText}>
                <Text
                  style={[
                    styles.cardTitle,
                    item.completedToday && styles.cardTitleDone,
                  ]}
                >
                  {item.title}
                </Text>
                <Text style={styles.cardTask}>{item.maintenanceTask}</Text>
              </View>

              <Pressable
                onPress={() => toggleDone(item.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: item.completedToday }}
                accessibilityLabel={`${item.title}: ${item.maintenanceTask} done today`}
                hitSlop={8}
                // Green outline by default. Once done, it fills with this
                // card's color, which is picked at render time, so it can't
                // live in StyleSheet.create.
                style={({ pressed }) => [
                  styles.doneButton,
                  item.completedToday && {
                    borderColor: doneColor,
                    backgroundColor: doneColor,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.doneText,
                    item.completedToday && styles.doneTextActive,
                  ]}
                >
                  Done
                </Text>
              </Pressable>
            </View>
          );
        }}
      />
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
  form: {
    marginTop: 28,
    gap: 10,
  },
  input: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: 16,
    color: "#F5F5F5",
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  addButton: {
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: AMBER,
  },
  addButtonDisabled: {
    opacity: 0.4,
  },
  addText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#121212",
  },
  list: {
    flex: 1,
    marginTop: 24,
  },
  listContent: {
    gap: 12,
    paddingBottom: 24,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  cardText: {
    flex: 1,
    marginRight: 12,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#F5F5F5",
  },
  cardTitleDone: {
    color: "#737373",
    textDecorationLine: "line-through",
  },
  cardTask: {
    marginTop: 2,
    fontSize: 14,
    color: "#A3A3A3",
  },
  // Default (not done) look: green outline. When done, the border and
  // background switch to the card's color in the JSX.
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
  pressed: {
    opacity: 0.6,
  },
});
