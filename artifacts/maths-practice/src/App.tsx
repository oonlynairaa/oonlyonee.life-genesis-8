import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  Hash, BrainCircuit, Lightbulb, ScrollText, Compass,
  Landmark, Mic, Dumbbell, BarChart2, Wallet, Clock,
  Pencil, Globe, Layers, Settings, X,
} from "lucide-react";
import { RSVPProvider, useRSVP } from "@/contexts/RSVPContext";
import { logActivity } from "@/lib/activityLog";

// ─── Module Registry ──────────────────────────────────────────────────────────
import { MathsPractice }          from "@/modules/Maths";
import { ModuleB }                from "@/modules/ModuleB";
import { ModuleC }                from "@/modules/ModuleC";
import { ModuleNews }             from "@/modules/ModuleNews";
import { ModuleGeo }              from "@/modules/ModuleGeo";
import { ModulePolitics }         from "@/modules/ModulePolitics";
import { ModuleTranscription }    from "@/modules/ModuleTranscription";
import { ModuleSkills }           from "@/modules/ModuleSkills";
import { ModuleSpider, SpiderIcon } from "@/modules/ModuleSpider";
import { ModuleExercise }         from "@/modules/ModuleExercise";
import { ModuleFinance }          from "@/modules/ModuleFinance";
import { ModuleHistory }          from "@/modules/ModuleHistory";
import { ModuleWorldHistory }     from "@/modules/ModuleWorldHistory";
import { ModuleDrawing }          from "@/modules/ModuleDrawing";
import { ModuleSheet }           from "@/modules/ModuleSheet";

// ─── Types ────────────────────────────────────────────────────────────────────

const SKILLS_STORAGE_KEY = "petra-module-last-practiced";

type ModuleId =
  | "spider" | "maths" | "memory" | "logic" | "news"
  | "geography" | "politics" | "transcription" | "exercise"
  | "finance" | "history" | "worldhistory" | "drawing" | "sheet" | "skills";

export type NavPosition = "bottom" | "top" | "left" | "right";
export type ModuleOrder = "default" | "recent";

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
  { id: "history",       label: "Activity Log", Icon: Clock,        Component: ModuleHistory },
  { id: "worldhistory",  label: "History",      Icon: Globe,        Component: ModuleWorldHistory },
  { id: "drawing",       label: "Drawing",      Icon: Pencil,       Component: ModuleDrawing },
  { id: "sheet",         label: "Sheet",        Icon: Layers,       Component: ModuleSheet },
  { id: "skills",        label: "Skills",       Icon: BarChart2,    Component: ModuleSkills },
];

const WPM_OPTIONS      = [80, 120, 160, 200, 250, 300, 350, 400];
const CHUNK_OPTIONS    = [1, 2, 3];
const DURATION_OPTIONS = [10, 20, 30, 45, 60, 90];

// ─── localStorage helpers ─────────────────────────────────────────────────────

function loadLS<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback; }
  catch { return fallback; }
}

// ─── PillToggle ───────────────────────────────────────────────────────────────

