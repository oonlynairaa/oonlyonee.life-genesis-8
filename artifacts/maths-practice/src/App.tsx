import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Hash, BrainCircuit, Lightbulb, ScrollText, Compass, Landmark, Mic, Dumbbell, BarChart2, Wallet, Clock, Pencil, Settings, X } from "lucide-react";
import { RSVPProvider, useRSVP } from "@/contexts/RSVPContext";
import { logActivity } from "@/lib/activityLog";

// ─── Module Registry ──────────────────────────────────────────────────────────
import { MathsPractice } from "@/modules/Maths";
import { ModuleB }       from "@/modules/ModuleB";
import { ModuleC }       from "@/modules/ModuleC";
import { ModuleNews }     from "@/modules/ModuleNews";
import { ModuleGeo }      from "@/modules/ModuleGeo";
import { ModulePolitics }       from "@/modules/ModulePolitics";
import { ModuleTranscription }  from "@/modules/ModuleTranscription";
import { ModuleSkills }         from "@/modules/ModuleSkills";
import { ModuleSpider, SpiderIcon } from "@/modules/ModuleSpider";
import { ModuleExercise }      from "@/modules/ModuleExercise";
import { ModuleFinance }       from "@/modules/ModuleFinance";
import { ModuleHistory }       from "@/modules/ModuleHistory";
import { ModuleDrawing }       from "@/modules/ModuleDrawing";

const SKILLS_STORAGE_KEY = "petra-module-last-practiced";

type ModuleId =
  | "spider" | "maths" | "memory" | "logic" | "news"
  | "geography" | "politics" | "transcription" | "exercise"
  | "finance" | "history" | "drawing" | "skills";

const MODULES: {
  id: ModuleId;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  Component: React.ComponentType;
}[] = [
  { id: "spider",        label: "Brain Map",  Icon: SpiderIcon,   Component: ModuleSpider },
  { id: "maths",         label: "Maths",      Icon: Hash,         Component: MathsPractice },
  { id: "memory",        label: "Memory",     Icon: BrainCircuit, Component: ModuleB },
  { id: "logic",         label: "Logic",      Icon: Lightbulb,    Component: ModuleC },
  { id: "news",          label: "Patch",      Icon: ScrollText,   Component: ModuleNews },
  { id: "geography",     label: "Navigate",   Icon: Compass,      Component: ModuleGeo },
  { id: "politics",      label: "Politics",   Icon: Landmark,     Component: ModulePolitics },
  { id: "transcription", label: "Voice",      Icon: Mic,          Component: ModuleTranscription },
  { id: "exercise",      label: "Exercise",   Icon: Dumbbell,     Component: ModuleExercise },
  { id: "finance",       label: "Finance",    Icon: Wallet,       Component: ModuleFinance },
  { id: "history",       label: "History",    Icon: Clock,        Component: ModuleHistory },
  { id: "drawing",       label: "Drawing",    Icon: Pencil,       Component: ModuleDrawing },
  { id: "skills",        label: "Skills",     Icon: BarChart2,    Component: ModuleSkills },
];

const WPM_OPTIONS      = [80, 120, 160, 200, 250, 300, 350, 400];
const CHUNK_OPTIONS    = [1, 2, 3];
const DURATION_OPTIONS = [10, 20, 30, 45, 60, 90];

// ─── Settings Panel ───────────────────────────────────────────────────────────

function PillToggle({ value, onChange, disabled = false }: { value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      onClick={() => !disabled && onChange(!value)}
      className={`
        relative w-10 h-5 rounded-full transition-all duration-300 flex-shrink-0
        ${value && !disabled
          ? "bg-primary shadow-[0_0_8px_2px] shadow-primary/30"
          : "bg-secondary border border-border"
        }
        ${disabled ? "opacity-30 cursor-not-allowed" : ""}
      `}
    >
      <span className={`
        absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all duration-300
        ${value ? "left-[calc(100%-18px)]" : "left-0.5"}
      `} />
    </button>
  );
}

