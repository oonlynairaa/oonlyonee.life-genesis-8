// ─── Cursor Dot ───────────────────────────────────────────────────────────────
// The site's pointer is a purple DOT, not a cursor. The dot itself is the
// anchor point for expansion: it grows from its own centre over anything
// interactive and tightens on press. Native cursors are hidden globally (see
// index.css .dot-cursor). Only active for fine pointers (mouse / trackpad) —
// touch devices never see it.

import { useEffect, useRef, useState } from "react";

const HOT = 'button, a, [role="button"], [role="switch"], [role="scrollbar"], [role="checkbox"], input, select, textarea, [data-cursor="hot"]';

export function CursorDot() {
  const wrapRef = useRef<HTMLDivElement>(null);   // position (never transitioned — zero lag)
  const dotRef  = useRef<HTMLDivElement>(null);   // scale (eased — the expansion)
  const [fine, setFine] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches);
  // hybrid/convertible devices can change pointer capability live
  useEffect(() => {
    const mq = window.matchMedia("(pointer: fine)");
    const onChange = (e: MediaQueryListEvent) => setFine(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!fine) return;
    document.documentElement.classList.add("dot-cursor");
    const wrap = wrapRef.current, dot = dotRef.current;
    if (!wrap || !dot) return;
    let raf = 0, x = -100, y = -100, hot = false, down = false, shown = false;
    const apply = () => {
      raf = 0;
      wrap.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      dot.style.transform = `translate(-50%, -50%) scale(${down ? 0.7 : hot ? 2 : 1})`;
      if (!shown) { wrap.style.opacity = "1"; shown = true; }
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(apply); };
    // exclude only TOUCH — pen users have no native cursor either (CSS hides
    // it globally), so the dot must serve them too
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      x = e.clientX; y = e.clientY;
      const t = e.target as Element | null;
      hot = !!(t && t.closest && t.closest(HOT));
      queue();
    };
    const pd = (e: PointerEvent) => { if (e.pointerType !== "touch") { down = true; queue(); } };
    const pu = (e: PointerEvent) => { if (e.pointerType !== "touch") { down = false; queue(); } };
    const leave = () => {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }   // a pending frame would re-show it
      wrap.style.opacity = "0"; shown = false;
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", pd, true);
    window.addEventListener("pointerup", pu, true);
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      document.documentElement.classList.remove("dot-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", pd, true);
      window.removeEventListener("pointerup", pu, true);
      document.documentElement.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
    };
  }, [fine]);

  if (!fine) return null;
  return (
    <div ref={wrapRef} className="fixed left-0 top-0 z-[10000] pointer-events-none opacity-0"
      style={{ transform: "translate3d(-100px, -100px, 0)" }} aria-hidden>
      <div ref={dotRef}
        className="w-2.5 h-2.5 rounded-full bg-primary shadow-[0_0_10px_rgba(146,97,229,0.85)] transition-transform duration-150 ease-out"
        style={{ transform: "translate(-50%, -50%) scale(1)" }} />
    </div>
  );
}