function PillToggle({
  value, onChange, disabled = false,
}: { value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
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

// ─── SettingsPanel ────────────────────────────────────────────────────────────

function SettingsPanel({
  onClose,
  navPosition,  setNavPosition,
  moduleOrder,  setModuleOrder,
}: {
  onClose:       () => void;
  navPosition:   NavPosition;
  setNavPosition:(p: NavPosition) => void;
  moduleOrder:   ModuleOrder;
  setModuleOrder:(o: ModuleOrder) => void;
}) {
  const {
    enabled, wpm, chunkSize, introEnabled, introDuration,
    setEnabled, setWpm, setChunkSize, setIntroEnabled, setIntroDuration,
  } = useRSVP();

  // Panel opens away from the capsule edge
  const origin: Record<NavPosition, { initial: object; className: string }> = {
    bottom: { initial: { opacity: 0, y: 8  }, className: "bottom-full mb-3" },
    top:    { initial: { opacity: 0, y: -8 }, className: "top-full mt-3"    },
    left:   { initial: { opacity: 0, x: -8 }, className: "left-full ml-3"  },
    right:  { initial: { opacity: 0, x: 8  }, className: "right-full mr-3" },
  };
  const { initial, className: posClass } = origin[navPosition];

  const glowClass = enabled
    ? "shadow-[0_0_10px_2px] shadow-primary/20 ring-1 ring-primary/25" : "";

  const rowClass = `
    flex items-center justify-between gap-4 py-2.5 px-3 rounded-lg
    transition-all duration-300 opacity-40 hover:opacity-80
    ${enabled ? glowClass : ""}
  `;

  const selectClass = `
    bg-secondary border border-border rounded-md text-xs font-mono
    text-foreground px-2 py-1 outline-none cursor-pointer
    hover:border-primary/40 transition-colors duration-200
    ${enabled ? "opacity-100" : "opacity-40 pointer-events-none"}
  `;

  // Segment control helper
  const SegOpt = ({
    value, current, onSet, label,
  }: { value: string; current: string; onSet: (v: string) => void; label: string }) => (
    <button
      onClick={() => onSet(value)}
      className={`
        flex-1 py-1 text-[10px] font-mono rounded-md transition-all duration-150
        ${current === value
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
        }
      `}
    >
      {label}
    </button>
  );

  return (
    <motion.div
      initial={initial}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={initial}
      transition={{ duration: 0.16 }}
      className={`absolute ${posClass} w-72 bg-background/95 backdrop-blur-xl border border-border/60 rounded-2xl shadow-2xl shadow-black/50 p-3 z-[60]`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3 px-1">
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Settings</span>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex flex-col gap-1">

        {/* ── Nav Position ── */}
        <div className="flex flex-col gap-2 py-2.5 px-3 rounded-lg opacity-60 hover:opacity-90 transition-opacity">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold font-mono text-muted-foreground">Nav position</span>
          </div>
          <div className="grid grid-cols-4 gap-1 bg-secondary/50 rounded-lg p-1">
            {(["bottom", "top", "left", "right"] as NavPosition[]).map((p) => (
              <SegOpt key={p} value={p} current={navPosition} onSet={(v) => setNavPosition(v as NavPosition)} label={p} />
            ))}
          </div>
        </div>

        {/* ── Module Order ── */}
        <div className="flex flex-col gap-2 py-2.5 px-3 rounded-lg opacity-60 hover:opacity-90 transition-opacity">
          <span className="text-xs font-semibold font-mono text-muted-foreground">Module order</span>
          <div className="flex gap-1 bg-secondary/50 rounded-lg p-1">
            <SegOpt value="default" current={moduleOrder} onSet={(v) => setModuleOrder(v as ModuleOrder)} label="Default" />
            <SegOpt value="recent"  current={moduleOrder} onSet={(v) => setModuleOrder(v as ModuleOrder)} label="Recently used" />
          </div>
        </div>

        <div className="border-t border-border/40 my-1" />

        {/* ── RSVP Toggle ── */}
        <div className={rowClass}>
          <div className="flex flex-col gap-0.5">
            <span className={`text-xs font-semibold font-mono ${enabled ? "text-foreground" : "text-muted-foreground"}`}>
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
            <span className={`text-xs font-semibold font-mono ${enabled ? "text-foreground" : "text-muted-foreground"}`}>Speed</span>
            <span className="text-[10px] text-muted-foreground/60">Words per minute</span>
          </div>
          <select value={wpm} onChange={(e) => setWpm(Number(e.target.value))} disabled={!enabled} className={selectClass} data-testid="select-wpm">
            {WPM_OPTIONS.map((v) => <option key={v} value={v}>{v} wpm</option>)}
          </select>
        </div>

        {/* ── Chunk ── */}
        <div className={rowClass}>
          <div className="flex flex-col gap-0.5">
            <span className={`text-xs font-semibold font-mono ${enabled ? "text-foreground" : "text-muted-foreground"}`}>Display</span>
            <span className="text-[10px] text-muted-foreground/60">Words shown at once</span>
          </div>
          <select value={chunkSize} onChange={(e) => setChunkSize(Number(e.target.value))} disabled={!enabled} className={selectClass} data-testid="select-chunk">
            {CHUNK_OPTIONS.map((v) => <option key={v} value={v}>{v} {v === 1 ? "word" : "words"}</option>)}
          </select>
        </div>

        <div className="border-t border-border/40 my-0.5" />

        {/* ── Intro toggle ── */}
        <div className={`
          flex items-center justify-between gap-4 py-2.5 px-3 rounded-lg
          transition-all duration-300 opacity-40 hover:opacity-80
          ${enabled && introEnabled ? "shadow-[0_0_10px_2px] shadow-primary/20 ring-1 ring-primary/25" : ""}
        `}>
          <div className="flex flex-col gap-0.5">
            <span className={`text-xs font-semibold font-mono ${enabled && introEnabled ? "text-foreground" : "text-muted-foreground"}`}>Intro</span>
            <span className="text-[10px] text-muted-foreground/60">{introEnabled ? "Typewriter before flash" : "Jump straight to flash"}</span>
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
            <span className={`text-xs font-semibold font-mono ${enabled && introEnabled ? "text-foreground" : "text-muted-foreground"}`}>Duration</span>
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
            {DURATION_OPTIONS.map((v) => <option key={v} value={v}>{v}s</option>)}
          </select>
        </div>

      </div>
    </motion.div>
  );
}

// ─── NavCapsule ───────────────────────────────────────────────────────────────

function NavCapsule({
  activeId, setActiveId,
  navPosition, setNavPosition,
  moduleOrder, setModuleOrder,
  sortedModules,
}: {
  activeId:       ModuleId;
  setActiveId:    (id: ModuleId) => void;
  navPosition:    NavPosition;
  setNavPosition: (p: NavPosition) => void;
  moduleOrder:    ModuleOrder;
  setModuleOrder: (o: ModuleOrder) => void;
  sortedModules:  typeof MODULES;
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { enabled } = useRSVP();

  const isHorizontal = navPosition === "bottom" || navPosition === "top";

  // Capsule position classes
  const posClass: Record<NavPosition, string> = {
    bottom: "bottom-4 left-1/2 -translate-x-1/2",
    top:    "top-4    left-1/2 -translate-x-1/2",
    left:   "left-4   top-1/2  -translate-y-1/2",
    right:  "right-4  top-1/2  -translate-y-1/2",
  };

  // Size constraints to prevent overflow off screen
  const sizeClass = isHorizontal
    ? "max-w-[calc(100vw-2rem)] overflow-x-auto"
    : "max-h-[calc(100dvh-4rem)] overflow-y-auto";

  const flexDir = isHorizontal ? "flex-row" : "flex-col";
  const padding  = isHorizontal ? "px-3 py-2"  : "py-3 px-2";
  const divider  = isHorizontal
    ? "w-px h-5 bg-border/40 flex-shrink-0"
    : "h-px w-5 bg-border/40 flex-shrink-0";

  const btnBase = `
    w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0
    transition-all duration-200
  `;

  return (
    <div className={`fixed z-50 ${posClass[navPosition]}`}>
      {/*
        Outer wrapper is `relative` so the settings panel can escape
        the overflow-clipped scroll area below.
      */}
      <div className="relative">
        <AnimatePresence>
          {settingsOpen && (
            <SettingsPanel
              onClose={() => setSettingsOpen(false)}
              navPosition={navPosition} setNavPosition={setNavPosition}
              moduleOrder={moduleOrder} setModuleOrder={setModuleOrder}
            />
          )}
        </AnimatePresence>

        <div className={`flex ${flexDir} items-center gap-1 ${padding} bg-background/85 backdrop-blur-2xl border border-white/[0.06] rounded-full shadow-[0_8px_40px_rgba(0,0,0,0.55),0_0_0_1px_rgba(255,255,255,0.03)]`}>
          {/* Scrollable icons — overflow isolated to this inner div only */}
          <div className={`flex ${flexDir} items-center gap-1 ${sizeClass} [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}>
            {sortedModules.map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => setActiveId(id)}
                data-testid={`nav-${id}`}
                title={label}
                className={`${btnBase} ${activeId === id ? "bg-primary text-primary-foreground shadow-md shadow-primary/40" : "text-muted-foreground/50 hover:bg-white/[0.07] hover:text-foreground"}`}
              >
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>

          <div className={divider} />

          <button
            onClick={() => setSettingsOpen((o) => !o)}
            data-testid="btn-settings"
            title="Settings"
            className={`${btnBase} transition-all duration-300 ${settingsOpen || enabled ? "text-primary opacity-80 shadow-[0_0_10px_2px] shadow-primary/20 ring-1 ring-primary/25" : "text-muted-foreground/40 hover:bg-white/[0.07] hover:text-muted-foreground/80"}`}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── App Shell ────────────────────────────────────────────────────────────────

const queryClient = new QueryClient();

function AppInner() {
  const [activeId,     setActiveId]     = useState<ModuleId>("maths");
  const [navPosition,  setNavPosition]  = useState<NavPosition>(() => loadLS("petra-nav-position", "bottom"));
  const [moduleOrder,  setModuleOrder]  = useState<ModuleOrder>(() => loadLS("petra-module-order", "default"));

  const active = MODULES.find((m) => m.id === activeId)!;

  // Persist settings
  const handleSetNavPosition = (p: NavPosition) => {
    setNavPosition(p);
    localStorage.setItem("petra-nav-position", JSON.stringify(p));
  };
  const handleSetModuleOrder = (o: ModuleOrder) => {
    setModuleOrder(o);
    localStorage.setItem("petra-module-order", JSON.stringify(o));
  };

  // Sorted modules — re-computed when order or active module changes
  const sortedModules = useMemo(() => {
    if (moduleOrder === "default") return MODULES;
    const ts = JSON.parse(localStorage.getItem(SKILLS_STORAGE_KEY) ?? "{}") as Record<string, number>;
    return [...MODULES].sort((a, b) => (ts[b.id] ?? 0) - (ts[a.id] ?? 0));
  }, [moduleOrder, activeId]);

  // Record initial maths visit
  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem(SKILLS_STORAGE_KEY) ?? "{}") as Record<string, number>;
    if (!stored["maths"]) {
      stored["maths"] = Date.now();
      localStorage.setItem(SKILLS_STORAGE_KEY, JSON.stringify(stored));
    }
  }, []);

  const handleSetActiveId = (id: ModuleId) => {
    const noTrack = new Set<ModuleId>(["skills", "history", "spider"]);
    if (!noTrack.has(id)) {
      const stored = JSON.parse(localStorage.getItem(SKILLS_STORAGE_KEY) ?? "{}") as Record<string, number>;
      stored[id] = Date.now();
      localStorage.setItem(SKILLS_STORAGE_KEY, JSON.stringify(stored));
    }
    const label = MODULES.find((m) => m.id === id)?.label ?? id;
    logActivity({ type: "visit", moduleId: id, label: `Opened ${label}` });
    setActiveId(id);
  };

  // Padding so content doesn't hide behind capsule
  const isHorizontal = navPosition === "bottom" || navPosition === "top";
  const CAPSULE_GAP  = isHorizontal ? "72px" : "0px";
  const mainStyle: React.CSSProperties = {
    paddingBottom: navPosition === "bottom" ? CAPSULE_GAP : undefined,
    paddingTop:    navPosition === "top"    ? CAPSULE_GAP : undefined,
    paddingLeft:   navPosition === "left"   ? "76px"      : undefined,
    paddingRight:  navPosition === "right"  ? "76px"      : undefined,
  };

  return (
    <div className="h-[100dvh] bg-background overflow-hidden relative">
      <main className="absolute inset-0 overflow-y-auto" style={mainStyle}>
        <active.Component />
      </main>

      <NavCapsule
        activeId={activeId}
        setActiveId={handleSetActiveId}
        navPosition={navPosition}
        setNavPosition={handleSetNavPosition}
        moduleOrder={moduleOrder}
        setModuleOrder={handleSetModuleOrder}
        sortedModules={sortedModules}
      />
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
