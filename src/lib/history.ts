import AsyncStorage from "@react-native-async-storage/async-storage";

// One line in Maintenance History: a piece of equipment marked done.
export type HistoryEntry = {
  id: string;
  equipmentId: string;
  title: string;
  maintenanceTask: string;
  completedAt: string; // ISO date-time
};

const HISTORY_STORAGE_KEY = "maintenanceHistory";

function isHistoryList(value: unknown): value is HistoryEntry[] {
  return (
    Array.isArray(value) &&
    value.every(
      (entry) =>
        typeof entry === "object" &&
        entry !== null &&
        typeof entry.id === "string" &&
        typeof entry.equipmentId === "string" &&
        typeof entry.title === "string" &&
        typeof entry.maintenanceTask === "string" &&
        typeof entry.completedAt === "string",
    )
  );
}

// Newest first. Missing or unreadable data counts as no history.
export async function loadHistory(): Promise<HistoryEntry[]> {
  try {
    const saved = await AsyncStorage.getItem(HISTORY_STORAGE_KEY);
    if (saved === null) return [];
    const parsed: unknown = JSON.parse(saved);
    return isHistoryList(parsed) ? parsed : [];
  } catch (error) {
    console.warn("Couldn't load maintenance history", error);
    return [];
  }
}

// Changes run one at a time, so two quick taps can't overwrite each other.
let queue: Promise<void> = Promise.resolve();
function updateHistory(change: (list: HistoryEntry[]) => HistoryEntry[]) {
  queue = queue
    .then(async () => {
      const next = change(await loadHistory());
      await AsyncStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    })
    .catch((error) => {
      console.warn("Couldn't save maintenance history", error);
    });
  return queue;
}

export function addHistoryEntry(entry: Omit<HistoryEntry, "id">) {
  return updateHistory((list) => [
    // Unique even if the same day is logged twice.
    {
      ...entry,
      id: `${entry.equipmentId}-${entry.completedAt}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    },
    ...list,
  ]);
}

// Removes a single entry (swiped away on the history tab).
export function removeHistoryEntry(entryId: string) {
  return updateHistory((list) => list.filter((entry) => entry.id !== entryId));
}

export function clearHistory() {
  return updateHistory(() => []);
}
