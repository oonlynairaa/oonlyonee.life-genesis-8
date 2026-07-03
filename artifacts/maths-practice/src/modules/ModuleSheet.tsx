import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Table2, FileText, Monitor, Pencil, Plus, Eraser, Trash2, Undo2, Download, Layers, WalletCards } from "lucide-react";
import { CardSlot, useCardCentered } from "@/components/CardSlots";
import { DefaultCaret } from "@/components/DefaultCaret";
import { CaretInput } from "@/components/CaretInput";

// ═══════════════════════════════════════════════════════════════════════════
// MODULE: Sheet
// One large centred floating workspace card. The module title + mode selector
// stay fixed at the top; only the workspace below changes. Switching modes
// swipes the content in the matching direction (the app's standard easing).
// Workbooks are replaced by "piles" — a pile holds multiple sheets (tabs).
// The Sheet workspace is an effectively-infinite virtualized grid that grows as
// you scroll, so the end is never exposed.
// ═══════════════════════════════════════════════════════════════════════════

// ─── Types ────────────────────────────────────────────────────────────────────

type Mode = "cells" | "sheet" | "presentation" | "draw" | "cuecards";

const MODES: { id: Mode; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "cells",        label: "Cells",        Icon: Table2      },
  { id: "sheet",        label: "Sheet",        Icon: FileText    },
  { id: "presentation", label: "Screen",       Icon: Monitor     },
  { id: "draw",         label: "Pad",          Icon: Pencil      },
  { id: "cuecards",     label: "Cues",         Icon: WalletCards },
];

interface Slide { id: string; title: string; subtitle: string; }

interface PileSheet {
  id:      string;
  name:    string;
  mode:    Mode;
  cells:   Record<string, string>;
  slides:  Slide[];
  drawing: string | null;
}

interface Pile { id: string; name: string; sheets: PileSheet[]; activeSheetId: string; }

// ─── Storage ────────────────────────────────────────────────────────────────────

const PILE_KEY        = "petra-piles-v2";

function load<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback; }
  catch { return fallback; }
}

const uid = () => Math.random().toString(36).slice(2, 10);

function newSheet(name: string, mode: Mode = "cells"): PileSheet {
  return { id: uid(), name, mode, cells: {}, slides: [{ id: "1", title: "", subtitle: "" }], drawing: null };
}
function newPile(name: string): Pile {
  const s = newSheet("Sheet 1");
  return { id: uid(), name, sheets: [s], activeSheetId: s.id };
}

// Excel-style column labels: A, B … Z, AA, AB …
function colLabel(n: number): string {
  let s = ""; let x = n + 1;
  while (x > 0) { const r = (x - 1) % 26; s = String.fromCharCode(65 + r) + s; x = Math.floor((x - 1) / 26); }
  return s;
}

const hideScroll = "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

// ─── Virtualized infinite grid ───────────────────────────────────────────────────

const CW = 92;   // cell width
const CH = 28;   // cell height
const RHW = 48;  // row-header width
const COLH = 26; // column-header height