function SettingsPanel({ onClose }: { onClose: () => void }) {
  const {
    enabled, wpm, chunkSize, introEnabled, introDuration,
    setEnabled, setWpm, setChunkSize, setIntroEnabled, setIntroDuration,
  } = useRSVP();

  const glowClass = enabled
    ? "shadow-[0_0_10px_2px] shadow-primary/20 ring-1 ring-primary/25"
    : "";

  const rowClass = `
    flex items-center justify-between gap-4 py-2.5 px-3 rounded-lg
    transition-all duration-300 group
    opacity-40 hover:opacity-80
    ${enabled ? glowClass : ""}
  `;

  const selectClass = `
    bg-secondary border border-border rounded-md text-xs font-mono
    text-foreground px-2 py-1 outline-none cursor-pointer
    hover:border-primary/40 transition-colors duration-200
    ${enabled ? "opacity-100" : "opacity-40 pointer-events-none"}
  `;

  return (
    <motion.div
      initial={{ opacity: 0, x: -8, y: 4 }}
      animate={{ opacity: 1, x: 0,  y: 0 }}
      exit={{    opacity: 0, x: -8, y: 4 }}
      transition={{ duration: 0.18 }}
      className="absolute bottom-0 left-[calc(100%+8px)] w-64 bg-background border border-border rounded-2xl shadow-xl shadow-black/40 p-3 z-50"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Settings
        </span>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex flex-col gap-1">

        {/* ── RSVP Toggle ── */}
        <div className={rowClass}>
          <div className="flex flex-col gap-0.5">
            <span className={`text-xs font-semibold font-mono transition-colors duration-300 ${enabled ? "text-foreground" : "text-muted-foreground"}`}>
              RSVP
            </span>
            <span className="text-[10px] text-muted-foreground/60">
              {enabled ? "Rapid text display on" : "Display hints hidden"}
            </span>
          </div>
          <PillToggle value={enabled} onChange={setEnabled} />
        </div>

        {/* ── Speed ── */}
        <div className={rowClass}>
          <div className="flex flex-col gap-0.5">
            <span className={`text-xs font-semibold font-mono transition-colors duration-300 ${enabled ? "text-foreground" : "text-muted-foreground"}`}>
              Speed
            </span>
            <span className="text-[10px] text-muted-foreground/60">Words per minute</span>
          </div>
          <select
            value={wpm}
            onChange={(e) => setWpm(Number(e.target.value))}
            disabled={!enabled}
            className={selectClass}
            data-testid="select-wpm"
          >
            {WPM_OPTIONS.map((v) => (
              <option key={v} value={v}>{v} wpm</option>
            ))}
          </select>
        </div>

        {/* ── Chunk size ── */}
        <div className={rowClass}>
          <div className="flex flex-col gap-0.5">
            <span className={`text-xs font-semibold font-mono transition-colors duration-300 ${enabled ? "text-foreground" : "text-muted-foreground"}`}>
              Display
            </span>
            <span className="text-[10px] text-muted-foreground/60">Words shown at once</span>
          </div>
          <select
            value={chunkSize}
            onChange={(e) => setChunkSize(Number(e.target.value))}
            disabled={!enabled}
            className={selectClass}
            data-testid="select-chunk"
          >
            {CHUNK_OPTIONS.map((v) => (
              <option key={v} value={v}>{v} {v === 1 ? "word" : "words"}</option>
            ))}
          </select>
        </div>

        {/* ── Divider ── */}
        <div className="border-t border-border/40 my-0.5" />

        {/* ── Intro typewriter toggle ── */}
        <div className={`
          flex items-center justify-between gap-4 py-2.5 px-3 rounded-lg
          transition-all duration-300 opacity-40 hover:opacity-80
          ${enabled && introEnabled ? "shadow-[0_0_10px_2px] shadow-primary/20 ring-1 ring-primary/25" : ""}
        `}>
          <div className="flex flex-col gap-0.5">
            <span className={`text-xs font-semibold font-mono transition-colors duration-300 ${enabled && introEnabled ? "text-foreground" : "text-muted-foreground"}`}>
              Intro
            </span>
            <span className="text-[10px] text-muted-foreground/60">
              {introEnabled ? "Typewriter before flash" : "Jump straight to flash"}
            </span>
          </div>
          <PillToggle value={introEnabled} onChange={setIntroEnabled} disabled={!enabled} />
        </div>

        {/* ── Intro duration ── */}
        <div className={`
          flex items-center justify-between gap-4 py-2.5 px-3 rounded-lg
          transition-all duration-300 opacity-40 hover:opacity-80
          ${enabled && introEnabled ? "shadow-[0_0_10px_2px] shadow-primary/20 ring-1 ring-primary/25" : ""}
        `}>
          <div className="flex flex-col gap-0.5">
            <span className={`text-xs font-semibold font-mono transition-colors duration-300 ${enabled && introEnabled ? "text-foreground" : "text-muted-foreground"}`}>
              Duration
            </span>
            <span className="text-[10px] text-muted-foreground/60">Typewriter display time</span>
          </div>
          <select
            value={introDuration}
            onChange={(e) => setIntroDuration(Number(e.target.value))}
            disabled={!enabled || !introEnabled}
            className={`
              bg-secondary border border-border rounded-md text-xs font-mono
              text-foreground px-2 py-1 outline-none cursor-pointer
              hover:border-primary/40 transition-colors duration-200
              ${enabled && introEnabled ? "opacity-100" : "opacity-40 pointer-events-none"}
            `}
          >
            {DURATION_OPTIONS.map((v) => (
              <option key={v} value={v}>{v}s</option>
            ))}
          </select>
        </div>

      </div>
    </motion.div>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

function Sidebar({ activeId, setActiveId }: {
  activeId: ModuleId;
  setActiveId: (id: ModuleId) => void;
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { enabled } = useRSVP();

  return (
    <nav
      className="relative w-14 flex-shrink-0 flex flex-col items-center pt-6 pb-4 border-r border-border bg-secondary/20"
      aria-label="Module navigation"
    >
      {/* Module buttons */}
      <div className="flex flex-col items-center gap-1 flex-1">
        {MODULES.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setActiveId(id)}
            data-testid={`nav-${id}`}
            title={label}
            className={`
              w-10 h-10 rounded-xl flex items-center justify-center
              transition-all duration-200
              ${activeId === id
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }
            `}
          >
            <Icon className="w-4 h-4" />
          </button>
        ))}
      </div>

      {/* Settings button — relative container for the panel */}
      <div className="relative">
        <AnimatePresence>
          {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}
        </AnimatePresence>

        <button
          onClick={() => setSettingsOpen((o) => !o)}
          data-testid="btn-settings"
          title="Settings"
          className={`
            w-10 h-10 rounded-xl flex items-center justify-center
            transition-all duration-300
            opacity-40 hover:opacity-80
            ${settingsOpen || enabled
              ? "text-primary shadow-[0_0_10px_2px] shadow-primary/15 ring-1 ring-primary/20 opacity-70"
              : "text-muted-foreground"
            }
          `}
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </nav>
  );
}

