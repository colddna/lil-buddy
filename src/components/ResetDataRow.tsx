import { useEffect, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type AccessibilityActionEvent,
} from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { resetAppData } from "@/lib/appData";

const RED = "#F87171";
// How far (in pixels) the row must be swiped right to ask for confirmation.
const SWIPE_THRESHOLD = 120;

type Status = "idle" | "confirming" | "resetting" | "done" | "error";

// "Reset all data" row. Swiping it right reveals a confirm card directly
// underneath; only tapping that card's button actually clears the data.
export default function ResetDataRow() {
  const [status, setStatus] = useState<Status>("idle");
  const translateX = useSharedValue(0);

  function askToConfirm() {
    setStatus("confirming");
  }

  async function confirmReset() {
    setStatus("resetting");
    try {
      await resetAppData();
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  // Hide the "All data cleared" message after a few seconds.
  useEffect(() => {
    if (status !== "done") return;
    const timer = setTimeout(() => setStatus("idle"), 4000);
    return () => clearTimeout(timer);
  }, [status]);

  const swipe = usePanGesture({
    // Start after 10px to the right; give up if the finger moves up or
    // down first.
    activeOffsetX: 10,
    failOffsetY: [-10, 10],
    onUpdate: (event) => {
      "worklet";
      // Follow the finger, but only to the right.
      translateX.set(Math.max(0, event.translationX));
    },
    onDeactivate: (event) => {
      "worklet";
      if (!event.canceled && event.translationX > SWIPE_THRESHOLD) {
        scheduleOnRN(askToConfirm);
      }
      translateX.set(withSpring(0));
    },
  });

  const slideStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }],
  }));

  // Screen readers can't swipe, so double-tapping the row does the same.
  function handleAccessibilityAction(event: AccessibilityActionEvent) {
    if (event.nativeEvent.actionName === "activate") askToConfirm();
  }

  return (
    <View style={styles.section}>
      <GestureDetector gesture={swipe}>
        <Animated.View
          style={[styles.row, slideStyle]}
          accessible
          accessibilityRole="button"
          accessibilityLabel="Reset all data"
          accessibilityHint="Asks for confirmation before erasing your equipment"
          accessibilityActions={[{ name: "activate" }]}
          onAccessibilityAction={handleAccessibilityAction}
        >
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>Reset all data</Text>
            <Text style={styles.rowHint}>Swipe right to clear everything</Text>
          </View>
          <Text style={styles.arrow}>→</Text>
        </Animated.View>
      </GestureDetector>

      {(status === "confirming" || status === "resetting") && (
        <View style={styles.confirmCard} accessibilityLiveRegion="polite">
          <Text style={styles.confirmTitle}>Erase all equipment?</Text>
          <Text style={styles.confirmText}>
            Every equipment card will be deleted, including the starter
            equipment, along with all Done marks, times and maintenance history.
            This can&rsquo;t be undone.
          </Text>
          <View style={styles.confirmButtons}>
            <Pressable
              onPress={() => setStatus("idle")}
              disabled={status === "resetting"}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.cancelButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={confirmReset}
              disabled={status === "resetting"}
              accessibilityRole="button"
              accessibilityState={{ busy: status === "resetting" }}
              style={({ pressed }) => [
                styles.resetButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.resetText}>
                {status === "resetting" ? "Resetting…" : "Yes, reset"}
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {status === "done" && (
        <Text style={styles.doneMessage} accessibilityLiveRegion="polite">
          All data cleared. Your equipment list is empty.
        </Text>
      )}
      {status === "error" && (
        <Text style={styles.errorMessage} accessibilityLiveRegion="polite">
          Couldn&rsquo;t reset. Please try again.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#5B2424",
  },
  rowText: {
    flex: 1,
    marginRight: 12,
  },
  rowTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: RED,
  },
  rowHint: {
    marginTop: 2,
    fontSize: 14,
    color: "#A3A3A3",
  },
  arrow: {
    fontSize: 20,
    color: RED,
  },
  confirmCard: {
    padding: 16,
    backgroundColor: "#2A1414",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: RED,
  },
  confirmTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#F5F5F5",
  },
  confirmText: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
    color: "#D4D4D4",
  },
  confirmButtons: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 14,
  },
  cancelButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#525252",
  },
  cancelText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#D4D4D4",
  },
  resetButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: RED,
  },
  resetText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#121212",
  },
  doneMessage: {
    fontSize: 14,
    color: "#4ADE80",
    textAlign: "center",
  },
  errorMessage: {
    fontSize: 14,
    color: RED,
    textAlign: "center",
  },
  pressed: {
    opacity: 0.6,
  },
});
