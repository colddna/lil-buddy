// "Dec 5, 2026, 3:42 PM", in the phone's own language and time zone.
// Returns null for a value that isn't a real date.
export function formatStamp(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
