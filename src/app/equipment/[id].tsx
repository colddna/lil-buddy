import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import type { Equipment } from "@/components/EquipmentCard";
import { EQUIPMENT_STORAGE_KEY } from "@/lib/appData";

const AMBER = "#FCBA28";
const BACKGROUND = "#121212";
const TEXT = "#F5F5F5";

// "Dec 5, 2026, 3:42 PM", in the phone's own language and time zone.
function formatStamp(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

// What the "Last done" section says for this item.
function lastDoneText(item: Equipment) {
  const stamp = item.completedAt ? formatStamp(item.completedAt) : null;
  if (stamp) return stamp;
  // Marked done before timestamps were recorded.
  if (item.completedToday) return "Done (time not recorded)";
  return "Not marked done yet";
}

type LoadState =
  | { status: "loading" }
  | { status: "found"; item: Equipment }
  | { status: "missing" };

// Reads the saved equipment list and returns the entry with this id, if any.
async function findEquipment(id: string): Promise<Equipment | null> {
  const saved = await AsyncStorage.getItem(EQUIPMENT_STORAGE_KEY);
  if (saved === null) return null;
  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed)) return null;
  const match = parsed.find(
    (item) =>
      typeof item === "object" &&
      item !== null &&
      item.id === id &&
      typeof item.title === "string",
  );
  return match ?? null;
}

export default function EquipmentDetailScreen() {
  // The [id] in the file name becomes this route parameter.
  const params = useLocalSearchParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    findEquipment(id ?? "")
      .then((item) => {
        if (cancelled) return;
        setState(item ? { status: "found", item } : { status: "missing" });
      })
      .catch((error) => {
        console.warn("Couldn't load equipment", error);
        if (!cancelled) setState({ status: "missing" });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const headerTitle =
    state.status === "found"
      ? state.item.title
      : state.status === "missing"
        ? "Not found"
        : "Equipment";

  // Falls back when the task is missing or blank.
  const maintenanceTask =
    state.status === "found" && state.item.maintenanceTask?.trim()
      ? state.item.maintenanceTask
      : "No maintenance task assigned yet";

  return (
    <>
      {/* Sets this screen's header in the root stack. */}
      <Stack.Screen
        options={{
          title: headerTitle,
          headerStyle: { backgroundColor: BACKGROUND },
          headerTintColor: AMBER,
          headerTitleStyle: { color: TEXT },
          contentStyle: { backgroundColor: BACKGROUND },
        }}
      />

      {state.status === "loading" && (
        <View style={styles.centered}>
          <ActivityIndicator color={AMBER} />
        </View>
      )}

      {state.status === "missing" && (
        <View style={styles.centered}>
          <Text style={styles.title}>Equipment not found</Text>
          <Text style={styles.body}>
            It may have been removed, or the reset cleared it.
          </Text>
        </View>
      )}

      {state.status === "found" && (
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
        >
          <Text style={styles.title} accessibilityRole="header">
            {state.item.title}
          </Text>

          <Text style={styles.label}>Maintenance task</Text>
          <Text style={styles.body}>{maintenanceTask}</Text>

          <Text style={styles.label}>Last done</Text>
          <View style={styles.stampCard}>
            <Text
              style={[
                styles.stamp,
                !state.item.completedAt && styles.stampEmpty,
              ]}
            >
              {lastDoneText(state.item)}
            </Text>
          </View>
        </ScrollView>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    backgroundColor: BACKGROUND,
  },
  title: {
    fontSize: 30,
    fontWeight: "700",
    color: TEXT,
    textAlign: "center",
  },
  label: {
    marginTop: 28,
    marginBottom: 8,
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    color: AMBER,
  },
  body: {
    fontSize: 17,
    lineHeight: 24,
    color: "#D4D4D4",
  },
  stampCard: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2C2C2C",
  },
  stamp: {
    fontSize: 17,
    fontWeight: "600",
    color: TEXT,
  },
  stampEmpty: {
    fontWeight: "400",
    color: "#8A8A8A",
  },
});
