// ═══════════════════════════════════════════════════════════════════════════
// CenterScroll
// Wraps module content so it is always vertically centred (centre takes
// priority — content radiates from the middle, never top-anchored). When the
// content overflows it scrolls, but the scrollbar is never shown; instead a
// minimal Codex-style dot indicator communicates how much there is and where
// you are. The indicator is a smooth ENVELOPE (gaussian taper) — a series of
// dots that ENLARGE toward the current scroll position and shrink gradually
// outward, and is never a flat row of equal dots. Works on both the vertical
// and horizontal axes.
// ═══════════════════════════════════════════════════════════════════════════

import { useRef, useState, useCallback, useEffect, type ReactNode } from "react";
import { useCardCentered, useCardEngaged } from "@/components/CardSlots";

const DOTS = 18;
const MIN_DOT = 2.5;  // px — capsule LENGTH at rest/off-focus AND the constant width
const MAX_DOT = 7.7;  // px — capsule length at the focused scroll position
const SHARP = 2.2;    // >1 sharpens the envelope: bigger = tighter, more precise peak
const GAP = 7;        // px — spacing between capsules (sparse, never congested)
const PAD_MAIN = 9;   // px — capsule padding along the dot axis (before first/after last dot)
const PAD_CROSS = 5;  // px — capsule padding across the dot axis

// floating-chrome capsule — same recipe as the module chrome (ModuleTasks etc.)
const CAPSULE = "bg-background/85 backdrop-blur-2xl border border-white/[0.07] shadow-[0_4px_24px_rgba(0,0,0,0.4)]";

interface AxisMetrics {
  overflow: boolean;
  ratio: number;   // 0..1 scroll position
  visible: number; // 0..1 fraction currently visible
}

function ScrollDots({
  orientation, ratio, visible, scrolling, onSeek,
}: AxisMetrics & { orientation: "vertical" | "horizontal"; scrolling: boolean; onSeek: (r: number) => void }) {
  const vertical = orientation === "vertical";
  const centered = useCardCentered();   // chrome hides on parked sliver cards
  const engaged  = useCardEngaged();    // …and stays inert until the card is clicked into
  const [hover, setHover] = useState(false);
  const pillRef  = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  // Focus index = where we currently are; sigma (spread) grows with how much
  // is visible, so a large viewport gives a broad, gentle envelope.
  const center = ratio * (DOTS - 1);
  const sigma = Math.min(DOTS, Math.max(0.85, visible * DOTS * 0.28));

  // The pill IS a scrollbar: its full length maps to the scroll range, so a
  // press or drag seeks the content to that position.
  const seekTo = (e: React.PointerEvent) => {
    const el = pillRef.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const t = vertical ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
    onSeek(Math.min(1, Math.max(0, t)));
  };

  // The bars FLOAT OUTSIDE the card: the vertical bar sits just past the right
  // edge, the horizontal bar just below the bottom edge.
  const wrap = vertical
    ? "absolute left-full top-1/2 -translate-y-1/2 ml-3"
    : "absolute top-full left-1/2 -translate-x-1/2 mt-3";
  // The dots live in their own floating capsule, centred on the cross axis. At
  // rest the pill hugs the dots' smallest size; as dots lengthen toward the
  // focus the pill follows its content — and because its card-facing edge is
  // the anchored one, it expands OUTWARD (away from the card) into the margin.
  const pill: React.CSSProperties = vertical
    ? { gap: GAP, padding: `${PAD_MAIN}px ${PAD_CROSS}px`, touchAction: "none" }
    : { gap: GAP, padding: `${PAD_CROSS}px ${PAD_MAIN}px`, touchAction: "none" };

  return (
    <div className={`pointer-events-none z-30 transition-opacity duration-500 ease-out ${centered ? "opacity-100" : "opacity-0"} ${wrap}`}>
      {/* items-center: dots and the pill grow symmetrically about the centre
          line, so both sides expand in unison — uniform, not lopsided */}
      <div ref={pillRef}
        role="scrollbar" aria-orientation={orientation} aria-valuenow={Math.round(ratio * 100)}
        inert={!(centered && engaged)}
        className={`${centered && engaged ? "pointer-events-auto" : ""} cursor-grab active:cursor-grabbing flex ${vertical ? "flex-col" : "flex-row"} items-center rounded-full ${CAPSULE}`}
        style={pill}
        onPointerEnter={() => setHover(true)}
        onPointerLeave={() => setHover(false)}
        onPointerDown={e => { if (e.button !== 0) return; dragging.current = true; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } seekTo(e); }}
        onPointerMove={e => { if (dragging.current && (e.buttons & 1)) seekTo(e); }}
        onPointerUp={() => { dragging.current = false; }}
        onPointerCancel={() => { dragging.current = false; }}
      >
      {Array.from({ length: DOTS }).map((_, i) => {
        const bell = Math.exp(-((i - center) ** 2) / (2 * sigma * sigma)); // 0..1 bell
        const g = Math.pow(bell, SHARP); // sharpen → steeper, more precise falloff
        // Length slope only appears WHILE scrolling; at rest every capsule is uniform.
        const len = scrolling ? MIN_DOT + (MAX_DOT - MIN_DOT) * g : MIN_DOT;
        // Fill always marks the scroll position — SOLID/opaque (no alpha layers):
        // a clean grey that brightens toward the focus. Stays whether moving or
        // not, and lifts VERY slightly while the pointer hovers the bar.
        const v = Math.round(((hover ? 0.37 : 0.30) + 0.65 * g) * 255);
        const fill = `rgb(${v}, ${v}, ${v})`;
        // Capsule: constant thin width (= smallest dot), extends along its length
        // toward the focus. Length is cross-axis, so positions never shift.
        const style: React.CSSProperties = vertical
          ? { width: len, height: MIN_DOT, backgroundColor: fill }
          : { height: len, width: MIN_DOT, backgroundColor: fill };
        return (
          <span
            key={i}
            style={style}
            className="rounded-full transition-[width,height,background-color] duration-200 ease-out"
          />
        );
      })}
      </div>
    </div>
  );
}

