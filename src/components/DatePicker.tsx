import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { useEffect } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

const AMBER = "#FCBA28";

export type DatePickerProps = {
  value: Date;
  onChange: (date: Date) => void;
  // Latest day that can be picked (no completing jobs in the future).
  maximumDate: Date;
};

// "Thu, Dec 3, 2026"
function formatDay(date: Date) {
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Phone date picker. iOS shows a calendar right here; Android uses its
// own pop-up dialog, which opens straight away and again from the button.
// (The web uses DatePicker.web.tsx instead.)
export default function DatePicker({
  value,
  onChange,
  maximumDate,
}: DatePickerProps) {
  function openAndroidDialog() {
    DateTimePickerAndroid.open({
      value,
      mode: "date",
      maximumDate,
      onChange: (event, date) => {
        if (event.type === "set" && date) onChange(date);
      },
    });
  }

  useEffect(() => {
    if (Platform.OS === "android") openAndroidDialog();
    // Open once, when this step appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (Platform.OS === "android") {
    return (
      <Pressable
        onPress={openAndroidDialog}
        accessibilityRole="button"
        accessibilityLabel={`Completion date ${formatDay(value)}. Change date`}
        style={({ pressed }) => [
          styles.androidField,
          pressed && styles.pressed,
        ]}
      >
        <Text style={styles.androidDate}>{formatDay(value)}</Text>
        <Text style={styles.androidChange}>Change</Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.iosWrap}>
      <DateTimePicker
        value={value}
        mode="date"
        display="inline"
        maximumDate={maximumDate}
        themeVariant="dark"
        accentColor={AMBER}
        onChange={(_event, date) => {
          if (date) onChange(date);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  iosWrap: {
    alignItems: "center",
  },
  androidField: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: "#121212",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#3A3A3A",
  },
  androidDate: {
    fontSize: 16,
    fontWeight: "600",
    color: "#F5F5F5",
  },
  androidChange: {
    fontSize: 15,
    fontWeight: "600",
    color: AMBER,
  },
  pressed: {
    opacity: 0.6,
  },
});
