// ═══════════════════════════════════════════════════════════════════════════
// CenterScroll
// Wraps module content so it is always vertically centred (centre takes
// priority — content radiates from the middle, never top-anchored). When the
// content overflows it scrolls, but the scrollbar is never shown; instead a
// minimal Codex-style tick indicator communicates how much there is and where
// you are. The indicator is a smooth ENVELOPE (gaussian taper) — it peaks at
// the current scroll position and tapers gradually outward, and is never a
// flat row of equal ticks. Works on both the vertical and horizontal axes.
// ═══════════════════════════════════════════════════════════════════════════

import { useRef, useState, useCallback, useEffect, type ReactNode } from "react";

const TICKS = 18;
const MIN_LEN = 4;   // px — smallest tick (the envelope never goes flat to 0)
const MAX_LEN = 16;  // px — tallest/widest tick at the focus point
const THICK = 2;     // px — tick thickness

interface AxisMetrics {
  overflow: boolean;
  ratio: number;   // 0..1 scroll position
  visible: number; // 0..1 fraction currently visible
}

function ScrollTicks({
  orientation, ratio, visible,
}: AxisMetrics & { orientation: "vertical" | "horizontal" }) {
  const vertical = orientation === "vertical";
  // Focus index = where we currently are; sigma (spread) grows with how much
  // is visible, so a large viewport gives a broad, gentle envelope.
  const center = ratio * (TICKS - 1);
  const sigma = Math.min(TICKS, Math.max(1.6, visible * TICKS * 0.6));

  const wrap = vertical
    ? "absolute right-2.5 top-1/2 -translate-y-1/2 flex flex-col items-center gap-[5px]"
    : "absolute bottom-2.5 left-1/2 -translate-x-1/2 flex flex-row items-center gap-[5px]";

  return (
    <div className={`pointer-events-none z-30 ${wrap}`} aria-hidden="true">
      {Array.from({ length: TICKS }).map((_, i) => {
        const g = Math.exp(-((i - center) ** 2) / (2 * sigma * sigma)); // 0..1 bell
        const len = MIN_LEN + (MAX_LEN - MIN_LEN) * g;
        const opacity = 0.16 + 0.64 * g;
        const style: React.CSSProperties = vertical
          ? { width: len, height: THICK, opacity }
          : { height: len, width: THICK, opacity };
        return (
          <span
            key={i}
            style={style}
            className="rounded-full bg-foreground transition-[width,height,opacity] duration-200 ease-out"
          />
        );
      })}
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
      <div ref={ref} onScroll={measure} className="h-full w-full overflow-auto">
        {/* min-h-full + justify-center → centred when short, scrolls when tall */}
        <div className="min-h-full w-full flex flex-col justify-center">
          {children}
        </div>
      </div>
      {m.v.overflow && <ScrollTicks orientation="vertical" {...m.v} />}
      {m.h.overflow && <ScrollTicks orientation="horizontal" {...m.h} />}
    </div>
  );
}
