import { useState, useMemo } from "react";
import { FileText, Monitor, Table2, Plus, X } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type SheetType = "notes" | "slides" | "spreadsheet";

interface Sheet {
  id:       string;
  moduleId: string | null;   // null = Recents
  name:     string;
  type:     SheetType;
  content:  unknown;
  createdAt: number;
}

const COLS = ["A","B","C","D","E","F","G","H","I","J","K","L"];
const ROWS = Array.from({ length: 30 }, (_, i) => i + 1);

// ─── Storage ────────────────────────────────────────────────────────────────────

const SHEET_KEY = "petra-sheets-v1";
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

// ─── Views ────────────────────────────────────────────────────────────────────

function NotesBody({ sheet, onChange }: { sheet: Sheet; onChange: (s: Sheet) => void }) {
  const text = (sheet.content as string) ?? "";
  return (
    <textarea
      value={text}
      onChange={(e) => onChange({ ...sheet, content: e.target.value })}
      placeholder="Start writing …"
      className="w-full h-full resize-none bg-transparent p-8 text-sm text-foreground placeholder:text-muted-foreground/25 outline-none leading-relaxed"
    />
  );
}

function SlidesBody({ sheet, onChange }: { sheet: Sheet; onChange: (s: Sheet) => void }) {
  interface Slide { id: string; title: string; subtitle: string; }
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
      {/* Thumbnails */}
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
      {/* Main canvas */}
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

function SpreadsheetBody({ sheet, onChange }: { sheet: Sheet; onChange: (s: Sheet) => void }) {
  const cells: Record<string, string> = (sheet.content as Record<string, string>) ?? {};
  const update = (key: string, val: string) => {
    onChange({ ...sheet, content: { ...cells, [key]: val } });
  };
  return (
    <div className="flex-1 overflow-auto">
      <table className="border-collapse text-xs select-none">
        <thead className="sticky top-0 z-10">
          <tr>
            <th className="w-9 bg-secondary/60 border border-border/30" />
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
    const newSheet: Sheet = {
      id,
      moduleId,
      name: moduleId ? (cat?.label ?? moduleId) : "Recents",
      type: activeSheet.type,            // inherit current type
      content: activeSheet.type === "slides" ? [{ id: "1", title: "", subtitle: "" }] : (activeSheet.type === "spreadsheet" ? {} : ""),
      createdAt: Date.now(),
    };
    const next = [...sheets, newSheet];
    setSheets(next);
    saveSheets(next);
    setActiveId(id);
    saveActive(id);
    setAddOpen(false);
  };

  // ── render ──
  return (
    <div className="flex flex-col h-[100dvh]">

      {/* ── Top bar ── */}
      <div className="flex items-center justify-between px-4 py-3 flex-shrink-0 gap-4">

        {/* Type capsule */}
        <div className="flex items-center bg-background/85 backdrop-blur-2xl border border-white/[0.06] rounded-full px-1.5 py-1 shadow-[0_4px_24px_rgba(0,0,0,0.4),0_0_0_1px_rgba(255,255,255,0.03)]">
          {TYPE_OPTS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => {
                const patched = { ...activeSheet, type: id };
                upsert(patched);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-150 ${
                activeSheet.type === id
                  ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30"
                  : "text-muted-foreground/50 hover:text-foreground"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Recents capsule + floating + */}
        <div className="relative flex items-center gap-2">

          {/* Sheet tabs */}
          <div className="flex items-center bg-background/85 backdrop-blur-2xl border border-white/[0.06] rounded-full px-1.5 py-1 shadow-[0_4px_24px_rgba(0,0,0,0.4),0_0_0_1px_rgba(255,255,255,0.03)] max-w-[260px] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {sheets.map((sheet) => (
              <button
                key={sheet.id}
                onClick={() => { setActiveId(sheet.id); saveActive(sheet.id); }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-150 whitespace-nowrap flex-shrink-0 ${
                  activeId === sheet.id
                    ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30"
                    : "text-muted-foreground/50 hover:text-foreground"
                }`}
              >
                {sheet.moduleId === null ? (
                  <span className="text-[10px] leading-none">📋</span>
                ) : null}
                {sheet.name}
              </button>
            ))}
          </div>

          {/* Floating + */}
          <div className="relative">
            <button
              onClick={() => setAddOpen((o) => !o)}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 border ${
                addOpen
                  ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/30"
                  : "bg-background/85 text-muted-foreground/50 border-white/[0.06] hover:text-foreground shadow-[0_4px_24px_rgba(0,0,0,0.4)]"
              }`}
            >
              {addOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            </button>

            {/* Add-menu panel — extends to the side */}
            {addOpen && (
              <div className="absolute top-0 right-full mr-2 w-44 bg-background/95 backdrop-blur-xl border border-border/60 rounded-2xl shadow-2xl shadow-black/50 p-2 z-50">
                <div className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60 px-2 pt-1 pb-1.5">New sheet for</div>
                <div className="flex flex-col gap-0.5">
                  <button
                    onClick={() => createSheet(null)}
                    className="flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-xs text-foreground hover:bg-secondary/60 transition-colors text-left"
                  >
                    <span className="text-[10px]">📋</span>
                    Recents
                  </button>
                  <div className="border-t border-border/30 my-0.5" />
                  {MODULE_CATALOG.map((mod) => (
                    <button
                      key={mod.id}
                      disabled={mod.comingSoon}
                      onClick={() => !mod.comingSoon && createSheet(mod.id)}
                      className={`flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-xs transition-colors text-left ${
                        mod.comingSoon
                          ? "text-muted-foreground/20 cursor-not-allowed"
                          : "text-foreground hover:bg-secondary/60"
                      }`}
                    >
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

      {/* ── Body ── */}
      <div className="flex-1 overflow-hidden">
        {activeSheet.type === "notes"       && <NotesBody       sheet={activeSheet} onChange={upsert} />}
        {activeSheet.type === "slides"      && <SlidesBody      sheet={activeSheet} onChange={upsert} />}
        {activeSheet.type === "spreadsheet" && <SpreadsheetBody sheet={activeSheet} onChange={upsert} />}
      </div>
    </div>
  );
}