function VirtualGrid({ cells, onChange }: { cells: Record<string, string>; onChange: (cells: Record<string, string>) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [view, setView]     = useState({ top: 0, left: 0, w: 0, h: 0 });
  const [extent, setExtent] = useState({ rows: 120, cols: 40 });

  const measure = useCallback(() => {
    const el = ref.current; if (!el) return;
    setView({ top: el.scrollTop, left: el.scrollLeft, w: el.clientWidth, h: el.clientHeight });
    // Grow the virtual extent ahead of the scroll so an end is never reached.
    const needRows = Math.ceil((el.scrollTop  + el.clientHeight) / CH) + 30;
    const needCols = Math.ceil((el.scrollLeft + el.clientWidth)  / CW) + 12;
    setExtent(prev => ({
      rows: needRows > prev.rows ? needRows + 80 : prev.rows,
      cols: needCols > prev.cols ? needCols + 24 : prev.cols,
    }));
  }, []);

  useEffect(() => { measure(); }, [measure]);

  const startRow = Math.max(0, Math.floor(view.top  / CH) - 2);
  const endRow   = Math.min(extent.rows, Math.ceil((view.top  + view.h) / CH) + 2);
  const startCol = Math.max(0, Math.floor(view.left / CW) - 1);
  const endCol   = Math.min(extent.cols, Math.ceil((view.left + view.w) / CW) + 1);

  const rows: number[] = []; for (let r = startRow; r < endRow; r++) rows.push(r);
  const cols: number[] = []; for (let c = startCol; c < endCol; c++) cols.push(c);

  const set = (key: string, val: string) => {
    const next = { ...cells };
    if (val === "") delete next[key]; else next[key] = val;
    onChange(next);
  };

  return (
    <div ref={ref} onScroll={measure} className={`relative w-full h-full overflow-auto ${hideScroll}`}>
      <div style={{ position: "relative", width: RHW + extent.cols * CW, height: COLH + extent.rows * CH }}>
        {/* Cells */}
        {rows.map(r => cols.map(c => {
          const key = colLabel(c) + (r + 1);
          return (
            <CaretInput
              key={key}
              value={cells[key] ?? ""}
              onChange={v => set(key, v)}
              wrapperClassName="absolute"
              wrapperStyle={{ left: RHW + c * CW, top: COLH + r * CH, width: CW, height: CH, zIndex: 1 }}
              className="w-full h-full bg-transparent border-r border-b border-white/[0.05] px-1.5 text-xs font-mono text-foreground outline-none focus:bg-primary/10 focus:border-primary/40"
            />
          );
        }))}
        {/* Column headers — follow vertical scroll so they stay pinned to the top */}
        {cols.map(c => (
          <div key={"ch" + c}
            className="absolute flex items-center justify-center text-[10px] font-mono text-muted-foreground/60 bg-background/92 border-r border-b border-white/[0.08]"
            style={{ left: RHW + c * CW, top: view.top, width: CW, height: COLH, zIndex: 20 }}>
            {colLabel(c)}
          </div>
        ))}
        {/* Row headers — follow horizontal scroll so they stay pinned to the left */}
        {rows.map(r => (
          <div key={"rh" + r}
            className="absolute flex items-center justify-center text-[10px] font-mono text-muted-foreground/45 bg-background/92 border-r border-b border-white/[0.06]"
            style={{ left: view.left, top: COLH + r * CH, width: RHW, height: CH, zIndex: 20 }}>
            {r + 1}
          </div>
        ))}
        {/* Corner */}
        <div className="absolute bg-background/95 border-r border-b border-white/10"
          style={{ left: view.left, top: view.top, width: RHW, height: COLH, zIndex: 30 }} />
      </div>
    </div>
  );
}

// A ZERO-cost stand-in for a parked / off-screen / mid-exit Stack card. The live
// workspace is thousands of DOM nodes; a sliver only needs to LOOK like the grid,
// so this is a single GPU-friendly div with a CSS grid background — no inputs.
function SheetPreview() {
  return (
    <div className="absolute inset-0 opacity-70" style={{
      backgroundImage:
        "linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px)," +
        "linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)",
      backgroundSize: `${CW}px ${CH}px`,
    }} />
  );
}

// ─── Presentation (slides) ───────────────────────────────────────────────────────

// An empty slide field shows a placeholder CAPSULE BOX at the field's size (title
// vs subtitle) with a breathing cursor inside — so it clearly reads as a slot to
// fill on a presentation slide. Once you type, the caret + text take over.
function SlideField({ value, onChange, big }: { value: string; onChange: (v: string) => void; big?: boolean }) {
  return (
    <div className="relative w-full flex items-center justify-center">
      <CaretInput
        value={value}
        onChange={onChange}
        ariaLabel={big ? "Slide title" : "Slide subtitle"}
        wrapperClassName="relative w-full flex items-center justify-center"
        className={`w-full text-center bg-transparent outline-none relative z-10 ${big ? "text-3xl md:text-5xl font-light tracking-tight text-foreground" : "text-base md:text-lg text-muted-foreground"}`}
      />
      {value === "" && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className={`flex items-center justify-center rounded-2xl border border-dashed ${big ? "w-[min(66%,360px)] h-[68px] border-white/20" : "w-[min(48%,240px)] h-[44px] border-white/[0.14]"}`}>
            <DefaultCaret height={big ? "1.75rem" : "1.25rem"} />
          </div>
        </div>
      )}
    </div>
  );
}

