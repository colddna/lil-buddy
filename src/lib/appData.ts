import AsyncStorage from "@react-native-async-storage/async-storage";

import { clearHistory } from "@/lib/history";

// AsyncStorage key the equipment list is saved under.
export const EQUIPMENT_STORAGE_KEY = "equipment";

type Listener = () => void;

// Screens that need to know when all data has been reset. The Equipment
// tab stays alive in the background, so clearing storage alone wouldn't
// change what it shows; it subscribes here and empties its list.
const resetListeners = new Set<Listener>();

// Returns an unsubscribe function, so it can be returned from useEffect.
export function onAppDataReset(listener: Listener) {
  resetListeners.add(listener);
  return () => {
    resetListeners.delete(listener);
  };
}

// Wipes every equipment card, the starter ones included, and the
// maintenance history, then tells
// subscribed screens to reset. It saves an empty list rather than removing
// the key: a missing key means "first launch", which would bring the
// starter equipment back.
export async function resetAppData() {
  await AsyncStorage.setItem(EQUIPMENT_STORAGE_KEY, "[]");
  await clearHistory();
  resetListeners.forEach((listener) => listener());
}
