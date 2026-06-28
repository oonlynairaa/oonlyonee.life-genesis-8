import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { FileText, Monitor, Table2, Pencil, Plus, X, Eraser, Trash2, Undo2, Download } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type SheetType = "notes" | "slides" | "spreadsheet" | "drawing";

interface Sheet {
  id:        string;
  moduleId:  string | null;   // null = Recents
  name:      string;
  type:      SheetType;
  content:   unknown;
  createdAt: number;
}

const COLS = ["A","B","C","D","E","F","G","H","I","J","K","L"];
const ROWS = Array.from({ length: 30 }, (_, i) => i + 1);

// ─── Drawing constants ────────────────────────────────────────────────────────────

const PALETTE = [
  "#ffffff","#cbd5e1","#94a3b8","#475569",
  "#f87171","#fb923c","#fbbf24","#a3e635",
  "#34d399","#22d3ee","#818cf8","#f472b6",
  "#0f172a",
];
const BRUSH_SIZES = [2, 5, 10, 18, 30];

// ─── Storage ────────────────────────────────────────────────────────────────────

const SHEET_KEY       = "petra-sheets-v1";
const ACTIVE_SHEET_KEY = "petra-sheets-active";

function load<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback; }
  catch { return fallback; }
}
function saveSheets(sheets: Sheet[]) { localStorage.setItem(SHEET_KEY, JSON.stringify(sheets)); }
function saveActive(id: string)      { localStorage.setItem(ACTIVE_SHEET_KEY, JSON.stringify(id)); }

// ─── Module catalogue for add-menu ─────────────────────────────────────────────────────

const MODULE_CATALOG: { id: string; label: string; comingSoon?: boolean }[] = [
  { id: "spider",        label: "Brain Map"   },
  { id: "maths",         label: "Maths"       },
  { id: "memory",        label: "Memory"      },
  { id: "logic",         label: "Logic"       },
  { id: "news",          label: "Patch"       },
  { id: "geography",     label: "Navigate"    },
  { id: "politics",      label: "Politics"    },
  { id: "transcription", label: "Voice"       },
  { id: "exercise",      label: "Exercise"    },
  { id: "finance",       label: "Finance"     },
  { id: "drawing",       label: "Drawing"     },
  { id: "sheet",         label: "Sheet"       },
  { id: "worldhistory",  label: "History",    comingSoon: true },
  { id: "skills",        label: "Skills"      },
];

// ─── Helpers ────────────────────────────────────────────────────────────────────

function getPos(e: MouseEvent | TouchEvent, canvas: HTMLCanvasElement) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width  / rect.width;
  const scaleY = canvas.height / rect.height;
  if ("touches" in e && e.touches.length > 0) {
    return { x: (e.touches[0].clientX - rect.left) * scaleX, y: (e.touches[0].clientY - rect.top) * scaleY };
  }
  const me = e as MouseEvent;
  return { x: (me.clientX - rect.left) * scaleX, y: (me.clientY - rect.top) * scaleY };
}

// ─── DrawingBody ───────────────────────────────────────────────────────────────────

