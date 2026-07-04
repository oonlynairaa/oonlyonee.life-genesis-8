// Navigation → Scrolling → Feel.
// The scroll "feel" is a NAMED, VERSIONED momentum profile so a tuned behaviour can be
// preserved and returned to rather than lost to the next change.
//
//   Version One ("coin flick") — a flick across a smooth table. Scrolling more than one
//   module engages momentum that carries the target further the faster you scroll, then the
//   glide decelerates gently and deterministically (speed ∝ √distance = constant friction)
//   to rest exactly on a module. Target-based: each burst commits an integer target.
//
//   Version Two ("continuous momentum interruption") — one continuous physical system with
//   live position/velocity, not a sequence of animations. A single OPPOSITE-direction notch
//   instantly freezes the selector at its exact sub-module position (cancelling all momentum)
//   and it settles onto the nearest module; a further opposite notch resumes motion from that
//   exact point in the new direction. No target index, no restart — the physics is continuous.
//   Full spec: docs/SPEC-Navigation-Scroll.md.
//
// Both are implemented in App.tsx (the nav wheel controller branches on the active value).

export type ScrollFeel = "v1" | "v2";

export const SCROLL_FEELS: { value: ScrollFeel; label: string; hint: string }[] = [
  { value: "v1", label: "Version One", hint: "Coin flick — glides further the faster you scroll, then decelerates gently to rest on a module" },
  { value: "v2", label: "Version Two", hint: "Continuous physics — a single opposite notch instantly freezes & settles; a further reverse drives on from that exact point" },
];

export const SCROLL_FEEL_DEFAULT: ScrollFeel = "v2";
const KEY = "petra-scroll-feel";
const EVENT = "petra-scroll-feel-change";

export function getScrollFeel(): ScrollFeel {
  try {
    const v = localStorage.getItem(KEY);
    return SCROLL_FEELS.some(f => f.value === v) ? (v as ScrollFeel) : SCROLL_FEEL_DEFAULT;
  } catch { return SCROLL_FEEL_DEFAULT; }
}

export function setScrollFeel(v: ScrollFeel): void {
  try { localStorage.setItem(KEY, v); } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: v }));
}

export function onScrollFeelChange(handler: (v: ScrollFeel) => void): () => void {
  const fn = (e: Event) => handler((e as CustomEvent<ScrollFeel>).detail);
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
}
