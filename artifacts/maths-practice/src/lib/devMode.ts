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

// ── Capsule auto-collapse (multi-option settings capsules) ─────────────────────
// A multi-option capsule, once expanded, resets to its compact form after a short
// timer — visualised as a rim fill creeping around the capsule. Applies to EVERY
// multi-option capsule by default; the developer "capsule collapse selection" mode
// lets you deselect specific capsules so it no longer applies to them. Membership
// is stored as an EXCLUSION set, so the default (nothing excluded) = every capsule
// auto-collapses, and a capsule added later collapses without any migration.
export const CAPSULE_COLLAPSE_MS = 4200;   // time a multi-option capsule stays open before it resets

// SELECTION MODE — while ON, clicking a multi-option capsule toggles whether the
// auto-collapse applies to it (shown in a distinct selection colour) instead of
// expanding it. A dev-only affordance; turned off with developer mode.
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

// EXCLUSIONS — capsule ids that DO NOT auto-collapse (default: empty → all collapse).
const CCX_KEY = "petra-capsule-collapse-excl";
const CCX_EVENT = "petra-capsule-collapse-excl-change";

function readExclusions(): Set<string> {
  try {
    const raw = localStorage.getItem(CCX_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr as string[]) : new Set();
  } catch { return new Set(); }
}

export function isCapsuleCollapseEnabled(id: string): boolean {
  return !readExclusions().has(id);
}

export function toggleCapsuleCollapse(id: string): void {
  const s = readExclusions();
  if (s.has(id)) s.delete(id); else s.add(id);
  try { localStorage.setItem(CCX_KEY, JSON.stringify([...s])); } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent(CCX_EVENT, { detail: [...s] }));
}

export function onCapsuleCollapseChange(handler: () => void): () => void {
  const fn = () => handler();
  window.addEventListener(CCX_EVENT, fn);
  return () => window.removeEventListener(CCX_EVENT, fn);
}
