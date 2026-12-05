import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ConfirmDialog from "@/components/ConfirmDialog";
import HistoryRow from "@/components/HistoryRow";
import {
  clearHistory,
  loadHistory,
  removeHistoryEntry,
  type HistoryEntry,
} from "@/lib/history";

const RED = "#F87171";

export default function MaintenanceHistoryScreen() {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  // Whether the "Are you sure?" pop-up is open.
  const [confirming, setConfirming] = useState(false);
  // The single entry a swipe asked to delete (null when none).
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const entryToDelete = entries.find((entry) => entry.id === deleteId);

  // Reload every time this tab comes into view, so Done marks made on the
  // Equipment tab show up straight away.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      loadHistory().then((list) => {
        // Newest completion first, so back-dated entries land in order.
        const sorted = [...list].sort((a, b) =>
          b.completedAt.localeCompare(a.completedAt),
        );
        if (!cancelled) setEntries(sorted);
      });
      return () => {
        cancelled = true;
      };
    }, []),
  );

  async function confirmClear() {
    await clearHistory();
    setEntries([]);
    setConfirming(false);
  }

  async function confirmDeleteOne(entryId: string) {
    await removeHistoryEntry(entryId);
    setEntries((current) => current.filter((entry) => entry.id !== entryId));
    setDeleteId(null);
  }

  const isEmpty = entries.length === 0;

  return (
    // No header above, so pad the top; the tab bar handles the bottom.
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <Text style={styles.title}>Maintenance History</Text>
      <Text style={styles.subtitle}>
        What&rsquo;s been cleaned, lubed and checked.
      </Text>

      {/* Clear all sits on the right, just above the list. */}
      <View style={styles.toolbar}>
        <Pressable
          onPress={() => setConfirming(true)}
          disabled={isEmpty}
          accessibilityRole="button"
          accessibilityLabel="Clear all maintenance history"
          accessibilityState={{ disabled: isEmpty }}
          hitSlop={8}
          style={({ pressed }) => [
            styles.clearButton,
            isEmpty && styles.clearButtonDisabled,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.clearText}>Clear all</Text>
        </Pressable>
      </View>

      <FlatList
        data={entries}
        keyExtractor={(entry) => entry.id}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.empty}>
            No maintenance logged yet. Mark equipment Done to see it here.
          </Text>
        }
        renderItem={({ item }) => (
          <HistoryRow entry={item} onRequestDelete={setDeleteId} />
        )}
      />

      {/* Swiping a row left or right asks before deleting just that one. */}
      {entryToDelete && (
        <ConfirmDialog
          title="Delete this entry?"
          message={`${entryToDelete.title}: ${entryToDelete.maintenanceTask} will be removed from your maintenance history. This can't be undone.`}
          confirmLabel="Delete"
          cancelLabel="Keep"
          onConfirm={() => confirmDeleteOne(entryToDelete.id)}
          onCancel={() => setDeleteId(null)}
        />
      )}

      {/* "Are you sure?" pop-up. No (or the Android back button) closes it
          and nothing changes; Yes clears the history. */}
      <Modal
        visible={confirming}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirming(false)}
      >
        <View style={styles.backdrop}>
          <View
            style={styles.dialog}
            accessibilityViewIsModal
            accessibilityLiveRegion="polite"
          >
            <Text style={styles.dialogTitle}>Are you sure?</Text>
            <Text style={styles.dialogText}>
              This clears all maintenance history. Your equipment cards stay as
              they are. This can&rsquo;t be undone.
            </Text>
            <View style={styles.dialogButtons}>
              <Pressable
                onPress={() => setConfirming(false)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.noButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.noText}>No</Text>
              </Pressable>
              <Pressable
                onPress={confirmClear}
                accessibilityRole="button"
                accessibilityLabel="Yes, clear all history"
                style={({ pressed }) => [
                  styles.yesButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.yesText}>Yes</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  toolbar: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 20,
  },
  clearButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: RED,
  },
  clearButtonDisabled: {
    opacity: 0.4,
  },
  clearText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#121212",
  },
  list: {
    flex: 1,
    marginTop: 12,
  },
  listContent: {
    gap: 12,
    paddingBottom: 24,
  },
  empty: {
    marginTop: 24,
    fontSize: 15,
    color: "#8A8A8A",
    textAlign: "center",
  },
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  dialog: {
    width: "100%",
    maxWidth: 360,
    padding: 20,
    backgroundColor: "#1E1E1E",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  dialogTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#F5F5F5",
  },
  dialogText: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 21,
    color: "#D4D4D4",
  },
  dialogButtons: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 20,
  },
  noButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: "#525252",
  },
  noText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#D4D4D4",
  },
  yesButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 999,
    backgroundColor: RED,
  },
  yesText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#121212",
  },
  pressed: {
    opacity: 0.6,
  },
});