// ─── App Shell ────────────────────────────────────────────────────────────────

const queryClient = new QueryClient();

function AppInner() {
  const [activeId, setActiveId] = useState<ModuleId>("maths");
  const active = MODULES.find((m) => m.id === activeId)!;

  // Record initial module visit on mount
  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem(SKILLS_STORAGE_KEY) ?? "{}") as Record<string, number>;
    if (!stored["maths"]) {
      stored["maths"] = Date.now();
      localStorage.setItem(SKILLS_STORAGE_KEY, JSON.stringify(stored));
    }
  }, []);

  const handleSetActiveId = (id: ModuleId) => {
    const noTrack = new Set<ModuleId>(["skills", "history", "spider"]);
    // Update last-practiced timestamp for skill-tracking modules
    if (!noTrack.has(id)) {
      const stored = JSON.parse(localStorage.getItem(SKILLS_STORAGE_KEY) ?? "{}") as Record<string, number>;
      stored[id] = Date.now();
      localStorage.setItem(SKILLS_STORAGE_KEY, JSON.stringify(stored));
    }
    // Append to unified activity log
    const label = MODULES.find((m) => m.id === id)?.label ?? id;
    logActivity({ type: "visit", moduleId: id, label: `Opened ${label}` });
    setActiveId(id);
  };

  return (
    <div className="flex h-[100dvh] bg-background overflow-hidden">
      <Sidebar activeId={activeId} setActiveId={handleSetActiveId} />
      <main className="flex-1 overflow-y-auto">
        <active.Component />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <RSVPProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AppInner />
        </TooltipProvider>
      </QueryClientProvider>
    </RSVPProvider>
  );
}