function DrawingBody({ sheet, onChange }: { sheet: Sheet; onChange: (s: Sheet) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tool,  setTool]  = useState<"brush" | "eraser">("brush");
  const [color, setColor] = useState("#ffffff");
  const [size,  setSize]  = useState(5);

  const drawing = useRef(false);
  const lastPos = useRef<{ x: number; y: number } | null>(null);
  const history = useRef<ImageData[]>([]);
  const [canUndo, setCanUndo] = useState(false);

  // Refs so event handlers stay stable
  const sheetRef     = useRef(sheet);
  const onChangeRef  = useRef(onChange);
  sheetRef.current   = sheet;
  onChangeRef.current = onChange;

  const saveCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onChangeRef.current({ ...sheetRef.current, content: canvas.toDataURL("image/png") });
  }, []);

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
    saveCanvas();
  }, [saveCanvas]);

  const clear = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx    = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    saveState();
    ctx.fillStyle = "#0a0a0f";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    saveCanvas();
  }, [saveState, saveCanvas]);

  const download = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `drawing-${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }, []);

  // Load saved image or fill background on sheet change
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx    = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const saved = sheet.content as string | undefined;
    if (saved && typeof saved === "string" && saved.startsWith("data:")) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0);
      img.src = saved;
    } else {
      ctx.fillStyle = "#0a0a0f";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.lineCap  = "round";
    ctx.lineJoin = "round";
    history.current = [];
    setCanUndo(false);
  }, [sheet.id]);

  // Wire canvas events
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx    = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const start = (e: MouseEvent | TouchEvent) => {
      e.preventDefault();
      saveState();
      drawing.current = true;
      const pos = getPos(e, canvas);
      lastPos.current = pos;
      ctx.globalCompositeOperation = tool === "eraser" ? "destination-out" : "source-over";
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, size / 2, 0, Math.PI * 2);
      ctx.fill();
    };

    const move = (e: MouseEvent | TouchEvent) => {
      e.preventDefault();
      if (!drawing.current || !lastPos.current) return;
      const pos = getPos(e, canvas);
      ctx.globalCompositeOperation = tool === "eraser" ? "destination-out" : "source-over";
      ctx.strokeStyle = color;
      ctx.lineWidth   = size;
      ctx.beginPath();
      ctx.moveTo(lastPos.current.x, lastPos.current.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      lastPos.current = pos;
    };

    const end = () => { drawing.current = false; lastPos.current = null; saveCanvas(); };

    canvas.addEventListener("mousedown",  start, { passive: false });
    canvas.addEventListener("mousemove",  move,  { passive: false });
    canvas.addEventListener("mouseup",    end);
    canvas.addEventListener("mouseleave", end);
    canvas.addEventListener("touchstart", start, { passive: false });
    canvas.addEventListener("touchmove",  move,  { passive: false });
    canvas.addEventListener("touchend",   end);

    return () => {
      canvas.removeEventListener("mousedown",  start);
      canvas.removeEventListener("mousemove",  move);
      canvas.removeEventListener("mouseup",    end);
      canvas.removeEventListener("mouseleave", end);
      canvas.removeEventListener("touchstart", start);
      canvas.removeEventListener("touchmove",  move);
      canvas.removeEventListener("touchend",   end);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool, color, size]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center gap-3 px-5 py-3 border-b border-border/30 flex-shrink-0 flex-wrap">
        <div className="flex items-center gap-1">
          <ToolBtn active={tool === "brush"}  onClick={() => setTool("brush")}  title="Brush"><Pencil className="w-4 h-4" /></ToolBtn>
          <ToolBtn active={tool === "eraser"} onClick={() => setTool("eraser")} title="Eraser"><Eraser className="w-4 h-4" /></ToolBtn>
        </div>
        <div className="w-px h-6 bg-border/40" />
        <div className="flex items-center gap-1.5">
          {BRUSH_SIZES.map((s) => (
            <button key={s} onClick={() => setSize(s)} title={`${s}px`}
              className={`rounded-full flex-shrink-0 transition-all duration-150 ${size === s ? "bg-primary shadow-md shadow-primary/30" : "bg-secondary/60 hover:bg-secondary"}`}
              style={{ width: Math.max(s, 8), height: Math.max(s, 8) }}
            />
          ))}
        </div>
        <div className="w-px h-6 bg-border/40" />
        <div className="flex items-center gap-1 flex-wrap">
          {PALETTE.map((c) => (
            <button key={c} onClick={() => { setColor(c); setTool("brush"); }} title={c}
              className="rounded-full transition-transform hover:scale-110 flex-shrink-0"
              style={{ width: 18, height: 18, background: c,
                outline: color === c ? "2px solid hsl(262 70% 70%)" : "none",
                outlineOffset: "2px",
                border: c === "#0f172a" ? "1px solid hsl(0 0% 30%)" : "none" }}
            />
          ))}
          <label title="Custom colour"
            className="w-[18px] h-[18px] rounded-full cursor-pointer flex-shrink-0 overflow-hidden border border-border/40 hover:scale-110 transition-transform"
            style={{ background: "conic-gradient(red, yellow, lime, cyan, blue, magenta, red)" }}>
            <input type="color" className="sr-only" value={color}
              onChange={(e) => { setColor(e.target.value); setTool("brush"); }} />
          </label>
        </div>
        <div className="w-px h-6 bg-border/40" />
        <div className="flex items-center gap-1">
          <ToolBtn onClick={undo}     title="Undo"     active={false}><Undo2    className={`w-4 h-4 ${!canUndo ? "opacity-30" : ""}`} /></ToolBtn>
          <ToolBtn onClick={clear}    title="Clear"    active={false}><Trash2   className="w-4 h-4" /></ToolBtn>
          <ToolBtn onClick={download} title="Download" active={false}><Download className="w-4 h-4" /></ToolBtn>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <div className="w-4 h-4 rounded-full border border-border/40" style={{ background: tool === "eraser" ? "transparent" : color }} />
          <span className="text-[10px] font-mono text-muted-foreground/30 capitalize">{tool} · {size}px</span>
        </div>
      </div>
      <div className="flex-1 overflow-hidden flex items-stretch bg-[#0a0a0f]">
        <canvas ref={canvasRef} width={2400} height={1600} className="w-full h-full block"
          style={{ cursor: tool === "eraser" ? "cell" : "crosshair", touchAction: "none" }} />
      </div>
    </div>
  );
}

function ToolBtn({ active, onClick, title, children }: { active?: boolean; onClick: () => void; title: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} title={title}
      className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-150 ${active ? "bg-primary text-primary-foreground shadow-md shadow-primary/30" : "text-muted-foreground/60 hover:bg-secondary hover:text-foreground"}`}>
      {children}
    </button>
  );
}

