// The timeline's "today" marker, as a fractional year. Static export: this is the build date,
// so the site is rebuilt on a schedule to keep the marker current.
export function builtToday(now: Date = new Date()): number {
  const start = Date.UTC(now.getUTCFullYear(), 0, 1);
  const end = Date.UTC(now.getUTCFullYear() + 1, 0, 1);
  return now.getUTCFullYear() + (now.getTime() - start) / (end - start);
}
