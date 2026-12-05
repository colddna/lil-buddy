import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import DatePicker from "@/components/DatePicker";
import type { Equipment } from "@/components/EquipmentCard";

const AMBER = "#FCBA28";

type CompletionDialogProps = {
  item: Equipment;
  // The moment to record as the completion time.
  onConfirm: (completedAt: Date) => void;
  onCancel: () => void;
};

// A past day, stamped with the current time of day (the picker only
// chooses the day).
function onDayAtCurrentTime(day: Date) {
  const now = new Date();
  return new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    now.getHours(),
    now.getMinutes(),
  );
}

// Pop-up shown when equipment is marked done: "Completed today" uses the
// current date and time; "Another date" opens a date picker first.
export default function CompletionDialog({
  item,
  onConfirm,
  onCancel,
}: CompletionDialogProps) {
  const [step, setStep] = useState<"choose" | "pick">("choose");
  const [today] = useState(() => new Date());
  // Starts on yesterday, the most likely "other" day.
  const [pickedDay, setPickedDay] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1),
  );

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View
          style={styles.dialog}
          accessibilityViewIsModal
          accessibilityLiveRegion="polite"
        >
          {step === "choose" ? (
            <>
              <Text style={styles.title}>Mark {item.title} done</Text>
              <Text style={styles.text}>When was it completed?</Text>

              <View style={styles.choices}>
                <Pressable
                  onPress={() => onConfirm(new Date())}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.primaryButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.primaryText}>Completed today</Text>
                </Pressable>
                <Pressable
                  onPress={() => setStep("pick")}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.secondaryText}>Another date</Text>
                </Pressable>
                <Pressable
                  onPress={onCancel}
                  accessibilityRole="button"
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.textButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.textButtonText}>Cancel</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <Text style={styles.title}>Pick the date</Text>
              <Text style={styles.text}>When was {item.title} completed?</Text>

              <View style={styles.pickerArea}>
                <DatePicker
                  value={pickedDay}
                  onChange={setPickedDay}
                  maximumDate={today}
                />
              </View>

              <View style={styles.row}>
                <Pressable
                  onPress={() => setStep("choose")}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.backButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.secondaryText}>Back</Text>
                </Pressable>
                <Pressable
                  onPress={() => onConfirm(onDayAtCurrentTime(pickedDay))}
                  accessibilityRole="button"
                  accessibilityLabel={`Save completion date for ${item.title}`}
                  style={({ pressed }) => [
                    styles.saveButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.primaryText}>Save</Text>
                </Pressable>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  dialog: {
    width: "100%",
    maxWidth: 380,
    padding: 20,
    backgroundColor: "#1E1E1E",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#F5F5F5",
  },
  text: {
    marginTop: 6,
    fontSize: 15,
    lineHeight: 21,
    color: "#D4D4D4",
  },
  choices: {
    marginTop: 20,
    gap: 10,
  },
  primaryButton: {
    alignItems: "center",
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: AMBER,
  },
  primaryText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#121212",
  },
  secondaryButton: {
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: AMBER,
  },
  secondaryText: {
    fontSize: 16,
    fontWeight: "600",
    color: AMBER,
  },
  textButton: {
    alignItems: "center",
    paddingVertical: 8,
  },
  textButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#A3A3A3",
  },
  pickerArea: {
    marginTop: 16,
  },
  row: {
    flexDirection: "row",
    gap: 10,
    marginTop: 20,
  },
  backButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: AMBER,
  },
  saveButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: AMBER,
  },
  pressed: {
    opacity: 0.6,
  },
});
