// ─── Activity Log ─────────────────────────────────────────────────────────────
// Shared utility for appending events to the persistent activity log.
// Consumers: App.tsx (module visits), ModuleFinance (receipts).

export type ActivityType = "visit" | "receipt" | "note";

export interface ActivityEntry {
  id:        string;
  type:      ActivityType;
  moduleId:  string;
  label:     string;
  timestamp: number;
}

const STORAGE_KEY = "petra-activity-log";
const MAX_ENTRIES = 500;

export function loadActivityLog(): ActivityEntry[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]"); }
  catch { return []; }
}

export function logActivity(entry: Omit<ActivityEntry, "id" | "timestamp">) {
  const log = loadActivityLog();
  log.unshift({ ...entry, id: crypto.randomUUID(), timestamp: Date.now() });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(log.slice(0, MAX_ENTRIES)));
}
