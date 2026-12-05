import { Link } from "expo-router";
import { useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type AccessibilityActionEvent,
} from "react-native";
import {
  GestureDetector,
  useCompetingGestures,
  usePanGesture,
} from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

export type Equipment = {
  id: string;
  title: string;
  maintenanceTask: string;
  completedToday: boolean;
  // When it was last marked done (ISO date-time). Cleared on undo.
  completedAt?: string;
};

// Drag state shared by every card. Shared values live on the UI thread,
// so cards can slide around each frame without re-rendering React.
export type ReorderState = {
  order: SharedValue<string[]>; // card ids, top to bottom
  heights: SharedValue<Record<string, number>>; // measured card heights
  activeId: SharedValue<string | null>; // card being dragged, if any
  fromIndex: SharedValue<number>; // where the dragged card started
  toIndex: SharedValue<number>; // where it would land right now
  dragY: SharedValue<number>; // how far it has been dragged up/down
  scrollY: SharedValue<number>; // how far the list is scrolled
};

const AMBER = "#FCBA28";
const GREEN = "#4ADE80";
const RED = "#F87171";
const CARD_BG = "#1E1E1E";
const CARD_BG_LIFTED = "#262626";
const CARD_BORDER = "#2C2C2C";

// How far (in pixels) a card must be swiped left or right to count.
const SWIPE_THRESHOLD = 120;
// How long (ms) to hold a card before it lifts for reordering.
const LONG_PRESS_MS = 400;
// Space between cards; must match listContent's gap in the screen.
export const CARD_GAP = 12;

// Where would the dragged card land? Count the other cards whose middle
// is above the dragged card's middle.
function targetIndex(
  order: string[],
  heights: Record<string, number>,
  draggedId: string,
  dragY: number,
) {
  "worklet";
  let top = 0;
  let draggedTop = 0;
  const middles: number[] = [];
  for (const id of order) {
    const height = heights[id] ?? 0;
    if (id === draggedId) draggedTop = top;
    else middles.push(top + height / 2);
    top += height + CARD_GAP;
  }
  const draggedMiddle = draggedTop + dragY + (heights[draggedId] ?? 0) / 2;
  return middles.filter((middle) => middle < draggedMiddle).length;
}

// Distance from the top of the list to the card at `index`.
function topOf(
  order: string[],
  heights: Record<string, number>,
  index: number,
) {
  "worklet";
  let top = 0;
  for (let i = 0; i < index; i++) top += (heights[order[i]] ?? 0) + CARD_GAP;
  return top;
}

// How far the dragged card must travel to sit exactly in its new slot.
function slotOffset(
  order: string[],
  heights: Record<string, number>,
  from: number,
  to: number,
) {
  "worklet";
  if (to === from) return 0;
  // Moving down: it ends where the card at `to` ends. Moving up: where
  // the card at `to` starts.
  if (to > from) {
    const end = topOf(order, heights, to + 1) - CARD_GAP;
    return end - (heights[order[from]] ?? 0) - topOf(order, heights, from);
  }
  return topOf(order, heights, to) - topOf(order, heights, from);
}

type CardContentProps = {
  item: Equipment;
  index: number;
  onSetDone?: (id: string, done: boolean) => void;
  onMove?: (id: string, direction: -1 | 1) => void;
  onStartEdit?: () => void;
  // Tapping the text opens the detail screen. Off for the floating copy.
  linked?: boolean;
  // Set to true by the card's swipe or drag, so that touch doesn't also
  // count as a tap on the link.
  panned?: SharedValue<boolean>;
};

// On the web the link is a real <a>, and browsers let you drag links,
// which would steal the swipe. Turn that off.
function disableLinkDrag(node: object | null) {
  if (Platform.OS === "web" && node) {
    (node as unknown as HTMLElement).setAttribute("draggable", "false");
  }
}

