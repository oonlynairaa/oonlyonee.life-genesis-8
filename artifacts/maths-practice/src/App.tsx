import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  Hash, BrainCircuit, Lightbulb, ScrollText, Compass,
  Landmark, Mic, Dumbbell, BarChart2, Wallet, Clock,
  Globe, Layers, Settings, X, Pin, PinOff, MoreVertical,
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
import { ModuleSheet }           from "@/modules/ModuleSheet";

// ─── Types ────────────────────────────────────────────────────────────────────

const SKILLS_STORAGE_KEY = "petra-module-last-practiced";

type ModuleId =
  | "spider" | "maths" | "memory" | "logic" | "news"
  | "geography" | "politics" | "transcription" | "exercise"
  | "finance" | "history" | "worldhistory" | "sheet" | "skills";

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
  { id: "sheet",         label: "Sheet",        Icon: Layers,       Component: ModuleSheet },
  { id: "skills",        label: "Skills",       Icon: BarChart2,    Component: ModuleSkills },
];

const WPM_OPTIONS      = [80, 120, 160, 200, 250, 300, 350, 400];
const CHUNK_OPTIONS    = [1, 2, 3];
const DURATION_OPTIONS = [10, 20, 30, 45, 60, 90];

// ─── localStorage helpers ──────────────────────────────────────────────────────────

function loadLS<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback; }
  catch { return fallback; }
}

// ─── Shared UI bits ──────────────────────────────────────────────────────────

