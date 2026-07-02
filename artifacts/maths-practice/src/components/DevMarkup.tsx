// ─── Dev Markup ───────────────────────────────────────────────────────────────
// Developer-mode annotation layer. A floating capsule next to the nav opens the
// markup tools: a PEN (freehand circling over the whole app on a fixed canvas)
// and a RUBBER (clears every markup). While the pen is active the canvas
// captures the pointer; toggled off, marks stay visible but the app is usable.

import { useEffect, useRef, useState } from "react";
import { Highlighter, PenLine, Eraser } from "lucide-react";

const CAPSULE = "bg-background/85 backdrop-blur-2xl border border-white/[0.07] shadow-[0_4px_24px_rgba(0,0,0,0.4)]";
const INK = "hsl(262 85% 66%)";

export function DevMarkup() {
  const [open, setOpen] = useState(false);
  const [pen, setPen]   = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokes  = useRef<{ x: number; y: number }[][]>([]);
  const drawingId = useRef<number | null>(null);   // one pointer owns a stroke at a time

  const ctx2d = () => {
    const c = canvasRef.current; if (!c) return null;
    const ctx = c.getContext("2d"); if (!ctx) return null;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.lineJoin = "round";
    return ctx;
  };
  const redraw = () => {
    const c = canvasRef.current, ctx = ctx2d(); if (!c || !ctx) return;
    // the dpr transform is active — clear in USER units (device-pixel bounds
    // would under-clear when devicePixelRatio < 1, e.g. browser zoom-out)
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const s of strokes.current) {
      ctx.beginPath();
      s.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
    }
  };
  // size to the window (and re-render surviving strokes on resize)
  useEffect(() => {
    const size = () => {
      const c = canvasRef.current; if (!c) return;
      const dpr = window.devicePixelRatio || 1;
      c.width = window.innerWidth * dpr;
      c.height = window.innerHeight * dpr;
      redraw();
    };
    size();
    window.addEventListener("resize", size);
    return () => window.removeEventListener("resize", size);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 || drawingId.current !== null) return;   // ignore secondary touches
    drawingId.current = e.pointerId;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* pointer gone */ }
    strokes.current.push([{ x: e.clientX, y: e.clientY }]);
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerId !== drawingId.current || !(e.buttons & 1)) return;
    const s = strokes.current[strokes.current.length - 1]; if (!s) return;
    const prev = s[s.length - 1];
    const pt = { x: e.clientX, y: e.clientY };
    s.push(pt);
    const ctx = ctx2d(); if (!ctx) return;
    ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(pt.x, pt.y); ctx.stroke();
  };
  const up = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerId === drawingId.current) drawingId.current = null;
  };
  const clearAll = () => { strokes.current = []; redraw(); };

  const tool = "w-9 h-9 rounded-full flex items-center justify-center transition-colors";

  return (
    <>
      {/* the markup surface — above the app, below the capsule + dev scrubber */}
      <canvas ref={canvasRef}
        className={`fixed inset-0 z-[95] w-screen h-screen touch-none ${pen ? "pointer-events-auto cursor-crosshair" : "pointer-events-none"}`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      />
      {/* the floating markup capsule, next to the nav */}
      <div className={`fixed bottom-6 left-6 z-[96] flex items-center gap-1 rounded-full p-1 ${CAPSULE}`}>
        <button onClick={() => { setOpen(o => !o); if (open) setPen(false); }} title="Markup" aria-label="Markup tools"
          className={`${tool} ${open ? "bg-white/[0.08] text-foreground" : "text-muted-foreground/70 hover:text-foreground"}`}>
          <Highlighter className="w-4 h-4" />
        </button>
        {open && (
          <>
            <button onClick={() => setPen(p => !p)} title="Pen — draw anywhere" aria-label="Pen"
              className={`${tool} ${pen ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30" : "text-muted-foreground/70 hover:text-foreground"}`}>
              <PenLine className="w-4 h-4" />
            </button>
            <button onClick={clearAll} title="Rubber — clear all markups" aria-label="Clear all markups"
              className={`${tool} text-muted-foreground/70 hover:text-red-300`}>
              <Eraser className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </>
  );
}