// What's inside a card: priority badge, text and Done button. Used by the
// real card and by the floating copy shown while dragging.
function CardContent({
  item,
  index,
  onSetDone,
  onMove,
  onStartEdit,
  linked = false,
  panned,
}: CardContentProps) {
  function handleAccessibilityAction(event: AccessibilityActionEvent) {
    if (event.nativeEvent.actionName === "moveUp") onMove?.(item.id, -1);
    if (event.nativeEvent.actionName === "moveDown") onMove?.(item.id, 1);
  }

  // Link checks this first: if the touch turned into a swipe or drag,
  // preventDefault() tells it not to open the detail screen.
  // (A touch event on phones, a mouse click on the web.)
  function handlePress(event: { preventDefault: () => void }) {
    if (panned?.get()) event.preventDefault();
  }

  return (
    <>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>#{index + 1}</Text>
      </View>

      {/* Tapping the text opens the detail screen (/equipment/{item.id}).
          A swipe or drag that starts here never opens it. */}
      <Link
        href={{ pathname: "/equipment/[id]", params: { id: item.id } }}
        asChild
        disabled={!linked}
        onPress={handlePress}
      >
        <Pressable
          ref={disableLinkDrag}
          // Link (asChild) only keeps a plain style object, so the pressed
          // dimming goes on the inner View below. flex: 1 here keeps the
          // text filling the card, which pushes Done to the far right.
          style={styles.cardText}
          // Screen readers can't drag, so offer Move up / Move down actions.
          accessible
          accessibilityRole={linked ? "link" : undefined}
          accessibilityLabel={`Priority ${index + 1}: ${item.title}, ${item.maintenanceTask}`}
          accessibilityHint={
            linked
              ? "Opens details. Swipe up or down to move this card"
              : undefined
          }
          accessibilityActions={[
            { name: "moveUp", label: "Move up" },
            { name: "moveDown", label: "Move down" },
          ]}
          onAccessibilityAction={handleAccessibilityAction}
        >
          {({ pressed }) => (
            <View style={linked && pressed && styles.pressed}>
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
          )}
        </Pressable>
      </Link>

      <Pressable
        onPress={onStartEdit}
        accessibilityRole="button"
        accessibilityLabel={`Edit ${item.title}`}
        hitSlop={8}
        style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
      >
        <Text style={styles.editText}>Edit</Text>
      </Pressable>

      <Pressable
        onPress={() => onSetDone?.(item.id, !item.completedToday)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: item.completedToday }}
        accessibilityLabel={`${item.title}: ${item.maintenanceTask} done today`}
        hitSlop={8}
        style={({ pressed }) => [
          styles.doneButton,
          item.completedToday && styles.doneButtonActive,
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
    </>
  );
}

type EditFormProps = {
  item: Equipment;
  index: number;
  onSave: (title: string, maintenanceTask: string) => void;
  onCancel: () => void;
  onDelete: () => void;
};

// The card while it's being edited: two inputs, then Delete on the left
// and Cancel / Save on the right. Delete asks once more before removing.
function EditForm({ item, index, onSave, onCancel, onDelete }: EditFormProps) {
  const [title, setTitle] = useState(item.title);
  const [maintenanceTask, setMaintenanceTask] = useState(item.maintenanceTask);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const canSave = title.trim().length > 0 && maintenanceTask.trim().length > 0;

  if (confirmingDelete) {
    return (
      <>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>#{index + 1}</Text>
        </View>
        <View style={styles.editForm} accessibilityLiveRegion="polite">
          <Text style={styles.deleteTitle}>Delete {item.title}?</Text>
          <Text style={styles.deleteMessage}>
            This card and its Done history will be removed. This can&rsquo;t be
            undone.
          </Text>
          <View style={styles.editActions}>
            <Pressable
              onPress={() => setConfirmingDelete(false)}
              accessibilityRole="button"
              hitSlop={8}
              style={({ pressed }) => [
                styles.cancelButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.cancelText}>Keep</Text>
            </Pressable>
            <Pressable
              onPress={onDelete}
              accessibilityRole="button"
              accessibilityLabel={`Yes, delete ${item.title}`}
              hitSlop={8}
              style={({ pressed }) => [
                styles.deleteConfirmButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.deleteConfirmText}>Delete</Text>
            </Pressable>
          </View>
        </View>
      </>
    );
  }

  return (
    <>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>#{index + 1}</Text>
      </View>

      <View style={styles.editForm}>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Equipment"
          placeholderTextColor="#6B6B6B"
          accessibilityLabel={`Edit name of ${item.title}`}
          autoFocus
          returnKeyType="next"
          style={styles.editInput}
        />
        <TextInput
          value={maintenanceTask}
          onChangeText={setMaintenanceTask}
          placeholder="Maintenance task"
          placeholderTextColor="#6B6B6B"
          accessibilityLabel={`Edit maintenance task for ${item.title}`}
          returnKeyType="done"
          onSubmitEditing={() => {
            if (canSave) onSave(title.trim(), maintenanceTask.trim());
          }}
          style={styles.editInput}
        />
        <View style={styles.editActions}>
          <Pressable
            onPress={() => setConfirmingDelete(true)}
            accessibilityRole="button"
            accessibilityLabel={`Delete ${item.title}`}
            hitSlop={8}
            style={({ pressed }) => [
              styles.deleteButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.deleteText}>Delete</Text>
          </Pressable>
          <View style={styles.spacer} />
          <Pressable
            onPress={onCancel}
            accessibilityRole="button"
            hitSlop={8}
            style={({ pressed }) => [
              styles.cancelButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={() => onSave(title.trim(), maintenanceTask.trim())}
            disabled={!canSave}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSave }}
            hitSlop={8}
            style={({ pressed }) => [
              styles.saveButton,
              !canSave && styles.saveButtonDisabled,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.saveText}>Save</Text>
          </Pressable>
        </View>
      </View>
    </>
  );
}

type EquipmentCardProps = {
  item: Equipment;
  index: number;
  reorder: ReorderState;
  onSetDone: (id: string, done: boolean) => void;
  onDragStart: (id: string) => void;
  onDragEnd: (id: string, toIndex: number) => void;
  onMove: (id: string, direction: -1 | 1) => void;
  onEdit: (id: string, title: string, maintenanceTask: string) => void;
  onDelete: (id: string) => void;
};

// One equipment card.
// - Swipe right past SWIPE_THRESHOLD to mark it done, left to undo.
// - Hold for LONG_PRESS_MS, then drag up or down to reorder. While
//   dragging, this card stays put (invisible) and DragOverlay draws a
//   floating copy that follows the finger.
// - Edit turns the card into a small form; gestures pause until it closes.
export default function EquipmentCard({
  item,
  index,
  reorder,
  onSetDone,
  onDragStart,
  onDragEnd,
  onMove,
  onEdit,
  onDelete,
}: EquipmentCardProps) {
  // True while the card shows its edit form.
  const [editing, setEditing] = useState(false);

  // How far the card is swiped sideways.
  const translateX = useSharedValue(0);
  // True once this touch has become a swipe or drag (not a tap).
  const panned = useSharedValue(false);

  const swipe = usePanGesture({
    // No swiping while typing in the edit form.
    enabled: !editing,
    // Only start after 10px of sideways movement (either way), and give up
    // if the finger moves 10px up or down first, so the list can scroll.
    activeOffsetX: [-10, 10],
    failOffsetY: [-10, 10],
    // Finger down: a new touch starts out as a possible tap.
    onBegin: () => {
      "worklet";
      panned.set(false);
    },
    onActivate: () => {
      "worklet";
      panned.set(true);
    },
    onUpdate: (event) => {
      "worklet";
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

  const drag = usePanGesture({
    enabled: !editing,
    // Only activates after the finger has been held still this long.
    activateAfterLongPress: LONG_PRESS_MS,
    onActivate: () => {
      "worklet";
      panned.set(true);
      const from = reorder.order.get().indexOf(item.id);
      reorder.fromIndex.set(from);
      reorder.toIndex.set(from);
      reorder.dragY.set(0);
      reorder.activeId.set(item.id);
      scheduleOnRN(onDragStart, item.id);
    },
    onUpdate: (event) => {
      "worklet";
      reorder.dragY.set(event.translationY);
      reorder.toIndex.set(
        targetIndex(
          reorder.order.get(),
          reorder.heights.get(),
          item.id,
          event.translationY,
        ),
      );
    },
    onDeactivate: (event) => {
      "worklet";
      const from = reorder.fromIndex.get();
      // If the system cancelled the drag, go back to where it started.
      const to = event.canceled ? from : reorder.toIndex.get();
      reorder.toIndex.set(to);
      const offset = slotOffset(
        reorder.order.get(),
        reorder.heights.get(),
        from,
        to,
      );
      // Glide into the gap, then tell React to save the new order.
      reorder.dragY.set(
        withTiming(offset, { duration: 150 }, () => {
          scheduleOnRN(onDragEnd, item.id, to);
        }),
      );
    },
  });

  // Whichever starts first wins: a quick sideways move is a swipe, a
  // still hold is a reorder drag.
  const gesture = useCompetingGestures(swipe, drag);

  const animatedStyle = useAnimatedStyle(() => {
    const activeId = reorder.activeId.get();

    // The card being dragged stays in place, hidden; the overlay copy is
    // what moves. (Moving or re-layering the view under the finger would
    // make iOS/Android cancel the touch.)
    if (activeId === item.id) {
      return {
        opacity: 0,
        transform: [{ translateX: 0 }, { translateY: 0 }],
      };
    }

    let translateY = 0;
    if (activeId !== null) {
      // Slide out of the way if the dragged card is passing over this one.
      const myIndex = reorder.order.get().indexOf(item.id);
      const from = reorder.fromIndex.get();
      const to = reorder.toIndex.get();
      const space = (reorder.heights.get()[activeId] ?? 0) + CARD_GAP;
      const shift =
        from < myIndex && myIndex <= to
          ? -space
          : to <= myIndex && myIndex < from
            ? space
            : 0;
      translateY = withTiming(shift, { duration: 150 });
    }

    return {
      opacity: 1,
      transform: [{ translateX: translateX.get() }, { translateY }],
    };
  });

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[styles.card, animatedStyle]}
        onLayout={(event) => {
          const height = event.nativeEvent.layout.height;
          reorder.heights.modify((heights) => {
            "worklet";
            heights[item.id] = height;
            return heights;
          }, true);
        }}
      >
        {editing ? (
          <EditForm
            item={item}
            index={index}
            onSave={(title, maintenanceTask) => {
              onEdit(item.id, title, maintenanceTask);
              setEditing(false);
            }}
            onCancel={() => setEditing(false)}
            onDelete={() => onDelete(item.id)}
          />
        ) : (
          <CardContent
            item={item}
            index={index}
            onSetDone={onSetDone}
            onMove={onMove}
            onStartEdit={() => setEditing(true)}
            linked
            panned={panned}
          />
        )}
      </Animated.View>
    </GestureDetector>
  );
}

type DragOverlayProps = {
  item: Equipment;
  index: number;
  reorder: ReorderState;
};

// The floating, lifted copy of the card being dragged. It sits in a layer
// above the list and follows the finger; touches pass straight through.
export function DragOverlay({ item, index, reorder }: DragOverlayProps) {
  const overlayStyle = useAnimatedStyle(() => {
    const top = topOf(
      reorder.order.get(),
      reorder.heights.get(),
      reorder.fromIndex.get(),
    );
    return {
      transform: [
        { translateY: top - reorder.scrollY.get() + reorder.dragY.get() },
        { scale: 1.03 },
      ],
    };
  });

  return (
    <Animated.View
      style={[styles.card, styles.cardLifted, styles.overlay, overlayStyle]}
      // It's only a picture of the real card, so hide it from screen readers.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <CardContent item={item} index={index} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: CARD_BG,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: CARD_BORDER,
  },
  // The floating copy: amber edge, lighter background and a shadow.
  cardLifted: {
    borderColor: AMBER,
    backgroundColor: CARD_BG_LIFTED,
    boxShadow: "0 8px 20px rgba(0, 0, 0, 0.5)",
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    pointerEvents: "none",
  },
  badge: {
    minWidth: 32,
    marginRight: 12,
    paddingVertical: 4,
    paddingHorizontal: 6,
    alignItems: "center",
    borderRadius: 8,
    backgroundColor: "#2A2A2A",
  },
  badgeText: {
    fontSize: 13,
    fontWeight: "700",
    color: AMBER,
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
  // Edit: quiet grey outline, so Done stays the main action.
  editButton: {
    marginRight: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: "#525252",
  },
  editText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#D4D4D4",
  },
  editForm: {
    flex: 1,
    gap: 8,
  },
  editInput: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    fontSize: 15,
    color: "#F5F5F5",
    backgroundColor: "#121212",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#3A3A3A",
  },
  editActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    marginTop: 2,
  },
  cancelButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: "#525252",
  },
  cancelText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#D4D4D4",
  },
  spacer: {
    flex: 1,
  },
  // Delete: red text, no fill, so it doesn't compete with Save.
  deleteButton: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  deleteTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#F5F5F5",
  },
  deleteMessage: {
    marginTop: 2,
    fontSize: 14,
    lineHeight: 20,
    color: "#D4D4D4",
  },
  deleteText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    color: RED,
  },
  deleteConfirmButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: RED,
  },
  deleteConfirmText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#121212",
  },
  saveButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: AMBER,
    backgroundColor: AMBER,
  },
  saveButtonDisabled: {
    opacity: 0.4,
  },
  saveText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#121212",
  },
  // Default (not done) look: green outline. Done: filled amber.
  doneButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: GREEN,
  },
  doneButtonActive: {
    borderColor: AMBER,
    backgroundColor: AMBER,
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