function PillToggle({ value, onChange, disabled = false }: { value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      onClick={() => !disabled && onChange(!value)}
      className={`relative w-10 h-5 rounded-full transition-all duration-300 flex-shrink-0 ${
        value && !disabled ? "bg-primary shadow-[0_0_8px_2px] shadow-primary/30" : "bg-secondary border border-border"
      } ${disabled ? "opacity-30 cursor-not-allowed" : ""}`}
    >
      <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all duration-300 ${value ? "left-[calc(100%-18px)]" : "left-0.5"}`} />
    </button>
  );
}

function SegOpt({ value, current, onSet, label }: { value: string; current: string; onSet: (v: string) => void; label: string }) {
  return (
    <button
      onClick={() => onSet(value)}
      className={`flex-1 py-1 text-[10px] font-mono rounded-md transition-all duration-150 ${
        current === value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
      }`}
    >
      {label}
    </button>
  );
}

// ─── RSVP Quick Panel ──────────────────────────────────────────────────────────

function RSVPQuickPanel({ onClose }: { onClose: () => void }) {
  const {
    wpm, chunkSize, introEnabled, introDuration,
    setWpm, setChunkSize, setIntroEnabled, setIntroDuration,
  } = useRSVP();

  return (
    <motion.div
      initial={{ opacity: 0, y: -4, scale: 0.98 }}
      animate={{ opacity: 1, y: 0,  scale: 1 }}
      exit={{  opacity: 0, y: -4, scale: 0.98 }}
      transition={{ duration: 0.14 }}
      className="absolute top-full mt-2 right-0 w-56 bg-background/95 backdrop-blur-xl border border-border/60 rounded-2xl shadow-2xl shadow-black/50 p-2.5 z-50"
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3 px-1">
          <span className="text-[10px] text-muted-foreground/60">Speed</span>
          <select value={wpm} onChange={(e) => setWpm(Number(e.target.value))}
            className="bg-secondary border border-border rounded-md text-[10px] font-mono text-foreground px-1.5 py-0.5 outline-none cursor-pointer">
            {WPM_OPTIONS.map((v) => <option key={v} value={v}>{v} wpm</option>)}
          </select>
        </div>
        <div className="flex items-center justify-between gap-3 px-1">
          <span className="text-[10px] text-muted-foreground/60">Display</span>
          <select value={chunkSize} onChange={(e) => setChunkSize(Number(e.target.value))}
            className="bg-secondary border border-border rounded-md text-[10px] font-mono text-foreground px-1.5 py-0.5 outline-none cursor-pointer">
            {CHUNK_OPTIONS.map((v) => <option key={v} value={v}>{v} {v === 1 ? "word" : "words"}</option>)}
          </select>
        </div>
        <div className="border-t border-border/30 my-0.5" />
        <div className="flex items-center justify-between gap-3 px-1">
          <span className="text-[10px] text-muted-foreground/60">Intro</span>
          <PillToggle value={introEnabled} onChange={setIntroEnabled} />
        </div>
        <div className="flex items-center justify-between gap-3 px-1">
          <span className="text-[10px] text-muted-foreground/60">Duration</span>
          <select value={introDuration} onChange={(e) => setIntroDuration(Number(e.target.value))} disabled={!introEnabled}
            className={`bg-secondary border border-border rounded-md text-[10px] font-mono text-foreground px-1.5 py-0.5 outline-none cursor-pointer ${introEnabled ? "" : "opacity-30 pointer-events-none"}`}>
            {DURATION_OPTIONS.map((v) => <option key={v} value={v}>{v}s</option>)}
          </select>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Settings Panel (top-right fixed) ────────────────────────────────────────

function SettingsPanel({
  onClose, pinned, setPinned,
  navPosition, setNavPosition,
  moduleOrder, setModuleOrder,
  activeModuleId,
}: {
  onClose:       () => void;
  pinned:        boolean;
  setPinned:     (v: boolean) => void;
  navPosition:   NavPosition;
  setNavPosition:(p: NavPosition) => void;
  moduleOrder:   ModuleOrder;
  setModuleOrder:(o: ModuleOrder) => void;
  activeModuleId: ModuleId;
}) {
  const {
    enabled, wpm, chunkSize, introEnabled, introDuration,
    setEnabled, setWpm, setChunkSize, setIntroEnabled, setIntroDuration,
  } = useRSVP();

  const glowClass = enabled
    ? "shadow-[0_0_10px_2px] shadow-primary/20 ring-1 ring-primary/25" : "";

  const rowClass = `flex items-center justify-between gap-4 py-2.5 px-3 rounded-lg transition-all duration-300 opacity-40 hover:opacity-80 ${enabled ? glowClass : ""}`;

  const selectClass = `bg-secondary border border-border rounded-md text-xs font-mono text-foreground px-2 py-1 outline-none cursor-pointer hover:border-primary/40 transition-colors duration-200 ${enabled ? "opacity-100" : "opacity-40 pointer-events-none"}`;

  // Module-specific: maths custom digits
  const [mathsCustomDigits, setMathsCustomDigits] = useState(() =>
    Math.max(1, Math.min(6, parseInt(localStorage.getItem("petra-maths-custom-digits") ?? "3", 10)))
  );
  const updateMathsDigits = (d: number) => {
    const clamped = Math.max(1, Math.min(6, d));
    setMathsCustomDigits(clamped);
    localStorage.setItem("petra-maths-custom-digits", String(clamped));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0,  scale: 1 }}
      exit={{  opacity: 0, y: -8, scale: 0.98 }}
      transition={{ duration: 0.16 }}
      className="fixed top-14 right-4 w-72 bg-background/95 backdrop-blur-xl border border-border/60 rounded-2xl shadow-2xl shadow-black/50 p-3 z-[60]"
    >
      <div className="flex items-center justify-between mb-3 px-1">
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Settings</span>
        <div className="flex items-center gap-1">
          <button onClick={() => setPinned(!pinned)} title={pinned ? "Unpin panel" : "Pin panel open"}
            className="text-muted-foreground/40 hover:text-muted-foreground transition-colors p-1">
            {pinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
          </button>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors p-1">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        {/* Module-specific settings */}
        {activeModuleId === "maths" && (
          <div className="flex flex-col gap-2 py-2.5 px-3 rounded-lg opacity-60 hover:opacity-90 transition-opacity">
            <span className="text-xs font-semibold font-mono text-muted-foreground">Maths — Custom digits</span>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground/60">Max digits per operand</span>
              <div className="flex items-center gap-1 bg-secondary/50 rounded-lg px-1.5 py-1">
                <button
                  onClick={() => updateMathsDigits(mathsCustomDigits - 1)}
                  className="w-6 h-6 rounded text-xs font-mono text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
                >
                  −
                </button>
                <span className="text-xs font-mono text-foreground min-w-[1.2rem] text-center">{mathsCustomDigits}</span>
                <button
                  onClick={() => updateMathsDigits(mathsCustomDigits + 1)}
                  className="w-6 h-6 rounded text-xs font-mono text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        )}

        {activeModuleId === "maths" && <div className="border-t border-border/40 my-1" />}
        {/* Nav Position */}
        <div className="flex flex-col gap-2 py-2.5 px-3 rounded-lg opacity-60 hover:opacity-90 transition-opacity">
          <span className="text-xs font-semibold font-mono text-muted-foreground">Nav position</span>
          <div className="grid grid-cols-4 gap-1 bg-secondary/50 rounded-lg p-1">
            {(["bottom","top","left","right"] as NavPosition[]).map((p) => (
              <SegOpt key={p} value={p} current={navPosition} onSet={(v) => setNavPosition(v as NavPosition)} label={p} />
            ))}
          </div>
        </div>

        {/* Module Order */}
        <div className="flex flex-col gap-2 py-2.5 px-3 rounded-lg opacity-60 hover:opacity-90 transition-opacity">
          <span className="text-xs font-semibold font-mono text-muted-foreground">Module order</span>
          <div className="flex gap-1 bg-secondary/50 rounded-lg p-1">
            <SegOpt value="default" current={moduleOrder} onSet={(v) => setModuleOrder(v as ModuleOrder)} label="Default" />
            <SegOpt value="recent"  current={moduleOrder} onSet={(v) => setModuleOrder(v as ModuleOrder)} label="Recently used" />
          </div>
        </div>

        <div className="border-t border-border/40 my-1" />

        {/* RSVP Toggle */}
        <div className={rowClass}>
          <div className="flex flex-col gap-0.5">
            <span className={`text-xs font-semibold font-mono ${enabled ? "text-foreground" : "text-muted-foreground"}`}>RSVP</span>
            <span className="text-[10px] text-muted-foreground/60">{enabled ? "Rapid text display on" : "Display hints hidden"}</span>
          </div>
          <PillToggle value={enabled} onChange={setEnabled} />
        </div>

        {/* Speed */}
        <div className={rowClass}>
          <div className="flex flex-col gap-0.5">
            <span className={`text-xs font-semibold font-mono ${enabled ? "text-foreground" : "text-muted-foreground"}`}>Speed</span>
            <span className="text-[10px] text-muted-foreground/60">Words per minute</span>
          </div>
          <select value={wpm} onChange={(e) => setWpm(Number(e.target.value))} disabled={!enabled} className={selectClass} data-testid="select-wpm">
            {WPM_OPTIONS.map((v) => <option key={v} value={v}>{v} wpm</option>)}
          </select>
        </div>

        {/* Chunk */}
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

        {/* Intro toggle */}
        <div className={`flex items-center justify-between gap-4 py-2.5 px-3 rounded-lg transition-all duration-300 opacity-40 hover:opacity-80 ${enabled && introEnabled ? "shadow-[0_0_10px_2px] shadow-primary/20 ring-1 ring-primary/25" : ""}`}>
          <div className="flex flex-col gap-0.5">
            <span className={`text-xs font-semibold font-mono ${enabled && introEnabled ? "text-foreground" : "text-muted-foreground"}`}>Intro</span>
            <span className="text-[10px] text-muted-foreground/60">{introEnabled ? "Typewriter before flash" : "Jump straight to flash"}</span>
          </div>
          <PillToggle value={introEnabled} onChange={setIntroEnabled} disabled={!enabled} />
        </div>

        {/* Intro duration */}
        <div className={`flex items-center justify-between gap-4 py-2.5 px-3 rounded-lg transition-all duration-300 opacity-40 hover:opacity-80 ${enabled && introEnabled ? "shadow-[0_0_10px_2px] shadow-primary/20 ring-1 ring-primary/25" : ""}`}>
          <div className="flex flex-col gap-0.5">
            <span className={`text-xs font-semibold font-mono ${enabled && introEnabled ? "text-foreground" : "text-muted-foreground"}`}>Duration</span>
            <span className="text-[10px] text-muted-foreground/60">Typewriter display time</span>
          </div>
          <select value={introDuration} onChange={(e) => setIntroDuration(Number(e.target.value))} disabled={!enabled || !introEnabled}
            className={`bg-secondary border border-border rounded-md text-xs font-mono text-foreground px-2 py-1 outline-none cursor-pointer hover:border-primary/40 transition-colors duration-200 ${enabled && introEnabled ? "opacity-100" : "opacity-40 pointer-events-none"}`}>
            {DURATION_OPTIONS.map((v) => <option key={v} value={v}>{v}s</option>)}
          </select>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Top Toolbar ───────────────────────────────────────────────────────────────────

function TopToolbar({
  moduleLabel,
  rsvpQuickOpen, setRsvpQuickOpen,
  onOpenSettings,
}: {
  moduleLabel:      string;
  rsvpQuickOpen:    boolean;
  setRsvpQuickOpen: (v: boolean) => void;
  onOpenSettings:   () => void;
}) {
  const { enabled, wpm, chunkSize } = useRSVP();

  return (
    <div className="fixed top-4 left-0 right-0 z-40 flex items-center justify-center gap-3 px-4 pointer-events-none">
      {/* Module name capsule */}
      <div className="pointer-events-auto bg-background/85 backdrop-blur-2xl border border-white/[0.06] rounded-full px-4 py-2 shadow-[0_4px_24px_rgba(0,0,0,0.4),0_0_0_1px_rgba(255,255,255,0.03)]">
        <span className="text-xs font-semibold text-foreground">{moduleLabel}</span>
      </div>

      {/* RSVP indicator + quick panel */}
      {enabled && (
        <div className="pointer-events-auto relative">
          <AnimatePresence>
            {rsvpQuickOpen && <RSVPQuickPanel onClose={() => setRsvpQuickOpen(false)} />}
          </AnimatePresence>
          <div
            onDoubleClick={() => setRsvpQuickOpen(!rsvpQuickOpen)}
            title="Double-click for RSVP quick settings"
            className="bg-background/85 backdrop-blur-2xl border border-white/[0.06] rounded-full px-3 py-2 shadow-[0_4px_24px_rgba(0,0,0,0.4),0_0_0_1px_rgba(255,255,255,0.03)] cursor-pointer select-none hover:border-primary/30 transition-colors"
          >
            <span className="text-[10px] font-mono text-muted-foreground/70">{wpm}wpm · {chunkSize} {chunkSize === 1 ? "word" : "words"}</span>
          </div>
        </div>
      )}

      {/* Three-dots quick settings trigger */}
      <button
        onClick={onOpenSettings}
        className="pointer-events-auto w-9 h-9 rounded-full flex items-center justify-center bg-background/85 text-muted-foreground/50 border border-white/[0.06] hover:text-foreground shadow-[0_4px_24px_rgba(0,0,0,0.4)] transition-all duration-300"
      >
        <MoreVertical className="w-4 h-4" />
      </button>
    </div>
  );
}

// ─── NavCapsule ───────────────────────────────────────────────────────────────────

function NavCapsule({
  activeId, setActiveId, sortedModules, onOpenSettings,
}: {
  activeId:       ModuleId;
  setActiveId:    (id: ModuleId) => void;
  sortedModules:  typeof MODULES;
  onOpenSettings: () => void;
}) {
  const [hovered, setHovered] = useState<string | null>(null);

  const posClass = "bottom-4 left-1/2 -translate-x-1/2";
  const sizeClass = "max-w-[calc(100vw-2rem)] overflow-x-auto";
  const btnBase = "w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-200";

  return (
    <div className={`fixed z-50 ${posClass}`}>
      <div className={`flex items-center gap-1 px-3 py-2 ${sizeClass} bg-background/85 backdrop-blur-2xl border border-white/[0.06] rounded-full shadow-[0_8px_40px_rgba(0,0,0,0.55),0_0_0_1px_rgba(255,255,255,0.03)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}>
        {sortedModules.map(({ id, label, Icon }) => (
          <div key={id} className="relative flex-shrink-0"
            onMouseEnter={() => setHovered(id)}
            onMouseLeave={() => setHovered(null)}
          >
            <button
              onClick={() => setActiveId(id)}
              data-testid={`nav-${id}`}
              title={label}
              className={`${btnBase} ${activeId === id ? "bg-primary text-primary-foreground shadow-md shadow-primary/40" : "text-muted-foreground/50 hover:bg-white/[0.07] hover:text-foreground"}`}
            >
              <Icon className="w-4 h-4" />
            </button>
            {/* Hover label */}
            <AnimatePresence>
              {hovered === id && (
                <motion.div
                  initial={{ opacity: 0, x: -6, scale: 0.9 }}
                  animate={{ opacity: 1, x: 0,  scale: 1 }}
                  exit={{  opacity: 0, x: -6, scale: 0.9 }}
                  transition={{ duration: 0.12 }}
                  className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full bg-background/90 backdrop-blur-xl border border-white/[0.06] shadow-lg shadow-black/40 text-[10px] font-medium text-foreground whitespace-nowrap pointer-events-none z-50"
                >
                  {label}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}

        {/* Divider */}
        <div className="w-px h-5 bg-white/10 mx-0.5 flex-shrink-0" />

        {/* Settings gear in nav capsule */}
        <div className="relative flex-shrink-0">
          <button
            onClick={onOpenSettings}
            title="Settings"
            className={`${btnBase} text-muted-foreground/50 hover:bg-white/[0.07] hover:text-foreground`}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── App Shell ───────────────────────────────────────────────────────────────────

const queryClient = new QueryClient();

function AppInner() {
  const [activeId,      setActiveId]      = useState<ModuleId>("maths");
  const [navPosition,   setNavPosition]   = useState<NavPosition>(() => loadLS("petra-nav-position", "bottom"));
  const [moduleOrder,   setModuleOrder]   = useState<ModuleOrder>(() => loadLS("petra-module-order", "default"));
  const [settingsOpen,  setSettingsOpen]  = useState(false);
  const [settingsPinned,setSettingsPinned]= useState(() => loadLS("petra-settings-pinned", false));
  const [rsvpQuickOpen, setRsvpQuickOpen] = useState(false);

  const active = MODULES.find((m) => m.id === activeId)!;

  // Persist
  const handleSetNavPosition = (p: NavPosition) => { setNavPosition(p); localStorage.setItem("petra-nav-position", JSON.stringify(p)); };
  const handleSetModuleOrder = (o: ModuleOrder) => { setModuleOrder(o); localStorage.setItem("petra-module-order", JSON.stringify(o)); };

  const sortedModules = useMemo(() => {
    if (moduleOrder === "default") return MODULES;
    const ts = JSON.parse(localStorage.getItem(SKILLS_STORAGE_KEY) ?? "{}") as Record<string, number>;
    return [...MODULES].sort((a, b) => (ts[b.id] ?? 0) - (ts[a.id] ?? 0));
  }, [moduleOrder, activeId]);

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem(SKILLS_STORAGE_KEY) ?? "{}") as Record<string, number>;
    if (!stored["maths"]) { stored["maths"] = Date.now(); localStorage.setItem(SKILLS_STORAGE_KEY, JSON.stringify(stored)); }
  }, []);

  const handleSetActiveId = (id: ModuleId) => {
    const noTrack = new Set<ModuleId>(["skills", "history", "spider"]);
    if (!noTrack.has(id)) {
      const stored = JSON.parse(localStorage.getItem(SKILLS_STORAGE_KEY) ?? "{}") as Record<string, number>;
      stored[id] = Date.now();
      localStorage.setItem(SKILLS_STORAGE_KEY, JSON.stringify(stored));
    }
    logActivity({ type: "visit", moduleId: id, label: `Opened ${MODULES.find((m) => m.id === id)?.label ?? id}` });
    setActiveId(id);
  };

  // Click-outside to close unpinned settings
  const mainRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const insideMain     = mainRef.current?.contains(target) ?? false;
      const insideSettings = settingsRef.current?.contains(target) ?? false;
      if (insideMain && !insideSettings && !settingsPinned) {
        setSettingsOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [settingsPinned]);

  // Padding for capsule
  const mainStyle: React.CSSProperties = {
    paddingBottom: "72px",
    paddingTop:    "64px",
  };

  return (
    <div ref={mainRef} className="h-[100dvh] bg-background overflow-hidden relative">
      <main className="absolute inset-0 overflow-y-auto" style={mainStyle}>
        <div className="min-h-full flex flex-col">
          <div className="flex-1">
            <active.Component />
          </div>
        </div>
      </main>

      <TopToolbar
        moduleLabel={active.label}
        rsvpQuickOpen={rsvpQuickOpen} setRsvpQuickOpen={setRsvpQuickOpen}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Settings panel — fixed top-right, rendered at App level so click-outside works */}
      <AnimatePresence>
        {settingsOpen && (
          <div ref={settingsRef} className="fixed top-14 right-4 z-[60]">
            <SettingsPanel
              onClose={() => setSettingsOpen(false)}
              pinned={settingsPinned} setPinned={(v) => { setSettingsPinned(v); localStorage.setItem("petra-settings-pinned", JSON.stringify(v)); }}
              navPosition={navPosition} setNavPosition={handleSetNavPosition}
              moduleOrder={moduleOrder} setModuleOrder={handleSetModuleOrder}
              activeModuleId={activeId}
            />
          </div>
        )}
      </AnimatePresence>

      <NavCapsule
        activeId={activeId}
        setActiveId={handleSetActiveId}
        sortedModules={sortedModules}
        onOpenSettings={() => setSettingsOpen(true)}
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