function SlidesBody({ slides, onChange }: { slides: Slide[]; onChange: (s: Slide[]) => void }) {
  const list = slides.length > 0 ? slides : [{ id: "1", title: "", subtitle: "" }];
  const [activeIdx, setActiveIdx] = useState(0);

  const patch = (i: number, p: Partial<Slide>) => onChange(list.map((s, idx) => (idx === i ? { ...s, ...p } : s)));
  const add   = () => { onChange([...list, { id: uid(), title: "", subtitle: "" }]); setActiveIdx(list.length); };
  const active = list[activeIdx] ?? list[0];

  return (
    <>
      {/* Slide previews → each a SINGULAR card (no enclosing card) with its number
          on the LEFT. The add control is its own +-capsule below. */}
      <CardSlot slot="left">
        <div className={`flex flex-col items-end gap-2.5 max-h-full overflow-y-auto pr-0.5 ${hideScroll}`}>
          {list.map((slide, i) => (
            <button key={slide.id} onClick={() => setActiveIdx(i)} className="group flex items-center gap-2 flex-shrink-0">
              <span className={`text-[10px] font-mono tabular-nums ${i === activeIdx ? "text-foreground" : "text-muted-foreground/45"}`}>{i + 1}</span>
              <div className={`w-[64px] h-[40px] rounded-md border overflow-hidden flex items-center justify-center px-1 bg-background/90 backdrop-blur-2xl shadow-[0_6px_20px_rgba(0,0,0,0.4)] transition-colors ${i === activeIdx ? "border-primary/70" : "border-white/[0.12] group-hover:border-white/25"}`}>
                {slide.title
                  ? <span className="text-[5px] text-muted-foreground/70 truncate w-full text-center leading-tight">{slide.title}</span>
                  : <span className="w-6 h-[2px] rounded-full bg-white/15" />}
              </div>
            </button>
          ))}
          {/* add — centred in the middle below the preview card (card is 64px wide) */}
          <div className="w-[64px] self-end flex justify-center flex-shrink-0">
            <button onClick={add} title="Add slide" aria-label="Add slide"
              className="w-9 h-9 rounded-full flex items-center justify-center bg-background/85 backdrop-blur-2xl border border-white/[0.08] shadow-[0_8px_30px_rgba(0,0,0,0.45)] text-muted-foreground/60 hover:text-foreground hover:bg-white/[0.06] transition-colors">
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </CardSlot>

      {/* The slide IS the card — no nested slide surface, it fills the main card. */}
      <div className="h-full w-full flex flex-col items-center justify-center px-10 md:px-20 py-14">
        <SlideField big value={active.title}    onChange={v => patch(activeIdx, { title: v })} />
        {/* faint separator + generous spacing between header and subhead */}
        <div className="my-12 h-px w-44 bg-white/[0.06]" />
        <SlideField     value={active.subtitle} onChange={v => patch(activeIdx, { subtitle: v })} />
      </div>
    </>
  );
}

// ─── Draw ────────────────────────────────────────────────────────────────────────

const PALETTE = [
  "#ffffff", "#cbd5e1", "#94a3b8", "#475569",
  "#f87171", "#fb923c", "#fbbf24", "#a3e635",
  "#34d399", "#22d3ee", "#818cf8", "#f472b6", "#0f172a",
];
const BRUSH_SIZES = [2, 5, 10, 18, 30];

function getPos(e: MouseEvent | TouchEvent, canvas: HTMLCanvasElement) {
  const rect = canvas.getBoundingClientRect();
  const sx = canvas.width / rect.width, sy = canvas.height / rect.height;
  if ("touches" in e && e.touches.length > 0) {
    return { x: (e.touches[0].clientX - rect.left) * sx, y: (e.touches[0].clientY - rect.top) * sy };
  }
  const me = e as MouseEvent;
  return { x: (me.clientX - rect.left) * sx, y: (me.clientY - rect.top) * sy };
}

