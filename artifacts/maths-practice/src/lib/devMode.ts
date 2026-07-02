// Developer mode — a user setting (Settings panel). When OFF (the default) dev-only affordances
// like the intro scrub bar are hidden. Backed by localStorage + a window event so any component
// can react live without a reload.
const KEY = "petra-developer-mode";
const EVENT = "petra-devmode-change";

export function getDevMode(): boolean {
  try { return localStorage.getItem(KEY) === "true"; } catch { return false; }
}

export function setDevMode(v: boolean): void {
  try { localStorage.setItem(KEY, String(v)); } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: v }));
}

export function onDevModeChange(handler: (v: boolean) => void): () => void {
  const fn = (e: Event) => handler((e as CustomEvent<boolean>).detail);
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
}

// ── Normal visuals (dev sub-setting) ──────────────────────────────────────────
// With developer mode ON, this runs the app's NORMAL-MODE presentation (the
// combined Z+Body card, normal nav) while the dev TOOLS (markup capsule,
// intro scrub bar) stay open — previewing the real thing without giving up
// the workbench.
const NV_KEY = "petra-dev-normal-visuals";
const NV_EVENT = "petra-normal-visuals-change";

export function getNormalVisuals(): boolean {
  try { return localStorage.getItem(NV_KEY) === "true"; } catch { return false; }
}

export function setNormalVisuals(v: boolean): void {
  try { localStorage.setItem(NV_KEY, String(v)); } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent(NV_EVENT, { detail: v }));
}

export function onNormalVisualsChange(handler: (v: boolean) => void): () => void {
  const fn = (e: Event) => handler((e as CustomEvent<boolean>).detail);
  window.addEventListener(NV_EVENT, fn);
  return () => window.removeEventListener(NV_EVENT, fn);
}