interface Metrics {
  v: AxisMetrics;
  h: AxisMetrics;
}
const EMPTY: AxisMetrics = { overflow: false, ratio: 0, visible: 1 };

export function CenterScroll({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [m, setM] = useState<Metrics>({ v: EMPTY, h: EMPTY });
  const [scrolling, setScrolling] = useState(false);
  const idleTimer = useRef<number | undefined>(undefined);

  // Mark active scrolling; flip back to idle a short beat after motion stops,
  // so the size slope eases back to uniform dots once the user lets go.
  const onScroll = useCallback(() => {
    measure();
    setScrolling(true);
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setScrolling(false), 220);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => { if (idleTimer.current) clearTimeout(idleTimer.current); }, []);

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight, scrollLeft, scrollWidth, clientWidth } = el;
    const vMax = scrollHeight - clientHeight;
    const hMax = scrollWidth - clientWidth;
    const clamp = (n: number) => Math.min(1, Math.max(0, n));
    setM({
      v: {
        overflow: vMax > 2,
        ratio: vMax > 2 ? clamp(scrollTop / vMax) : 0,
        visible: scrollHeight > 0 ? clamp(clientHeight / scrollHeight) : 1,
      },
      h: {
        overflow: hMax > 2,
        ratio: hMax > 2 ? clamp(scrollLeft / hMax) : 0,
        visible: scrollWidth > 0 ? clamp(clientWidth / scrollWidth) : 1,
      },
    });
  }, []);

  useEffect(() => {
    measure();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [measure, children]);

  return (
    <div className="relative h-full w-full">
      {/* rounded-3xl clips the scrolling content to the card's corners (the card
          itself no longer clips, so the indicator bars can float outside it). */}
      <div ref={ref} onScroll={onScroll} className="h-full w-full overflow-auto rounded-3xl">
        {/* min-h-full + justify-center → centred when short, scrolls when tall */}
        <div className="min-h-full w-full flex flex-col justify-center">
          {children}
        </div>
      </div>
      {m.v.overflow && <ScrollDots orientation="vertical" scrolling={scrolling} {...m.v}
        onSeek={r => { const el = ref.current; if (el) el.scrollTop = r * (el.scrollHeight - el.clientHeight); }} />}
      {m.h.overflow && <ScrollDots orientation="horizontal" scrolling={scrolling} {...m.h}
        onSeek={r => { const el = ref.current; if (el) el.scrollLeft = r * (el.scrollWidth - el.clientWidth); }} />}
    </div>
  );
}
