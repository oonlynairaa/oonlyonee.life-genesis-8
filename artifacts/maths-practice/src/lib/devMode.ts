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
