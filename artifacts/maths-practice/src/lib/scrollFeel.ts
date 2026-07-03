// Navigation → Scrolling → Feel.
// The scroll "feel" is a NAMED, VERSIONED momentum profile so a tuned behaviour can be
// preserved and returned to rather than lost to the next change.
//
//   Version One ("coin flick") — a flick across a smooth table. Scrolling more than one
//   module engages momentum that carries the target further the faster you scroll, then the
//   glide decelerates gently and deterministically (speed ∝ √distance = constant friction)
//   to rest exactly on a module. It only ever slows down, and begins settling the instant
//   scrolling stops. Implemented in App.tsx (the nav wheel controller).
//
// Add future feels here (Version Two, …) and branch the controller on the active value.

export type ScrollFeel = "v1";

export const SCROLL_FEELS: { value: ScrollFeel; label: string; hint: string }[] = [
  { value: "v1", label: "Version One", hint: "Coin flick — glides further the faster you scroll, then decelerates gently to rest on a module" },
];

export const SCROLL_FEEL_DEFAULT: ScrollFeel = "v1";
const KEY = "petra-scroll-feel";

export function getScrollFeel(): ScrollFeel {
  try {
    const v = localStorage.getItem(KEY);
    return SCROLL_FEELS.some(f => f.value === v) ? (v as ScrollFeel) : SCROLL_FEEL_DEFAULT;
  } catch { return SCROLL_FEEL_DEFAULT; }
}

export function setScrollFeel(v: ScrollFeel): void {
  try { localStorage.setItem(KEY, v); } catch { /* ignore */ }
}
