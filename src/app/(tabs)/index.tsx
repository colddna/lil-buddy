import { useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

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

// How far (in pixels) a card must be dragged left or right to count.
const SWIPE_THRESHOLD = 120;

type SwipeableCardProps = {
  item: Equipment;
  doneColor: string;
  onSetDone: (id: string, done: boolean) => void;
};

// One equipment card. Swipe right past SWIPE_THRESHOLD to mark it done,
// swipe left past it to undo. It always springs back to its place.
function SwipeableCard({ item, doneColor, onSetDone }: SwipeableCardProps) {
  // How far the card is currently dragged. A shared value lives on the UI
  // thread, so the card follows the finger without re-rendering React.
  const translateX = useSharedValue(0);

  const pan = usePanGesture({
    // Only start after 10px of sideways movement (either way), and give up
    // if the finger moves 10px up or down first, so the list can scroll.
    activeOffsetX: [-10, 10],
    failOffsetY: [-10, 10],
    onUpdate: (event) => {
      "worklet";
      // Follow the finger in both directions.
      translateX.set(event.translationX);
    },
    onDeactivate: (event) => {
      "worklet";
      if (!event.canceled) {
        // State lives in React (the JS thread), so hop back there.
        if (event.translationX > SWIPE_THRESHOLD) {
          scheduleOnRN(onSetDone, item.id, true); // right: done
        } else if (event.translationX < -SWIPE_THRESHOLD) {
          scheduleOnRN(onSetDone, item.id, false); // left: undo
        }
      }
      translateX.set(withSpring(0));
    },
  });

  const slideStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.card, slideStyle]}>
        <View style={styles.cardText}>
          <Text
            style={[
              styles.cardTitle,
              item.completedToday && styles.cardTitleDone,
            ]}
          >
            {item.title}
          </Text>
          <Text
            style={[
              styles.cardTask,
              item.completedToday && styles.cardTaskDone,
            ]}
          >
            {item.maintenanceTask}
          </Text>
        </View>

        <Pressable
          onPress={() => onSetDone(item.id, !item.completedToday)}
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
      </Animated.View>
    </GestureDetector>
  );
}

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

  // Swipes set an explicit value (right = done, left = not done); the Done
  // button passes the opposite of the current value to toggle.
  function setDone(id: string, done: boolean) {
    setEquipment((current) =>
      current.map((item) =>
        item.id === id ? { ...item, completedToday: done } : item,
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
        renderItem={({ item, index }) => (
          <SwipeableCard
            item={item}
            doneColor={DONE_COLORS[index % DONE_COLORS.length]}
            onSetDone={setDone}
          />
        )}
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
  // Completed: the card keeps its normal color; only the text is
  // struck through (and the Done button fills in).
  cardTitleDone: {
    color: "#737373",
    textDecorationLine: "line-through",
  },
  cardTask: {
    marginTop: 2,
    fontSize: 14,
    color: "#A3A3A3",
  },
  cardTaskDone: {
    color: "#737373",
    textDecorationLine: "line-through",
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
