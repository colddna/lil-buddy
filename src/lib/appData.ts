import AsyncStorage from "@react-native-async-storage/async-storage";

// AsyncStorage key the equipment list is saved under.
export const EQUIPMENT_STORAGE_KEY = "equipment";

type Listener = () => void;

// Screens that need to know when all data has been reset. The Equipment
// tab stays alive in the background, so clearing storage alone wouldn't
// change what it shows; it subscribes here and goes back to its defaults.
const resetListeners = new Set<Listener>();

// Returns an unsubscribe function, so it can be returned from useEffect.
export function onAppDataReset(listener: Listener) {
  resetListeners.add(listener);
  return () => {
    resetListeners.delete(listener);
  };
}

// Deletes the app's saved data, then tells subscribed screens to reset.
export async function resetAppData() {
  await AsyncStorage.removeItem(EQUIPMENT_STORAGE_KEY);
  resetListeners.forEach((listener) => listener());
}