// ─── NotesBody ───────────────────────────────────────────────────────────────────

function NotesBody({ sheet, onChange }: { sheet: Sheet; onChange: (s: Sheet) => void }) {
  const text = (sheet.content as string) ?? "";
  return (
    <textarea value={text}
      onChange={(e) => onChange({ ...sheet, content: e.target.value })}
      placeholder="Start writing …"
      className="w-full h-full resize-none bg-transparent p-8 text-sm text-foreground placeholder:text-muted-foreground/25 outline-none leading-relaxed"
    />
  );
}

// ─── SlidesBody ───────────────────────────────────────────────────────────────────

interface Slide { id: string; title: string; subtitle: string; }

function SlidesBody({ sheet, onChange }: { sheet: Sheet; onChange: (s: Sheet) => void }) {
  const slides: Slide[] = Array.isArray(sheet.content) && sheet.content.length > 0
    ? sheet.content
    : [{ id: "1", title: "", subtitle: "" }];
  const [activeIdx, setActiveIdx] = useState(0);

  const patch = (i: number, patchSlide: Partial<Slide>) => {
    const next = slides.map((s, idx) => (idx === i ? { ...s, ...patchSlide } : s));
    onChange({ ...sheet, content: next });
  };
  const add = () => {
    const next = [...slides, { id: Date.now().toString(), title: "", subtitle: "" }];
    onChange({ ...sheet, content: next });
    setActiveIdx(next.length - 1);
  };
  const active = slides[activeIdx] ?? slides[0];

  return (
    <div className="flex flex-1 overflow-hidden">
      <div className="w-[72px] border-r border-border/20 flex flex-col items-center gap-3 py-3 overflow-y-auto bg-secondary/5 flex-shrink-0">
        {slides.map((slide, i) => (
          <button key={slide.id} onClick={() => setActiveIdx(i)} className="flex flex-col items-center gap-1">
            <div className={`w-[52px] h-[33px] bg-background rounded-sm border-2 overflow-hidden flex flex-col ${i === activeIdx ? "border-primary/70" : "border-border/30"}`}>
              {slide.title && (
                <div className="flex-1 flex items-center justify-center px-0.5">
                  <span className="text-[4px] text-muted-foreground/70 truncate w-full text-center leading-tight">{slide.title}</span>
                </div>
              )}
            </div>
            <span className="text-[9px] text-muted-foreground/50">{i + 1}</span>
          </button>
        ))}
        <button onClick={add} className="text-[10px] text-muted-foreground/40 hover:text-muted-foreground mt-1">+ Add</button>
      </div>
      <div className="flex-1 flex items-center justify-center overflow-auto p-10">
        <div className="w-full max-w-3xl aspect-[16/9] bg-background shadow-md shadow-black/20 rounded flex flex-col border border-border/40">
          <div className="flex-[2] flex items-center justify-center px-14 border-b border-border/20">
            <input value={active.title} onChange={(e) => patch(activeIdx, { title: e.target.value })} placeholder="Click to add title"
              className="w-full text-center text-2xl text-foreground bg-transparent outline-none placeholder:text-muted-foreground/25 font-light" />
          </div>
          <div className="flex-[1] flex items-center justify-center px-14">
            <input value={active.subtitle} onChange={(e) => patch(activeIdx, { subtitle: e.target.value })} placeholder="Click to add subtitle"
              className="w-full text-center text-sm text-muted-foreground bg-transparent outline-none placeholder:text-muted-foreground/25" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── SpreadsheetBody ────────────────────────────────────────────────────────────

function SpreadsheetBody({ sheet, onChange }: { sheet: Sheet; onChange: (s: Sheet) => void }) {
  const cells: Record<string, string> = (sheet.content as Record<string, string>) ?? {};
  const update = (key: string, val: string) => {
    onChange({ ...sheet, content: { ...cells, [key]: val } });
  };
  return (
    <div className="flex-1 overflow-auto">
      <table className="border-collapse text-xs select-none">
        <thead className="sticky top-0 z-10">
          <tr><th className="w-9 bg-secondary/60 border border-border/30" />
            {COLS.map((col) => (
              <th key={col} className="w-28 h-6 bg-secondary/60 border border-border/30 font-normal text-center text-muted-foreground/70">{col}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row}>
              <td className="sticky left-0 bg-secondary/40 border border-border/30 text-center text-muted-foreground/50 w-9 select-none">{row}</td>
              {COLS.map((col) => {
                const key = `${col}${row}`;
                return (
                  <td key={key} className="border border-border/20 p-0">
                    <input value={cells[key] ?? ""} onChange={(e) => update(key, e.target.value)}
                      className="w-28 h-6 px-1.5 bg-transparent outline-none focus:bg-primary/5 focus:ring-1 focus:ring-primary/30 font-mono text-foreground text-xs" />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Main ────────────────────────────────────────────────────────────────────

const TYPE_OPTS: { id: SheetType; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "notes",       label: "Notes",       Icon: FileText },
  { id: "slides",      label: "Slides",      Icon: Monitor  },
  { id: "spreadsheet", label: "Spreadsheet", Icon: Table2   },
  { id: "drawing",     label: "Drawing",     Icon: Pencil   },
];

export function ModuleSheet() {
  const [sheets, setSheets] = useState<Sheet[]>(() => {
    const s = load<Sheet[] | null>(SHEET_KEY, null);
    if (Array.isArray(s) && s.length > 0) return s;
    const base: Sheet = { id: "default", moduleId: null, name: "Recents", type: "notes", content: "", createdAt: Date.now() };
    return [base];
  });
  const [activeId, setActiveId] = useState<string>(() => load(ACTIVE_SHEET_KEY, "default"));
  const [addOpen, setAddOpen]   = useState(false);

  const activeSheet = useMemo(() => sheets.find((s) => s.id === activeId) ?? sheets[0], [sheets, activeId]);

  const upsert = (sheet: Sheet) => {
    const next = sheets.some((s) => s.id === sheet.id)
      ? sheets.map((s) => (s.id === sheet.id ? sheet : s))
      : [...sheets, sheet];
    setSheets(next);
    saveSheets(next);
  };

  const createSheet = (moduleId: string | null) => {
    const cat = MODULE_CATALOG.find((m) => m.id === moduleId);
    const id = Date.now().toString();
    const type = activeSheet.type;
    const content = type === "slides" ? [{ id: "1", title: "", subtitle: "" }]
      : type === "spreadsheet" ? {}
      : "";
    const newSheet: Sheet = {
      id, moduleId,
      name: moduleId ? (cat?.label ?? moduleId) : "Recents",
      type, content, createdAt: Date.now(),
    };
    const next = [...sheets, newSheet];
    setSheets(next);
    saveSheets(next);
    setActiveId(id);
    saveActive(id);
    setAddOpen(false);
  };

  return (
    <div className="flex flex-col h-[100dvh]">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-3 flex-shrink-0 gap-4">
        {/* Type capsule */}
        <div className="flex items-center bg-background/85 backdrop-blur-2xl border border-white/[0.06] rounded-full px-1.5 py-1 shadow-[0_4px_24px_rgba(0,0,0,0.4),0_0_0_1px_rgba(255,255,255,0.03)]">
          {TYPE_OPTS.map(({ id, label, Icon }) => (
            <button key={id} onClick={() => { upsert({ ...activeSheet, type: id }); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-150 ${activeSheet.type === id ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30" : "text-muted-foreground/50 hover:text-foreground"}`}>
              <Icon className="w-3.5 h-3.5" />{label}
            </button>
          ))}
        </div>

        {/* Sheet capsule + floating + */}
        <div className="relative flex items-center gap-2">
          <div className="flex items-center bg-background/85 backdrop-blur-2xl border border-white/[0.06] rounded-full px-1.5 py-1 shadow-[0_4px_24px_rgba(0,0,0,0.4),0_0_0_1px_rgba(255,255,255,0.03)] max-w-[260px] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {sheets.map((sheet) => (
              <button key={sheet.id} onClick={() => { setActiveId(sheet.id); saveActive(sheet.id); }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-150 whitespace-nowrap flex-shrink-0 ${activeId === sheet.id ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30" : "text-muted-foreground/50 hover:text-foreground"}`}>
                {sheet.moduleId === null ? <span className="text-[10px] leading-none">📋</span> : null}
                {sheet.name}
              </button>
            ))}
          </div>
          <div className="relative">
            <button onClick={() => setAddOpen((o) => !o)}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 border ${addOpen ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/30" : "bg-background/85 text-muted-foreground/50 border-white/[0.06] hover:text-foreground shadow-[0_4px_24px_rgba(0,0,0,0.4)]"}`}>
              {addOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            </button>
            {addOpen && (
              <div className="absolute top-0 right-full mr-2 w-44 bg-background/95 backdrop-blur-xl border border-border/60 rounded-2xl shadow-2xl shadow-black/50 p-2 z-50">
                <div className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60 px-2 pt-1 pb-1.5">New sheet for</div>
                <div className="flex flex-col gap-0.5">
                  <button onClick={() => createSheet(null)}
                    className="flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-xs text-foreground hover:bg-secondary/60 transition-colors text-left">
                    <span className="text-[10px]">📋</span> Recents
                  </button>
                  <div className="border-t border-border/30 my-0.5" />
                  {MODULE_CATALOG.map((mod) => (
                    <button key={mod.id} disabled={mod.comingSoon}
                      onClick={() => !mod.comingSoon && createSheet(mod.id)}
                      className={`flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-xs transition-colors text-left ${mod.comingSoon ? "text-muted-foreground/20 cursor-not-allowed" : "text-foreground hover:bg-secondary/60"}`}>
                      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${mod.comingSoon ? "bg-muted-foreground/10" : "bg-primary/60"}`} />
                      {mod.label}
                      {mod.comingSoon && <span className="ml-auto text-[9px] text-muted-foreground/20 uppercase">Soon</span>}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-hidden">
        {activeSheet.type === "notes"       && <NotesBody       sheet={activeSheet} onChange={upsert} />}
        {activeSheet.type === "slides"      && <SlidesBody      sheet={activeSheet} onChange={upsert} />}
        {activeSheet.type === "spreadsheet" && <SpreadsheetBody sheet={activeSheet} onChange={upsert} />}
        {activeSheet.type === "drawing"     && <DrawingBody     sheet={activeSheet} onChange={upsert} />}
      </div>
    </div>
  );
}
