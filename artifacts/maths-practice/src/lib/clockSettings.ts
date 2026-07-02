// ─── Clock settings ───────────────────────────────────────────────────────────
// The time capsule (top-left) — user-configurable from Settings. Backed by
// localStorage + a window event so the capsule reacts live, same pattern as
// devMode.

export interface ClockSettings {
  show: boolean;
  mode: "digital" | "bars";        // digital clock, or the h/m/s bar timers
  progress: "fill" | "rim";        // day progress: faint fill, or the EXPERIMENTAL growing rim
  h: boolean; m: boolean; s: boolean;   // which units are displayed
  pinned: boolean;                 // bars mode: keep the calendar + midnight hint out permanently
}

const KEY = "petra-clock-settings";
const EVENT = "petra-clock-settings-change";

export const DEFAULT_CLOCK: ClockSettings = { show: true, mode: "digital", progress: "fill", h: true, m: true, s: true, pinned: false };

export function getClockSettings(): ClockSettings {
  try { return { ...DEFAULT_CLOCK, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<ClockSettings>) }; }
  catch { return DEFAULT_CLOCK; }
}

export function setClockSettings(patch: Partial<ClockSettings>): ClockSettings {
  const next = { ...getClockSettings(), ...patch };
  // never let every unit be switched off — time must stay visible
  if (!next.h && !next.m && !next.s) next.m = true;
  // never allow a non-contiguous unit set — h+s without m reads like hh:mm
  if (next.h && next.s && !next.m) next.m = true;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: next }));
  return next;
}

export function onClockSettingsChange(handler: (s: ClockSettings) => void): () => void {
  const fn = (e: Event) => handler((e as CustomEvent<ClockSettings>).detail);
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
}