function ToolBtn({ active, onClick, title, children }: { active?: boolean; onClick: () => void; title: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} title={title}
      className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-150 ${active ? "bg-primary text-primary-foreground shadow-md shadow-primary/30" : "text-muted-foreground/60 hover:bg-white/[0.06] hover:text-foreground"}`}>
      {children}
    </button>
  );
}

function DrawingBody({ sheetId, value, onChange }: { sheetId: string; value: string | null; onChange: (dataUrl: string) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tool,  setTool]  = useState<"brush" | "eraser">("brush");
  const [color, setColor] = useState("#ffffff");
  const [size,  setSize]  = useState(5);

  const drawing = useRef(false);
  const lastPos = useRef<{ x: number; y: number } | null>(null);
  const history = useRef<ImageData[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const onChangeRef = useRef(onChange); onChangeRef.current = onChange;

  const saveCanvas = useCallback(() => {
    const c = canvasRef.current; if (!c) return;
    onChangeRef.current(c.toDataURL("image/png"));
  }, []);

  const saveState = useCallback(() => {
    const c = canvasRef.current; const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    history.current.push(ctx.getImageData(0, 0, c.width, c.height));
    if (history.current.length > 40) history.current.shift();
    setCanUndo(history.current.length > 0);
  }, []);

  const undo = useCallback(() => {
    const c = canvasRef.current; const ctx = c?.getContext("2d");
    if (!c || !ctx || history.current.length === 0) return;
    ctx.putImageData(history.current.pop()!, 0, 0);
    setCanUndo(history.current.length > 0);
    saveCanvas();
  }, [saveCanvas]);

  const clear = useCallback(() => {
    const c = canvasRef.current; const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    saveState();
    ctx.fillStyle = "#0a0a0f"; ctx.fillRect(0, 0, c.width, c.height);
    saveCanvas();
  }, [saveState, saveCanvas]);

  const download = useCallback(() => {
    const c = canvasRef.current; if (!c) return;
    const a = document.createElement("a");
    a.download = "drawing.png"; a.href = c.toDataURL("image/png"); a.click();
  }, []);

  // Load saved image / fill background on sheet change
  useEffect(() => {
    const c = canvasRef.current; const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    if (value && typeof value === "string" && value.startsWith("data:")) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0);
      img.src = value;
    } else {
      ctx.fillStyle = "#0a0a0f"; ctx.fillRect(0, 0, c.width, c.height);
    }
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    history.current = []; setCanUndo(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheetId]);

  useEffect(() => {
    const c = canvasRef.current; const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const start = (e: MouseEvent | TouchEvent) => {
      e.preventDefault(); saveState(); drawing.current = true;
      const p = getPos(e, c); lastPos.current = p;
      ctx.globalCompositeOperation = tool === "eraser" ? "destination-out" : "source-over";
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p.x, p.y, size / 2, 0, Math.PI * 2); ctx.fill();
    };
    const move = (e: MouseEvent | TouchEvent) => {
      e.preventDefault();
      if (!drawing.current || !lastPos.current) return;
      const p = getPos(e, c);
      ctx.globalCompositeOperation = tool === "eraser" ? "destination-out" : "source-over";
      ctx.strokeStyle = color; ctx.lineWidth = size;
      ctx.beginPath(); ctx.moveTo(lastPos.current.x, lastPos.current.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      lastPos.current = p;
    };
    const end = () => { drawing.current = false; lastPos.current = null; saveCanvas(); };
    c.addEventListener("mousedown", start, { passive: false });
    c.addEventListener("mousemove", move, { passive: false });
    c.addEventListener("mouseup", end);
    c.addEventListener("mouseleave", end);
    c.addEventListener("touchstart", start, { passive: false });
    c.addEventListener("touchmove", move, { passive: false });
    c.addEventListener("touchend", end);
    return () => {
      c.removeEventListener("mousedown", start); c.removeEventListener("mousemove", move);
      c.removeEventListener("mouseup", end); c.removeEventListener("mouseleave", end);
      c.removeEventListener("touchstart", start); c.removeEventListener("touchmove", move);
      c.removeEventListener("touchend", end);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool, color, size]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex items-center gap-3 px-5 py-2.5 border-b border-white/[0.06] flex-shrink-0 flex-wrap">
        <div className="flex items-center gap-1">
          <ToolBtn active={tool === "brush"}  onClick={() => setTool("brush")}  title="Brush"><Pencil className="w-4 h-4" /></ToolBtn>
          <ToolBtn active={tool === "eraser"} onClick={() => setTool("eraser")} title="Eraser"><Eraser className="w-4 h-4" /></ToolBtn>
        </div>
        <div className="w-px h-6 bg-white/10" />
        <div className="flex items-center gap-1.5">
          {BRUSH_SIZES.map(s => (
            <button key={s} onClick={() => setSize(s)} title={`${s}px`}
              className={`rounded-full flex-shrink-0 transition-all duration-150 ${size === s ? "bg-primary shadow-md shadow-primary/30" : "bg-white/15 hover:bg-white/25"}`}
              style={{ width: Math.max(s, 8), height: Math.max(s, 8) }} />
          ))}
        </div>
        <div className="w-px h-6 bg-white/10" />
        <div className="flex items-center gap-1 flex-wrap">
          {PALETTE.map(c => (
            <button key={c} onClick={() => { setColor(c); setTool("brush"); }} title={c}
              className="rounded-full transition-transform hover:scale-110 flex-shrink-0"
              style={{ width: 18, height: 18, background: c,
                outline: color === c ? "2px solid hsl(262 70% 70%)" : "none", outlineOffset: "2px",
                border: c === "#0f172a" ? "1px solid hsl(0 0% 30%)" : "none" }} />
          ))}
          <label title="Custom colour"
            className="w-[18px] h-[18px] rounded-full cursor-pointer flex-shrink-0 overflow-hidden border border-white/20 hover:scale-110 transition-transform"
            style={{ background: "conic-gradient(red, yellow, lime, cyan, blue, magenta, red)" }}>
            <input type="color" className="sr-only" value={color} onChange={e => { setColor(e.target.value); setTool("brush"); }} />
          </label>
        </div>
        <div className="w-px h-6 bg-white/10" />
        <div className="flex items-center gap-1">
          <ToolBtn onClick={undo}     title="Undo"     active={false}><Undo2    className={`w-4 h-4 ${!canUndo ? "opacity-30" : ""}`} /></ToolBtn>
          <ToolBtn onClick={clear}    title="Clear"    active={false}><Trash2   className="w-4 h-4" /></ToolBtn>
          <ToolBtn onClick={download} title="Download" active={false}><Download className="w-4 h-4" /></ToolBtn>
        </div>
      </div>
      <div className="flex-1 overflow-hidden flex items-stretch bg-[#0a0a0f]">
        <canvas ref={canvasRef} width={2400} height={1600} className="w-full h-full block"
          style={{ cursor: tool === "eraser" ? "cell" : "crosshair", touchAction: "none" }} />
      </div>
    </div>
  );
}

// ─── Sheet (A4 page) — coming soon ─────────────────────────────────────────────────

function SheetPageSoon() {
  const lines = [90, 70, 82, 60, 76, 50, 66, 72, 44];
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-6 p-8 text-center">
      {/* A4-proportioned page mock with a resize handle hint */}
      <div className="relative bg-white/[0.05] border border-white/10 rounded-md shadow-[0_16px_50px_rgba(0,0,0,0.55)]"
        style={{ width: 178, height: 252 }}>
        <div className="absolute inset-0 p-5 flex flex-col gap-2 opacity-25">
          {lines.map((w, i) => (
            <div key={i} className="h-1.5 rounded-full bg-white/30" style={{ width: `${w}%` }} />
          ))}
        </div>
        <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 border-b-2 border-r-2 border-primary/70 rounded-br-sm" />
      </div>
      <div className="flex flex-col items-center gap-2 max-w-xs">
        <span className="text-[9px] font-mono uppercase tracking-[0.28em] text-muted-foreground/30 border border-muted-foreground/15 px-3 py-1 rounded-full">
          Coming soon
        </span>
        <p className="text-[11px] font-mono text-muted-foreground/45 leading-relaxed">
          A floating <span className="text-muted-foreground/70">A4</span> page you can freely resize — a real sheet to write and lay things out on.
        </p>
      </div>
    </div>
  );
}

// ─── Cue Cards (flash cards) — coming soon ────────────────────────────────────────

function CueCardsSoon() {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-6 p-8 text-center">
      {/* fanned stack of cue cards, the top one showing a Q → A hint */}
      <div className="relative" style={{ width: 210, height: 150 }}>
        <div className="absolute inset-0 bg-white/[0.03] border border-white/10 rounded-xl shadow-[0_16px_50px_rgba(0,0,0,0.55)]"
          style={{ transform: "rotate(-7deg) translate(-10px, 8px)" }} />
        <div className="absolute inset-0 bg-white/[0.04] border border-white/10 rounded-xl shadow-[0_16px_50px_rgba(0,0,0,0.55)]"
          style={{ transform: "rotate(4deg) translate(8px, 4px)" }} />
        <div className="absolute inset-0 bg-white/[0.06] border border-white/10 rounded-xl shadow-[0_16px_50px_rgba(0,0,0,0.55)] p-4 flex flex-col justify-between text-left">
          <div className="flex flex-col gap-2 opacity-30">
            <span className="text-[9px] font-mono uppercase tracking-[0.24em] text-primary/90">Q</span>
            <div className="h-1.5 rounded-full bg-white/30 w-[82%]" />
            <div className="h-1.5 rounded-full bg-white/30 w-[58%]" />
          </div>
          <div className="flex items-center justify-between opacity-25">
            <span className="text-[8px] font-mono uppercase tracking-[0.24em] text-muted-foreground">tap to flip</span>
            <span className="text-[9px] font-mono uppercase tracking-[0.24em] text-primary/90">A</span>
          </div>
        </div>
      </div>
      <div className="flex flex-col items-center gap-2 max-w-xs">
        <span className="text-[9px] font-mono uppercase tracking-[0.28em] text-muted-foreground/30 border border-muted-foreground/15 px-3 py-1 rounded-full">
          Coming soon
        </span>
        <p className="text-[11px] font-mono text-muted-foreground/45 leading-relaxed">
          <span className="text-muted-foreground/70">Flash cards</span> you write, flip and shuffle — drill anything until it sticks.
        </p>
      </div>
    </div>
  );
}

// ─── Main ────────────────────────────────────────────────────────────────────────

export function ModuleSheet() {
  const [piles, setPiles] = useState<Pile[]>(() => {
    const p = load<Pile[] | null>(PILE_KEY, null);
    return Array.isArray(p) && p.length > 0 ? p : [newPile("Pile 1")];
  });
  const [activePileId, setActivePileId] = useState<string>(() => "");
  const [dir, setDir] = useState(1);
  const [pileMenu, setPileMenu] = useState(false);
  const centered = useCardCentered();   // parked/off-screen cards skip the heavy workspace

  const pile  = piles.find(p => p.id === activePileId) ?? piles[0];
  const sheet = pile.sheets.find(s => s.id === pile.activeSheetId) ?? pile.sheets[0];

  const persist = (next: Pile[]) => { setPiles(next); localStorage.setItem(PILE_KEY, JSON.stringify(next)); };

  const updateSheet = (patch: Partial<PileSheet>) =>
    persist(piles.map(p => p.id !== pile.id ? p : { ...p, sheets: p.sheets.map(s => s.id !== sheet.id ? s : { ...s, ...patch }) }));

  const setMode = (m: Mode) => {
    const oldI = MODES.findIndex(x => x.id === sheet.mode);
    const newI = MODES.findIndex(x => x.id === m);
    if (newI === oldI) return;
    setDir(newI > oldI ? 1 : -1);
    updateSheet({ mode: m });
  };

  const selectSheet = (id: string) => persist(piles.map(p => p.id !== pile.id ? p : { ...p, activeSheetId: id }));
  const addSheet = () => {
    const s = newSheet(`Sheet ${pile.sheets.length + 1}`, sheet.mode);
    persist(piles.map(p => p.id !== pile.id ? p : { ...p, sheets: [...p.sheets, s], activeSheetId: s.id }));
  };
  const selectPile = (id: string) => { setActivePileId(id); setPileMenu(false); };
  const addPile = () => { const p = newPile(`Pile ${piles.length + 1}`); persist([...piles, p]); setActivePileId(p.id); setPileMenu(false); };

  return (
    <div className="h-full flex flex-col">

      {/* Mode selector → standalone capsule, top-right outside the card */}
      <CardSlot slot="top-right">
        <div className="flex items-center bg-background/85 backdrop-blur-2xl border border-white/[0.07] rounded-full p-1 shadow-[0_4px_24px_rgba(0,0,0,0.4)]">
          {MODES.map(({ id, label, Icon }) => (
            <button key={id} onClick={() => setMode(id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-150 ${sheet.mode === id ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30" : "text-muted-foreground/55 hover:text-foreground"}`}>
              <Icon className="w-3.5 h-3.5" />{label}
            </button>
          ))}
        </div>
      </CardSlot>

      {/* Pile selector + sheet tabs + add → standalone capsules, bottom-left outside the card */}
      <CardSlot slot="bottom-left">
        {/* pile (workbook) selector */}
        <div className="relative flex-shrink-0">
          <button onClick={() => setPileMenu(o => !o)}
            className="flex items-center gap-1.5 h-9 px-3 rounded-full bg-background/85 backdrop-blur-2xl border border-white/[0.07] shadow-[0_4px_24px_rgba(0,0,0,0.4)] text-xs font-semibold text-foreground/85 hover:text-foreground transition-colors">
            <Layers className="w-3.5 h-3.5 text-primary/70" />{pile.name}
          </button>
          {pileMenu && (
            <div className="absolute bottom-full left-0 mb-2 w-44 bg-background/95 backdrop-blur-xl border border-white/[0.1] rounded-2xl shadow-2xl shadow-black/50 p-1.5 z-50">
              <div className="text-[9px] font-mono uppercase tracking-widest text-muted-foreground/50 px-2 py-1">Piles</div>
              {piles.map(p => (
                <button key={p.id} onClick={() => selectPile(p.id)}
                  className={`flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-xs text-left transition-colors ${p.id === pile.id ? "bg-primary/15 text-foreground" : "text-muted-foreground/70 hover:bg-white/[0.05] hover:text-foreground"}`}>
                  <Layers className="w-3 h-3 flex-shrink-0" /> {p.name}
                </button>
              ))}
              <div className="border-t border-white/[0.07] my-1" />
              <button onClick={addPile}
                className="flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-xs text-left text-muted-foreground/70 hover:bg-white/[0.05] hover:text-foreground transition-colors">
                <Plus className="w-3 h-3 flex-shrink-0" /> New pile
              </button>
            </div>
          )}
        </div>

        {/* sheet tabs (sheets within the pile) */}
        <div className={`flex items-center gap-1 h-9 px-2 rounded-full bg-background/85 backdrop-blur-2xl border border-white/[0.07] shadow-[0_4px_24px_rgba(0,0,0,0.4)] max-w-[min(46vw,420px)] overflow-x-auto ${hideScroll}`}>
          {pile.sheets.map(s => (
            <button key={s.id} onClick={() => selectSheet(s.id)}
              className={`px-3 py-1 rounded-full text-xs whitespace-nowrap flex-shrink-0 transition-colors ${s.id === sheet.id ? "bg-primary/20 text-foreground" : "text-muted-foreground/50 hover:text-foreground hover:bg-white/[0.05]"}`}>
              {s.name}
            </button>
          ))}
        </div>

        {/* add sheet — its own standalone capsule */}
        <button onClick={addSheet} title="Add sheet" aria-label="Add sheet"
          className="w-9 h-9 flex-shrink-0 rounded-full flex items-center justify-center bg-background/85 backdrop-blur-2xl border border-white/[0.07] shadow-[0_4px_24px_rgba(0,0,0,0.4)] text-muted-foreground/60 hover:text-foreground hover:bg-white/[0.06] transition-colors">
          <Plus className="w-4 h-4" />
        </button>
      </CardSlot>

      {/* Workspace — the ONLY thing inside the card; swipes on mode change.
          The live "cells" workspace alone is ~4k DOM nodes (a grid of caret
          inputs). A parked / off-screen / mid-exit card only shows a sliver, so
          it renders a ZERO-cost CSS-grid placeholder instead. The heavy
          interactive body mounts only when THIS is the centred card; sheet data
          lives in localStorage, so nothing is lost while parked. This keeps rapid
          module-switching from stacking multiple 4k-node cards. */}
      <div className="relative flex-1 overflow-hidden">
        {centered ? (
          <AnimatePresence custom={dir} mode="wait" initial={false}>
            <motion.div key={sheet.mode} custom={dir}
              initial={{ x: dir > 0 ? 64 : -64, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: dir > 0 ? -64 : 64, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0">
              {sheet.mode === "cells"        && <VirtualGrid  cells={sheet.cells} onChange={cells => updateSheet({ cells })} />}
              {sheet.mode === "sheet"        && <SheetPageSoon />}
              {sheet.mode === "presentation" && <SlidesBody   slides={sheet.slides} onChange={slides => updateSheet({ slides })} />}
              {sheet.mode === "draw"         && <DrawingBody  sheetId={sheet.id} value={sheet.drawing} onChange={drawing => updateSheet({ drawing })} />}
              {sheet.mode === "cuecards"     && <CueCardsSoon />}
            </motion.div>
          </AnimatePresence>
        ) : (
          <SheetPreview />
        )}
      </div>
    </div>
  );
}
