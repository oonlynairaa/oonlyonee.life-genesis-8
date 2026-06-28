// ─── Drawing Module ───────────────────────────────────────────────────────────
//
// Freehand canvas drawing with:
//  • Brush / Eraser tools
//  • Colour palette + custom picker
//  • Brush size selector
//  • Undo (up to 40 steps) and Clear
//  • Download as PNG
//  • Full mouse + touch support

import { useRef, useEffect, useState, useCallback } from "react";
import { Pencil, Eraser, Trash2, Undo2, Download } from "lucide-react";

// ── Palette ───────────────────────────────────────────────────────────────────

const PALETTE = [
  "#ffffff", "#cbd5e1", "#94a3b8", "#475569",
  "#f87171", "#fb923c", "#fbbf24", "#a3e635",
  "#34d399", "#22d3ee", "#818cf8", "#f472b6",
  "#0f172a",
];

const BRUSH_SIZES = [2, 5, 10, 18, 30];

// ── Helpers ───────────────────────────────────────────────────────────────────

function getPos(
  e:      MouseEvent | TouchEvent,
  canvas: HTMLCanvasElement,
): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width  / rect.width;
  const scaleY = canvas.height / rect.height;
  if ("touches" in e && e.touches.length > 0) {
    return {
      x: (e.touches[0].clientX - rect.left) * scaleX,
      y: (e.touches[0].clientY - rect.top)  * scaleY,
    };
  }
  const me = e as MouseEvent;
  return {
    x: (me.clientX - rect.left) * scaleX,
    y: (me.clientY - rect.top)  * scaleY,
  };
}

// ── Canvas drawing hook ───────────────────────────────────────────────────────

function useDrawing(tool: "brush" | "eraser", color: string, size: number) {
  const canvasRef  = useRef<HTMLCanvasElement>(null);
  const drawing    = useRef(false);
  const lastPos    = useRef<{ x: number; y: number } | null>(null);
  const history    = useRef<ImageData[]>([]);
  const [canUndo, setCanUndo] = useState(false);

  const saveState = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx    = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    history.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    if (history.current.length > 40) history.current.shift();
    setCanUndo(history.current.length > 0);
  }, []);

  const undo = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx    = canvas?.getContext("2d");
    if (!canvas || !ctx || history.current.length === 0) return;
    const state = history.current.pop()!;
    ctx.putImageData(state, 0, 0);
    setCanUndo(history.current.length > 0);
  }, []);

  const clear = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx    = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    saveState();
    ctx.fillStyle = "#0a0a0f";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, [saveState]);

  const download = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link    = document.createElement("a");
    link.download = `drawing-${Date.now()}.png`;
    link.href     = canvas.toDataURL("image/png");
    link.click();
  }, []);

  // Wire up canvas events
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx    = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    // Fill background once
    ctx.fillStyle = "#0a0a0f";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap   = "round";
    ctx.lineJoin  = "round";

    const startDraw = (e: MouseEvent | TouchEvent) => {
      e.preventDefault();
      saveState();
      drawing.current = true;
      const pos = getPos(e, canvas);
      lastPos.current = pos;

      // Dot on single click
      ctx.globalCompositeOperation =
        tool === "eraser" ? "destination-out" : "source-over";
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, size / 2, 0, Math.PI * 2);
      ctx.fill();
    };

    const moveDraw = (e: MouseEvent | TouchEvent) => {
      e.preventDefault();
      if (!drawing.current || !lastPos.current) return;
      const pos = getPos(e, canvas);

      ctx.globalCompositeOperation =
        tool === "eraser" ? "destination-out" : "source-over";
      ctx.strokeStyle = color;
      ctx.lineWidth   = size;
      ctx.beginPath();
      ctx.moveTo(lastPos.current.x, lastPos.current.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      lastPos.current = pos;
    };

    const endDraw = () => { drawing.current = false; lastPos.current = null; };

    canvas.addEventListener("mousedown",  startDraw, { passive: false });
    canvas.addEventListener("mousemove",  moveDraw,  { passive: false });
    canvas.addEventListener("mouseup",    endDraw);
    canvas.addEventListener("mouseleave", endDraw);
    canvas.addEventListener("touchstart", startDraw, { passive: false });
    canvas.addEventListener("touchmove",  moveDraw,  { passive: false });
    canvas.addEventListener("touchend",   endDraw);

    return () => {
      canvas.removeEventListener("mousedown",  startDraw);
      canvas.removeEventListener("mousemove",  moveDraw);
      canvas.removeEventListener("mouseup",    endDraw);
      canvas.removeEventListener("mouseleave", endDraw);
      canvas.removeEventListener("touchstart", startDraw);
      canvas.removeEventListener("touchmove",  moveDraw);
      canvas.removeEventListener("touchend",   endDraw);
    };
  // Re-wire when tool/color/size changes (we need fresh closures)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool, color, size]);

  return { canvasRef, undo, clear, download, canUndo };
}

