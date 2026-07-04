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

// ── Navigation Response Steepness (dev) ───────────────────────────────────────
// Live-tunes the steepness of the nav momentum INPUT-response curve (not the
// visual easing): higher = more aggressive first response / less perceived delay,
// lower = smoother, gentler momentum. Backed by localStorage + a window event so
// the nav reacts live while you drag the slider.
const NS_KEY = "petra-nav-steep";
const NS_EVENT = "petra-nav-steep-change";
export const NAV_STEEP_MIN = 0.4;
export const NAV_STEEP_MAX = 2.0;
export const NAV_STEEP_DEFAULT = 1.0;

export function getNavSteep(): number {
  try { const v = parseFloat(localStorage.getItem(NS_KEY) ?? ""); return Number.isFinite(v) ? v : NAV_STEEP_DEFAULT; } catch { return NAV_STEEP_DEFAULT; }
}

export function setNavSteep(v: number): void {
  const c = Math.max(NAV_STEEP_MIN, Math.min(NAV_STEEP_MAX, v));
  try { localStorage.setItem(NS_KEY, String(c)); } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent(NS_EVENT, { detail: c }));
}

export function onNavSteepChange(handler: (v: number) => void): () => void {
  const fn = (e: Event) => handler((e as CustomEvent<number>).detail);
  window.addEventListener(NS_EVENT, fn);
  return () => window.removeEventListener(NS_EVENT, fn);
}

// ── Compact capsules (app-wide) ───────────────────────────────────────────────
// Any multi-option capsule (a settings capsule, the World sub-nav, the Maths
// operation/difficulty pills, the Body selectors, …) can render two ways:
//   OPEN    — its full option row/list, every choice visible (the default).
//   COMPACT — a single pill showing the SELECTED option + a subtle dot hinting more
//             are available; it expands on click to reveal all options and collapses
//             back after a selection or a short timer (a rim fill shows the countdown).
// DEFAULT is OPEN. The developer "capsule collapse selection" mode lets the owner tap
// any registered capsule to make it COMPACT (shown green). Membership is an INCLUSION
// set (default empty → everything open), stored in localStorage and applied app-wide.
export const CAPSULE_COLLAPSE_MS = 4200;   // a compact capsule, once expanded, resets after this

// SELECTION MODE — while ON, clicking a registered capsule toggles whether it is COMPACT
// (instead of its normal action). A dev-only affordance; turned off with developer mode.
const CCM_KEY = "petra-capsule-collapse-mode";
const CCM_EVENT = "petra-capsule-collapse-mode-change";

export function getCapsuleSelectMode(): boolean {
  try { return localStorage.getItem(CCM_KEY) === "true"; } catch { return false; }
}

export function setCapsuleSelectMode(v: boolean): void {
  try { localStorage.setItem(CCM_KEY, String(v)); } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent(CCM_EVENT, { detail: v }));
}

export function onCapsuleSelectModeChange(handler: (v: boolean) => void): () => void {
  const fn = (e: Event) => handler((e as CustomEvent<boolean>).detail);
  window.addEventListener(CCM_EVENT, fn);
  return () => window.removeEventListener(CCM_EVENT, fn);
}

// COMPACT SET — capsule ids that render COMPACT (default: empty → every capsule open).
const CC_KEY = "petra-capsule-compact";
const CC_EVENT = "petra-capsule-compact-change";

function readCompact(): Set<string> {
  try {
    const raw = localStorage.getItem(CC_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr as string[]) : new Set();
  } catch { return new Set(); }
}

export function isCapsuleCompact(id: string): boolean {
  return readCompact().has(id);
}

export function toggleCapsuleCompact(id: string): void {
  const s = readCompact();
  if (s.has(id)) s.delete(id); else s.add(id);
  try { localStorage.setItem(CC_KEY, JSON.stringify([...s])); } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent(CC_EVENT, { detail: [...s] }));
}

export function onCapsuleCompactChange(handler: () => void): () => void {
  const fn = () => handler();
  window.addEventListener(CC_EVENT, fn);
  return () => window.removeEventListener(CC_EVENT, fn);
}
