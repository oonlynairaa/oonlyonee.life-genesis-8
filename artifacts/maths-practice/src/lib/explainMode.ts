// ─── Explain mode ─────────────────────────────────────────────────────────────
// How the expanding module title presents its explanation: RSVP reader or
// plain full text. A user setting (Settings panel), localStorage + event so
// the toolbar reacts live — same pattern as devMode / clockSettings.

export type ExplainMode = "rsvp" | "text";

const KEY = "petra-explain-mode";
const EVENT = "petra-explain-mode-change";

export function getExplainMode(): ExplainMode {
  try { return localStorage.getItem(KEY) === "text" ? "text" : "rsvp"; } catch { return "rsvp"; }
}

export function setExplainMode(v: ExplainMode): void {
  try { localStorage.setItem(KEY, v); } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: v }));
}

export function onExplainModeChange(handler: (v: ExplainMode) => void): () => void {
  const fn = (e: Event) => handler((e as CustomEvent<ExplainMode>).detail);
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
}