// ── Toolbar ───────────────────────────────────────────────────────────────────

function ToolBtn({
  active,
  onClick,
  title,
  children,
}: {
  active?:  boolean;
  onClick:  () => void;
  title:    string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`
        w-9 h-9 rounded-xl flex items-center justify-center
        transition-all duration-150
        ${active
          ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
          : "text-muted-foreground/60 hover:bg-secondary hover:text-foreground"
        }
      `}
    >
      {children}
    </button>
  );
}

// ── Module export ─────────────────────────────────────────────────────────────

export function ModuleDrawing() {
  const [tool,  setTool]  = useState<"brush" | "eraser">("brush");
  const [color, setColor] = useState("#ffffff");
  const [size,  setSize]  = useState(5);

  const { canvasRef, undo, clear, download, canUndo } = useDrawing(tool, color, size);

  return (
    <div className="flex flex-col h-full overflow-hidden">

      {/* ── Toolbar ── */}
      <div className="flex items-center gap-3 px-5 py-3 border-b border-border/30 flex-shrink-0 flex-wrap">

        {/* Tool */}
        <div className="flex items-center gap-1">
          <ToolBtn active={tool === "brush"}  onClick={() => setTool("brush")}  title="Brush">
            <Pencil className="w-4 h-4" />
          </ToolBtn>
          <ToolBtn active={tool === "eraser"} onClick={() => setTool("eraser")} title="Eraser">
            <Eraser className="w-4 h-4" />
          </ToolBtn>
        </div>

        <div className="w-px h-6 bg-border/40" />

        {/* Brush sizes */}
        <div className="flex items-center gap-1.5">
          {BRUSH_SIZES.map((s) => (
            <button
              key={s}
              onClick={() => setSize(s)}
              title={`${s}px`}
              className={`
                rounded-full flex-shrink-0 transition-all duration-150
                ${size === s
                  ? "bg-primary shadow-md shadow-primary/30"
                  : "bg-secondary/60 hover:bg-secondary"
                }
              `}
              style={{ width: Math.max(s, 8), height: Math.max(s, 8) }}
            />
          ))}
        </div>

        <div className="w-px h-6 bg-border/40" />

        {/* Colour palette */}
        <div className="flex items-center gap-1 flex-wrap">
          {PALETTE.map((c) => (
            <button
              key={c}
              onClick={() => { setColor(c); setTool("brush"); }}
              title={c}
              className="rounded-full transition-transform hover:scale-110 flex-shrink-0"
              style={{
                width:  18,
                height: 18,
                background:  c,
                outline:     color === c ? `2px solid hsl(262 70% 70%)` : "none",
                outlineOffset: "2px",
                border: c === "#0f172a" ? "1px solid hsl(0 0% 30%)" : "none",
              }}
            />
          ))}

          {/* Custom colour picker */}
          <label
            title="Custom colour"
            className="w-[18px] h-[18px] rounded-full cursor-pointer flex-shrink-0 overflow-hidden border border-border/40 hover:scale-110 transition-transform"
            style={{ background: "conic-gradient(red, yellow, lime, cyan, blue, magenta, red)" }}
          >
            <input
              type="color"
              className="sr-only"
              value={color}
              onChange={(e) => { setColor(e.target.value); setTool("brush"); }}
            />
          </label>
        </div>

        <div className="w-px h-6 bg-border/40" />

        {/* Actions */}
        <div className="flex items-center gap-1">
          <ToolBtn onClick={undo}     title="Undo" active={false}>
            <Undo2    className={`w-4 h-4 ${!canUndo ? "opacity-30" : ""}`} />
          </ToolBtn>
          <ToolBtn onClick={clear}    title="Clear canvas" active={false}>
            <Trash2   className="w-4 h-4" />
          </ToolBtn>
          <ToolBtn onClick={download} title="Download PNG" active={false}>
            <Download className="w-4 h-4" />
          </ToolBtn>
        </div>

        {/* Current colour swatch + tool label */}
        <div className="ml-auto flex items-center gap-2">
          <div
            className="w-4 h-4 rounded-full border border-border/40"
            style={{ background: tool === "eraser" ? "transparent" : color }}
          />
          <span className="text-[10px] font-mono text-muted-foreground/30 capitalize">
            {tool} · {size}px
          </span>
        </div>
      </div>

      {/* ── Canvas ── */}
      <div className="flex-1 overflow-hidden flex items-stretch bg-[#0a0a0f]">
        <canvas
          ref={canvasRef}
          width={2400}
          height={1600}
          className="w-full h-full block"
          style={{
            cursor: tool === "eraser" ? "cell" : "crosshair",
            touchAction: "none",
          }}
        />
      </div>
    </div>
  );
}
