import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useLayoutEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import CompletionDialog from "@/components/CompletionDialog";
import ConfirmDialog from "@/components/ConfirmDialog";
import EquipmentCard, {
  CARD_GAP,
  DragOverlay,
  type Equipment,
  type ReorderState,
} from "@/components/EquipmentCard";
import { EQUIPMENT_STORAGE_KEY, onAppDataReset } from "@/lib/appData";
import { addHistoryEntry } from "@/lib/history";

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

// AsyncStorage key the equipment list is saved under (shared with the
// Settings tab's reset).
const STORAGE_KEY = EQUIPMENT_STORAGE_KEY;

// Checks that saved data really is a list of equipment, so a corrupt or
// outdated value can't crash the screen.
function isEquipmentList(value: unknown): value is Equipment[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === "object" &&
        item !== null &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        typeof item.maintenanceTask === "string" &&
        typeof item.completedToday === "boolean" &&
        (item.completedAt === undefined ||
          typeof item.completedAt === "string"),
    )
  );
}

// Returns a copy of the list with one item moved to a new position.
function moveItem(list: Equipment[], id: string, toIndex: number) {
  const fromIndex = list.findIndex((item) => item.id === id);
  if (fromIndex === -1 || fromIndex === toIndex) return list;
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export default function HomeScreen() {
  const [equipment, setEquipment] = useState<Equipment[]>(SEED_EQUIPMENT);
  // False until saved equipment has been read, so the save effect can't
  // overwrite it with the seed list first.
  const [hasLoaded, setHasLoaded] = useState(false);
  const [newEquipment, setNewEquipment] = useState("");
  const [newMaintenance, setNewMaintenance] = useState("");
  // Which card is being dragged (null when none). Shows the floating copy
  // and turns off list scrolling.
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const reorder: ReorderState = {
    order: useSharedValue(SEED_EQUIPMENT.map((item) => item.id)),
    heights: useSharedValue<Record<string, number>>({}),
    activeId: useSharedValue<string | null>(null),
    fromIndex: useSharedValue(-1),
    toIndex: useSharedValue(-1),
    dragY: useSharedValue(0),
    scrollY: useSharedValue(0),
  };
  const { order, activeId, fromIndex, toIndex, dragY, scrollY } = reorder;

  // 1) On mount: load saved equipment, if there is any.
  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (cancelled || saved === null) return;
        const parsed: unknown = JSON.parse(saved);
        if (isEquipmentList(parsed)) setEquipment(parsed);
      })
      .catch((error) => {
        // Unreadable data: keep the seed list rather than crash.
        console.warn("Couldn't load saved equipment", error);
      })
      .finally(() => {
        if (!cancelled) setHasLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // 2) Whenever the equipment changes: save it, but only once loading is
  // done (otherwise the seed list would overwrite what was saved).
  useEffect(() => {
    if (!hasLoaded) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(equipment)).catch(
      (error) => {
        console.warn("Couldn't save equipment", error);
      },
    );
  }, [equipment, hasLoaded]);

  // 3) When Settings resets all data: empty the list, starter cards too.
  useEffect(() => onAppDataReset(() => setEquipment([])), []);

  // Track the list's scroll position so the floating copy lines up.
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
  });

  // Keep the cards' copy of the order in step with React's list.
  useLayoutEffect(() => {
    order.set(equipment.map((item) => item.id));
  }, [equipment, order]);

  // When a drag ends, put every card's animation back to rest. This runs
  // after React has re-rendered the list in its new order.
  useLayoutEffect(() => {
    if (draggingId !== null) return;
    activeId.set(null);
    fromIndex.set(-1);
    toIndex.set(-1);
    dragY.set(0);
  }, [draggingId, equipment, activeId, fromIndex, toIndex, dragY]);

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

  // Logs one completion: adds it to Maintenance History and, if it's the
  // newest one, makes it the card's "last done" time.
  function recordCompletion(item: Equipment, completedAt: Date) {
    const stamp = completedAt.toISOString();
    addHistoryEntry({
      equipmentId: item.id,
      title: item.title,
      maintenanceTask: item.maintenanceTask,
      completedAt: stamp,
    });
    setEquipment((current) =>
      current.map((entry) =>
        entry.id === item.id &&
        (!entry.completedAt || stamp > entry.completedAt)
          ? { ...entry, completedAt: stamp }
          : entry,
      ),
    );
  }

  // The card asking "completed today or another date?" (Done or swipe
  // right), and the one asking "delete?" (swipe left).
  const [pendingDoneId, setPendingDoneId] = useState<string | null>(null);
  const pendingItem = equipment.find((item) => item.id === pendingDoneId);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const deleteItem = equipment.find((item) => item.id === pendingDeleteId);

  function deleteEquipment(id: string) {
    setEquipment((current) => current.filter((item) => item.id !== id));
  }

  function editEquipment(id: string, title: string, maintenanceTask: string) {
    setEquipment((current) =>
      current.map((item) =>
        item.id === id ? { ...item, title, maintenanceTask } : item,
      ),
    );
  }

  function finishDrag(id: string, to: number) {
    setEquipment((current) => moveItem(current, id, to));
    setDraggingId(null);
  }

  // Screen-reader "Move up" / "Move down".
  function moveByOne(id: string, direction: -1 | 1) {
    setEquipment((current) => {
      const to = current.findIndex((item) => item.id === id) + direction;
      if (to < 0 || to >= current.length) return current;
      return moveItem(current, id, to);
    });
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      {/* No header above, so pad the top; the tab bar handles the bottom. */}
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

        <View style={styles.list}>
          <Animated.FlatList
            data={equipment}
            keyExtractor={(item) => item.id}
            style={styles.listScroll}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
            onScroll={onScroll}
            scrollEventThrottle={16}
            // Hold the list still while a card is being dragged.
            scrollEnabled={draggingId === null}
            ListEmptyComponent={
              <Text style={styles.empty}>
                No equipment yet. Add your first one above.
              </Text>
            }
            renderItem={({ item, index }) => (
              <EquipmentCard
                item={item}
                index={index}
                reorder={reorder}
                onDone={setPendingDoneId}
                onSwipeDelete={setPendingDeleteId}
                onDragStart={setDraggingId}
                onDragEnd={finishDrag}
                onMove={moveByOne}
                onEdit={editEquipment}
                onDelete={deleteEquipment}
              />
            )}
          />

          {/* The lifted copy of the dragged card, drawn above the list. */}
          {draggingId !== null &&
            equipment.some((item) => item.id === draggingId) && (
              <DragOverlay
                item={equipment.find((item) => item.id === draggingId)!}
                index={equipment.findIndex((item) => item.id === draggingId)}
                reorder={reorder}
              />
            )}
        </View>

        {pendingItem && (
          <CompletionDialog
            key={pendingItem.id}
            item={pendingItem}
            onConfirm={(completedAt) => {
              recordCompletion(pendingItem, completedAt);
              setPendingDoneId(null);
            }}
            onCancel={() => setPendingDoneId(null)}
          />
        )}

        {deleteItem && (
          <ConfirmDialog
            title={`Delete ${deleteItem.title}?`}
            message="This card will be removed from your equipment list. Its maintenance history stays. This can't be undone."
            confirmLabel="Delete"
            cancelLabel="Keep"
            onConfirm={() => {
              deleteEquipment(deleteItem.id);
              setPendingDeleteId(null);
            }}
            onCancel={() => setPendingDeleteId(null)}
          />
        )}
      </SafeAreaView>
    </KeyboardAvoidingView>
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
  // Wraps the list and the floating drag copy, which is positioned on top.
  list: {
    flex: 1,
    marginTop: 24,
  },
  empty: {
    marginTop: 24,
    fontSize: 15,
    color: "#8A8A8A",
    textAlign: "center",
  },
  listScroll: {
    flex: 1,
  },
  listContent: {
    // Cards measure their positions with this same gap.
    gap: CARD_GAP,
    paddingBottom: 24,
  },
  pressed: {
    opacity: 0.6,
  },
});
