import { useState } from "react";
import { FileText, Monitor, Table2 } from "lucide-react";

// ─── Types & Constants ────────────────────────────────────────────────────────

type Mode = "notes" | "slides" | "spreadsheet";

const NOTE_CATEGORIES = [
  { key: "recents",  label: "Recents"  },
  { key: "maths",    label: "Maths"    },
  { key: "memory",   label: "Memory"   },
  { key: "logic",    label: "Logic"    },
  { key: "news",     label: "Patch"    },
  { key: "geo",      label: "Navigate" },
  { key: "politics", label: "Politics" },
  { key: "voice",    label: "Voice"    },
  { key: "exercise", label: "Exercise" },
  { key: "finance",  label: "Finance"  },
  { key: "drawing",  label: "Drawing"  },
];

const COLS = ["A","B","C","D","E","F","G","H","I","J","K","L"];
const ROWS = Array.from({ length: 30 }, (_, i) => i + 1);

// ─── Storage helpers ──────────────────────────────────────────────────────────

function load<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback; }
  catch { return fallback; }
}

// ─── Notes ───────────────────────────────────────────────────────────────────

function NotesView() {
  const [notes, setNotes] = useState<Record<string, string>>(() => load("petra-sheet-notes", {}));
  const [active, setActive] = useState("recents");

  const update = (text: string) => {
    const next = { ...notes, [active]: text };
    setNotes(next);
    localStorage.setItem("petra-sheet-notes", JSON.stringify(next));
  };

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* Category sidebar */}
      <div className="w-32 border-r border-border/20 py-2 overflow-y-auto flex-shrink-0 bg-secondary/5">
        {NOTE_CATEGORIES.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActive(key)}
            className={`w-full text-left px-3 py-1.5 text-xs transition-colors ${
              active === key
                ? "bg-secondary/70 text-foreground font-medium"
                : "text-muted-foreground/60 hover:text-foreground hover:bg-secondary/30"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Text editor */}
      <textarea
        value={notes[active] ?? ""}
        onChange={(e) => update(e.target.value)}
        placeholder={active === "recents" ? "Start writing — unsaved notes live here." : `Notes for ${NOTE_CATEGORIES.find(c => c.key === active)?.label ?? active}…`}
        className="flex-1 resize-none bg-transparent p-8 text-sm text-foreground placeholder:text-muted-foreground/25 outline-none leading-relaxed"
      />
    </div>
  );
}

// ─── Slides ───────────────────────────────────────────────────────────────────

interface Slide { id: string; title: string; subtitle: string; }

const DEFAULT_SLIDES: Slide[] = [{ id: "1", title: "", subtitle: "" }];

function SlidesView() {
  const [slides, setSlides] = useState<Slide[]>(() => {
    const s = load<Slide[] | null>("petra-sheet-slides", null);
    return Array.isArray(s) && s.length > 0 ? s : DEFAULT_SLIDES;
  });
  const [activeIdx, setActiveIdx] = useState(0);

  const save = (next: Slide[]) => {
    setSlides(next);
    localStorage.setItem("petra-sheet-slides", JSON.stringify(next));
  };

  const patchActive = (patch: Partial<Slide>) =>
    save(slides.map((s, i) => (i === activeIdx ? { ...s, ...patch } : s)));

  const addSlide = () => {
    const next = [...slides, { id: Date.now().toString(), title: "", subtitle: "" }];
    save(next);
    setActiveIdx(next.length - 1);
  };

  const active = slides[activeIdx] ?? slides[0];

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* Thumbnail strip */}
      <div className="w-[72px] border-r border-border/20 flex flex-col items-center gap-3 py-3 overflow-y-auto bg-secondary/5 flex-shrink-0">
        {slides.map((slide, i) => (
          <button
            key={slide.id}
            onClick={() => setActiveIdx(i)}
            className="flex flex-col items-center gap-1"
          >
            <div
              className={`w-[52px] h-[33px] bg-background rounded-sm border-2 overflow-hidden flex flex-col ${
                i === activeIdx ? "border-primary/70" : "border-border/30"
              }`}
            >
              {slide.title && (
                <div className="flex-1 flex items-center justify-center px-0.5">
                  <span className="text-[4px] text-muted-foreground/70 truncate w-full text-center leading-tight">
                    {slide.title}
                  </span>
                </div>
              )}
            </div>
            <span className="text-[9px] text-muted-foreground/50">{i + 1}</span>
          </button>
        ))}
        <button
          onClick={addSlide}
          className="text-[10px] text-muted-foreground/40 hover:text-muted-foreground mt-1"
        >
          + Add
        </button>
      </div>

      {/* Main slide canvas */}
      <div className="flex-1 flex items-center justify-center overflow-auto p-10">
        <div className="w-full max-w-3xl aspect-[16/9] bg-background shadow-md shadow-black/20 rounded flex flex-col border border-border/40">
          {/* Title zone */}
          <div className="flex-[2] flex items-center justify-center px-14 border-b border-border/20">
            <input
              value={active.title}
              onChange={(e) => patchActive({ title: e.target.value })}
              placeholder="Click to add title"
              className="w-full text-center text-2xl text-foreground bg-transparent outline-none placeholder:text-muted-foreground/25 font-light"
            />
          </div>
          {/* Subtitle zone */}
          <div className="flex-[1] flex items-center justify-center px-14">
            <input
              value={active.subtitle}
              onChange={(e) => patchActive({ subtitle: e.target.value })}
              placeholder="Click to add subtitle"
              className="w-full text-center text-sm text-muted-foreground bg-transparent outline-none placeholder:text-muted-foreground/25"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Spreadsheet ─────────────────────────────────────────────────────────────

function SpreadsheetView() {
  const [cells, setCells] = useState<Record<string, string>>(() => load("petra-sheet-cells", {}));

  const update = (key: string, val: string) => {
    const next = { ...cells, [key]: val };
    setCells(next);
    localStorage.setItem("petra-sheet-cells", JSON.stringify(next));
  };

  return (
    <div className="flex-1 overflow-auto">
      <table className="border-collapse text-xs select-none">
        <thead className="sticky top-0 z-10">
          <tr>
            <th className="w-9 bg-secondary/60 border border-border/30" />
            {COLS.map((col) => (
              <th
                key={col}
                className="w-28 h-6 bg-secondary/60 border border-border/30 font-normal text-center text-muted-foreground/70"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row}>
              <td className="sticky left-0 bg-secondary/40 border border-border/30 text-center text-muted-foreground/50 w-9 select-none">
                {row}
              </td>
              {COLS.map((col) => {
                const key = `${col}${row}`;
                return (
                  <td key={key} className="border border-border/20 p-0">
                    <input
                      value={cells[key] ?? ""}
                      onChange={(e) => update(key, e.target.value)}
                      className="w-28 h-6 px-1.5 bg-transparent outline-none focus:bg-primary/5 focus:ring-1 focus:ring-primary/30 font-mono text-foreground text-xs"
                    />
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

// ─── Main export ──────────────────────────────────────────────────────────────

const MODES: { id: Mode; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "notes",       label: "Notes",       Icon: FileText },
  { id: "slides",      label: "Slides",      Icon: Monitor  },
  { id: "spreadsheet", label: "Spreadsheet", Icon: Table2   },
];

export function ModuleSheet() {
  const [mode, setMode] = useState<Mode>("notes");

  return (
    <div className="flex flex-col h-[100dvh]">
      {/* Mode tab bar */}
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border/20 flex-shrink-0">
        <div className="flex items-center gap-0.5 bg-secondary/50 rounded-lg p-0.5">
          {MODES.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setMode(id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${
                mode === id
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground/60 hover:text-foreground"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {mode === "notes"       && <NotesView />}
      {mode === "slides"      && <SlidesView />}
      {mode === "spreadsheet" && <SpreadsheetView />}
    </div>
  );
}
