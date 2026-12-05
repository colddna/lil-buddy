import type { DatePickerProps } from "./DatePicker";

// The community DateTimePicker has no web version, so the web preview
// uses the browser's own date input. Phones use DatePicker.tsx.

// Date <-> "2026-12-03", using the local calendar day.
function toInputValue(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function fromInputValue(text: string) {
  const [year, month, day] = text.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

// A plain HTML element, so StyleSheet.create() doesn't apply to it; this
// is the one place a style object is written out for the DOM.
const INPUT_STYLE = {
  width: "100%",
  boxSizing: "border-box",
  padding: "12px 14px",
  fontSize: 16,
  color: "#F5F5F5",
  backgroundColor: "#121212",
  border: "1px solid #3A3A3A",
  borderRadius: 10,
  colorScheme: "dark",
} as const;

export default function DatePicker({
  value,
  onChange,
  maximumDate,
}: DatePickerProps) {
  return (
    <input
      type="date"
      aria-label="Completion date"
      value={toInputValue(value)}
      max={toInputValue(maximumDate)}
      onChange={(event) => {
        const date = fromInputValue(event.target.value);
        if (date && date <= maximumDate) onChange(date);
      }}
      style={INPUT_STYLE}
    />
  );
}
