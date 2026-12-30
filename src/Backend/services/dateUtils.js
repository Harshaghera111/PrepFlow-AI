// Local-timezone date helpers.
// Using UTC (`toISOString`) made the "day" roll over at 5:30 AM for IST users,
// causing streak / daily-question / heatmap mismatches. Everything now uses the
// user's local calendar date as "YYYY-MM-DD".

export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTodayKey() {
  return getLocalDateKey(new Date());
}

/** Parse a "YYYY-MM-DD" key as a local-midnight Date. */
export function parseDateKey(key) {
  const [y, m, d] = String(key).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(date, amount) {
  const d = new Date(date);
  d.setDate(d.getDate() + amount);
  return d;
}

/** Whole-day difference between two local date keys (b - a). */
export function daysBetweenKeys(aKey, bKey) {
  const a = parseDateKey(aKey);
  const b = parseDateKey(bKey);
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

export function isTodayOrYesterday(key) {
  if (!key) return false;
  const today = getTodayKey();
  const diff = daysBetweenKeys(key, today);
  return diff === 0 || diff === 1;
}
