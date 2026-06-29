import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { motion, AnimatePresence, useAnimation, Reorder } from "framer-motion";
import { createPortal } from "react-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  Hash, BrainCircuit, Lightbulb, ScrollText, Compass,
  Landmark, Mic, Dumbbell, BarChart2, Wallet, Clock,
  Globe, Layers, Settings, X, Pin, PinOff, Music2, LayoutGrid,
} from "lucide-react";
import { RSVPProvider, useRSVP } from "@/contexts/RSVPContext";
import { HintContext } from "@/contexts/HintContext";
import { logActivity } from "@/lib/activityLog";
import { onRequestOpenSettings } from "@/lib/settingsEvents";

// ─── Module Registry ──────────────────────────────────────────────────────────
import { MathsPractice }             from "@/modules/Maths";
import { ModuleB }                   from "@/modules/ModuleB";
import { ModuleC }                   from "@/modules/ModuleC";
import { ModuleNews }                from "@/modules/ModuleNews";
import { ModuleGeo }                 from "@/modules/ModuleGeo";
import { ModulePolitics }            from "@/modules/ModulePolitics";
import { ModuleTranscription }       from "@/modules/ModuleTranscription";
import { ModuleSkills }              from "@/modules/ModuleSkills";
import { ModuleSpider, SpiderIcon }  from "@/modules/ModuleSpider";
import { ModuleExercise }            from "@/modules/ModuleExercise";
import { ModuleFinance }             from "@/modules/ModuleFinance";
import { ModuleHistory }             from "@/modules/ModuleHistory";
import { ModuleWorldHistory }        from "@/modules/ModuleWorldHistory";
import { ModuleSheet }               from "@/modules/ModuleSheet";
import { ModuleMusic }               from "@/modules/ModuleMusic";

// ─── Types & constants ────────────────────────────────────────────────────────

const SKILLS_STORAGE_KEY = "petra-module-last-practiced";
const SETTINGS_W = 288;

type ModuleId =
  | "spider" | "maths" | "music" | "memory" | "logic" | "news"
  | "geography" | "politics" | "transcription" | "exercise"
  | "finance" | "history" | "worldhistory" | "sheet" | "skills";

export type NavPosition = "bottom" | "top" | "left" | "right";

const MODULES: {
  id: ModuleId;
  label: string;
  description: string;
  Icon: React.ComponentType<{ className?: string }>;
  Component: React.ComponentType;
}[] = [
  { id: "spider",        label: "Brain Map",    description: "Visual map of all your practiced skills and how they connect across modules.",                                                Icon: SpiderIcon,   Component: ModuleSpider },
  { id: "maths",         label: "Maths",        description: "Arithmetic practice — addition, subtraction, multiplication and division across configurable difficulty levels.",           Icon: Hash,         Component: MathsPractice },
  { id: "music",         label: "Music",        description: "Ambient sound generator. Choose a mood and let it run in the background while you work.",                                   Icon: Music2,       Component: ModuleMusic },
  { id: "memory",        label: "Memory",       description: "Train your working memory with sequences, patterns and recall exercises designed to sharpen short-term retention.",         Icon: BrainCircuit, Component: ModuleB },
  { id: "logic",         label: "Logic",        description: "Sharpen your reasoning with deductive puzzles, pattern recognition and logical inference problems.",                        Icon: Lightbulb,    Component: ModuleC },
  { id: "news",          label: "Patch",        description: "Latest updates, improvements and fixes. Track what has changed and what is coming next across all modules.",               Icon: ScrollText,   Component: ModuleNews },
  { id: "geography",     label: "Navigate",     description: "Explore the world. Flags, capitals, rivers and borders — built for anyone who wants to know the map by heart.",            Icon: Compass,      Component: ModuleGeo },
  { id: "politics",      label: "Politics",     description: "Understand systems of government, parties, elections and policy. Critical thinking about how decisions are made.",         Icon: Landmark,     Component: ModulePolitics },
  { id: "transcription", label: "Voice",        description: "Ambient voice transcription that maps your most-spoken words privately — so you can see your real vocabulary and fill gaps.", Icon: Mic,        Component: ModuleTranscription },
  { id: "exercise",      label: "Exercise",     description: "Structured movement practice. Log gym sessions and calisthenics with progressive tracking.",                               Icon: Dumbbell,     Component: ModuleExercise },
  { id: "finance",       label: "Finance",      description: "Receipt tracker. Log expenses, view category breakdowns and review your monthly spending at a glance.",                    Icon: Wallet,       Component: ModuleFinance },
  { id: "history",       label: "Activity Log", description: "A chronological log of everything you have done across all modules — your full practice history.",                         Icon: Clock,        Component: ModuleHistory },
  { id: "worldhistory",  label: "History",      description: "World and country history — timelines, events and context spanning from ancient civilisations to the present.",            Icon: Globe,        Component: ModuleWorldHistory },
  { id: "sheet",         label: "Sheet",        description: "A clean writing surface. Notes, tables and sketches — persistent and always at hand.",                                     Icon: Layers,       Component: ModuleSheet },
  { id: "skills",        label: "Skills",       description: "Retention tracker across all modules. See which skills are sharp and which need revisiting.",                              Icon: BarChart2,    Component: ModuleSkills },
];

const WPM_OPTIONS      = [80, 120, 160, 200, 250, 300, 350, 400];
const CHUNK_OPTIONS    = [1, 2, 3];
const DURATION_OPTIONS = [10, 20, 30, 45, 60, 90];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function loadLS<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback; }
  catch { return fallback; }
}

function computeDefaultSettingsPos(navPos: NavPosition): { x: number; y: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const navSize = 72;
  const gap     = 14;
  const panelH  = 460;
  switch (navPos) {
    case "bottom": return { x: Math.round((vw - SETTINGS_W) / 2), y: Math.max(8, vh - navSize - gap - panelH) };
    case "top":    return { x: Math.round((vw - SETTINGS_W) / 2), y: navSize + 64 + gap };
    case "left":   return { x: navSize + gap,                      y: Math.round((vh - panelH) / 2) };
    case "right":  return { x: Math.max(8, vw - navSize - gap - SETTINGS_W), y: Math.round((vh - panelH) / 2) };
  }
}

function settingsAnim(navPos: NavPosition) {
  const d = 14;
  const dir: Record<NavPosition, object> = {
    bottom: { y: d },
    top:    { y: -d },
    left:   { x: -d },
    right:  { x: d },
  };
  return { initial: { opacity: 0, scale: 0.97, ...dir[navPos] }, exit: { opacity: 0, scale: 0.97, ...dir[navPos] } };
}

// ─── Shared UI ────────────────────────────────────────────────────────────────

function PillToggle({ value, onChange, disabled = false }: {
  value: boolean; onChange: (v: boolean) => void; disabled?: boolean;
}) {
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

function SegOpt({ value, current, onSet, label }: {
  value: string; current: string; onSet: (v: string) => void; label: string;
}) {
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

// ─── Jiggle icon wrapper ──────────────────────────────────────────────────────

function JiggleIcon({ Icon }: { Icon: React.ComponentType<{ className?: string }> }) {
  const ctrl = useAnimation();
  return (
    <motion.div
      animate={ctrl}
      onHoverStart={() =>
        ctrl.start({ rotate: [0, -1.5, 1.5, -0.8, 0.4, 0], transition: { duration: 0.38, ease: "easeInOut" } })
      }
      onHoverEnd={() => ctrl.start({ rotate: 0, transition: { duration: 0.1 } })}
    >
      <Icon className="w-4 h-4" />
    </motion.div>
  );
}

// ─── RSVP section ────────────────────────────────────────────────────────────

function SettingsRSVPSection({ rowClass, selectClass }: { rowClass: string; selectClass: string }) {
  const {
    enabled, wpm, chunkSize, introEnabled, introDuration,
    setEnabled, setWpm, setChunkSize, setIntroEnabled, setIntroDuration,
  } = useRSVP();
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <div className={rowClass} onDoubleClick={() => setExpanded(!expanded)} title="Double-click to expand RSVP settings">
        <div className="flex flex-col gap-0.5">
          <span className={`text-xs font-semibold font-mono ${enabled ? "text-foreground" : "text-muted-foreground"}`}>RSVP</span>
          <span className="text-[10px] text-muted-foreground/60">{enabled ? "Rapid text display on" : "Display hints hidden"}</span>
        </div>
        <PillToggle value={enabled} onChange={setEnabled} />
      </div>
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.18 }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-1 pt-1 pb-0.5">
              <div className={rowClass}>
                <div className="flex flex-col gap-0.5">
                  <span className={`text-xs font-semibold font-mono ${enabled ? "text-foreground" : "text-muted-foreground"}`}>Speed</span>
                  <span className="text-[10px] text-muted-foreground/60">Words per minute</span>
                </div>
                <select value={wpm} onChange={(e) => setWpm(Number(e.target.value))} disabled={!enabled} className={selectClass} data-testid="select-wpm">
                  {WPM_OPTIONS.map((v) => <option key={v} value={v}>{v} wpm</option>)}
                </select>
              </div>
              <div className={rowClass}>
                <div className="flex flex-col gap-0.5">
                  <span className={`text-xs font-semibold font-mono ${enabled ? "text-foreground" : "text-muted-foreground"}`}>Display</span>
                  <span className="text-[10px] text-muted-foreground/60">Words shown at once</span>
                </div>
                <select value={chunkSize} onChange={(e) => setChunkSize(Number(e.target.value))} disabled={!enabled} className={selectClass} data-testid="select-chunk">
                  {CHUNK_OPTIONS.map((v) => <option key={v} value={v}>{v} {v === 1 ? "word" : "words"}</option>)}
                </select>
              </div>
              <div className={`flex items-center justify-between gap-4 py-2.5 px-3 rounded-lg transition-all duration-300 opacity-40 hover:opacity-80 ${enabled && introEnabled ? "shadow-[0_0_10px_2px] shadow-primary/20 ring-1 ring-primary/25" : ""}`}>
                <div className="flex flex-col gap-0.5">
                  <span className={`text-xs font-semibold font-mono ${enabled && introEnabled ? "text-foreground" : "text-muted-foreground"}`}>Intro</span>
                  <span className="text-[10px] text-muted-foreground/60">{introEnabled ? "Typewriter before flash" : "Jump straight to flash"}</span>
                </div>
                <PillToggle value={introEnabled} onChange={setIntroEnabled} disabled={!enabled} />
              </div>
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
        )}
      </AnimatePresence>
    </>
  );
}

// ─── Settings Panel ──────────────────────────────────────────────────────────

function SettingsPanel({
  onClose, pinned, setPinned,
  navPosition, setNavPosition,
  activeModuleId,
  navAnimOrigin,
  onHeaderPointerDown,
}: {
  onClose:             () => void;
  pinned:              boolean;
  setPinned:           (v: boolean) => void;
  navPosition:         NavPosition;
  setNavPosition:      (p: NavPosition) => void;
  activeModuleId:      ModuleId;
  navAnimOrigin:       NavPosition;
  onHeaderPointerDown: (e: React.PointerEvent) => void;
}) {
  const { enabled } = useRSVP();

  const glowClass  = enabled ? "shadow-[0_0_10px_2px] shadow-primary/20 ring-1 ring-primary/25" : "";
  const rowClass   = `flex items-center justify-between gap-4 py-2.5 px-3 rounded-lg transition-all duration-300 opacity-40 hover:opacity-80 ${enabled ? glowClass : ""}`;
  const selectClass = `bg-secondary border border-border rounded-md text-xs font-mono text-foreground px-2 py-1 outline-none cursor-pointer hover:border-primary/40 transition-colors duration-200 ${enabled ? "opacity-100" : "opacity-40 pointer-events-none"}`;

  const [mathsCustomDigits, setMathsCustomDigits] = useState(() =>
    Math.max(1, Math.min(6, parseInt(localStorage.getItem("petra-maths-custom-digits") ?? "3", 10)))
  );
  const updateMathsDigits = (d: number) => {
    const c = Math.max(1, Math.min(6, d));
    setMathsCustomDigits(c);
    localStorage.setItem("petra-maths-custom-digits", String(c));
  };

  const anim = settingsAnim(navAnimOrigin);

  return (
    <motion.div
      initial={anim.initial}
      animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
      exit={anim.exit}
      transition={{ duration: 0.15, ease: "easeOut" }}
      className="w-72 bg-background/95 backdrop-blur-xl border border-border/60 rounded-2xl shadow-2xl shadow-black/50 p-3 select-none"
    >
      {/* Drag header */}
      <div
        className="flex items-center justify-between mb-3 px-1 cursor-grab active:cursor-grabbing"
        onPointerDown={onHeaderPointerDown}
      >
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Settings</span>
        <div className="flex items-center gap-1" onPointerDown={e => e.stopPropagation()}>
          <button
            onClick={() => setPinned(!pinned)}
            title={pinned ? "Unpin panel" : "Pin panel open"}
            className="text-muted-foreground/40 hover:text-muted-foreground transition-colors p-1"
          >
            {pinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
          </button>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors p-1">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-1 select-auto" onPointerDown={e => e.stopPropagation()}>
        {/* Maths-specific */}
        {activeModuleId === "maths" && (
          <div className="flex flex-col gap-2 py-2.5 px-3 rounded-lg opacity-60 hover:opacity-90 transition-opacity">
            <span className="text-xs font-semibold font-mono text-muted-foreground">Maths — Custom digits</span>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground/60">Max digits per operand</span>
              <div className="flex items-center gap-1 bg-secondary/50 rounded-lg px-1.5 py-1">
                <button onClick={() => updateMathsDigits(mathsCustomDigits - 1)} className="w-6 h-6 rounded text-xs font-mono text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors">−</button>
                <span className="text-xs font-mono text-foreground min-w-[1.2rem] text-center">{mathsCustomDigits}</span>
                <button onClick={() => updateMathsDigits(mathsCustomDigits + 1)} className="w-6 h-6 rounded text-xs font-mono text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors">+</button>
              </div>
            </div>
          </div>
        )}
        {activeModuleId === "maths" && <div className="border-t border-border/40 my-1" />}

        {/* Nav position */}
        <div className="flex flex-col gap-2 py-2.5 px-3 rounded-lg opacity-60 hover:opacity-90 transition-opacity">
          <span className="text-xs font-semibold font-mono text-muted-foreground">Nav position</span>
          <div className="grid grid-cols-4 gap-1 bg-secondary/50 rounded-lg p-1">
            {(["bottom","top","left","right"] as NavPosition[]).map((p) => (
              <SegOpt key={p} value={p} current={navPosition} onSet={(v) => setNavPosition(v as NavPosition)} label={p} />
            ))}
          </div>
        </div>

        <div className="border-t border-border/40 my-1" />
        <SettingsRSVPSection rowClass={rowClass} selectClass={selectClass} />
      </div>
    </motion.div>
  );
}

// ─── Top Toolbar ──────────────────────────────────────────────────────────────
// hintState: "closed" → "question" (title click shows ?) → "open" (? click shows RSVP)

function TopToolbar({
  moduleLabel, hintState, onTitleClick, onQuestionClick,
}: {
  moduleLabel:     string;
  hintState:       "closed" | "question" | "open";
  onTitleClick:    () => void;
  onQuestionClick: () => void;
}) {
  return (
    <div className="fixed top-4 left-0 right-0 z-40 flex items-center justify-center px-4 pointer-events-none">
      <div className="flex items-center gap-2">
        {/* ? capsule — click it to reveal RSVP in the module */}
        <AnimatePresence>
          {hintState !== "closed" && (
            <motion.button
              key="question"
              initial={{ opacity: 0, x: 8, scale: 0.88 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{   opacity: 0, x: 8, scale: 0.88 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              onClick={onQuestionClick}
              className="pointer-events-auto bg-background/85 backdrop-blur-2xl border border-white/[0.06] rounded-full px-3 py-2 shadow-[0_4px_24px_rgba(0,0,0,0.35)] hover:bg-background/95 active:scale-[0.97] transition-all duration-150"
            >
              <span className="text-xs font-mono text-muted-foreground/50 select-none">?</span>
            </motion.button>
          )}
        </AnimatePresence>

        {/* Title capsule — first click shows ?, second click closes */}
        <button
          onClick={onTitleClick}
          className="pointer-events-auto bg-background/85 backdrop-blur-2xl border border-white/[0.06] rounded-full px-4 py-2 shadow-[0_4px_24px_rgba(0,0,0,0.4),0_0_0_1px_rgba(255,255,255,0.03)] transition-all duration-150 hover:bg-background/95 active:scale-[0.97]"
        >
          <span className="text-xs font-semibold text-foreground select-none">{moduleLabel}</span>
        </button>
      </div>
    </div>
  );
}

// ─── Portal Tooltips ──────────────────────────────────────────────────────────

// Simple hover tooltip — used for utility buttons (⊞, ⚙)
function NavTooltip({ text, rect, navPosition }: {
  text:        string;
  rect:        DOMRect;
  navPosition: NavPosition;
}) {
  const style: React.CSSProperties = (() => {
    switch (navPosition) {
      case "bottom": return { position: "fixed", left: rect.left + rect.width / 2, top:    rect.top - 8,              transform: "translateX(-50%) translateY(-100%)", zIndex: 9999, pointerEvents: "none" };
      case "top":    return { position: "fixed", left: rect.left + rect.width / 2, top:    rect.bottom + 8,           transform: "translateX(-50%)",                  zIndex: 9999, pointerEvents: "none" };
      case "left":   return { position: "fixed", left: rect.right + 8,             top:    rect.top + rect.height / 2, transform: "translateY(-50%)",                 zIndex: 9999, pointerEvents: "none" };
      case "right":  return { position: "fixed", right: window.innerWidth - rect.left + 8, top: rect.top + rect.height / 2, transform: "translateY(-50%)",            zIndex: 9999, pointerEvents: "none" };
    }
  })();

  return createPortal(
    <motion.div
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85 }}
      transition={{ duration: 0.11 }}
      style={style}
      className="px-2.5 py-1 rounded-full bg-background/92 backdrop-blur-xl border border-white/[0.08] shadow-lg shadow-black/50 text-[10px] font-medium text-foreground whitespace-nowrap"
    >
      {text}
    </motion.div>,
    document.body,
  );
}

// Hold tooltip — shown on long-press of a module icon
// phase "holding" = counting to 0.3s; phase "ready" = can release to pick
function NavHoldTooltip({ label, phase, rect, navPosition }: {
  label:       string;
  phase:       "holding" | "ready";
  rect:        DOMRect;
  navPosition: NavPosition;
}) {
  const GAP = 14;
  const arrowPos: React.CSSProperties = (() => {
    switch (navPosition) {
      case "bottom": return { bottom: -5, left: "50%", transform: "translateX(-50%) rotate(45deg)" };
      case "top":    return { top:    -5, left: "50%", transform: "translateX(-50%) rotate(45deg)" };
      case "left":   return { left:   -5, top:  "50%", transform: "translateY(-50%) rotate(45deg)" };
      case "right":  return { right:  -5, top:  "50%", transform: "translateY(-50%) rotate(45deg)" };
    }
  })();
  const motionDir = (() => {
    switch (navPosition) {
      case "bottom": return { y: 6 };
      case "top":    return { y: -6 };
      case "left":   return { x: -6 };
      case "right":  return { x: 6 };
    }
  })();
  const style: React.CSSProperties = (() => {
    switch (navPosition) {
      case "bottom": return { position: "fixed", left: rect.left + rect.width / 2, top:    rect.top  - GAP, transform: "translateX(-50%) translateY(-100%)", zIndex: 9999, pointerEvents: "none" };
      case "top":    return { position: "fixed", left: rect.left + rect.width / 2, top:    rect.bottom + GAP, transform: "translateX(-50%)",                 zIndex: 9999, pointerEvents: "none" };
      case "left":   return { position: "fixed", left: rect.right + GAP,           top:    rect.top + rect.height / 2, transform: "translateY(-50%)",        zIndex: 9999, pointerEvents: "none" };
      case "right":  return { position: "fixed", right: window.innerWidth - rect.left + GAP, top: rect.top + rect.height / 2, transform: "translateY(-50%)", zIndex: 9999, pointerEvents: "none" };
    }
  })();

  return createPortal(
    <motion.div
      initial={{ opacity: 0, scale: 0.88, ...motionDir }}
      animate={{ opacity: 1, scale: 1,    x: 0, y: 0 }}
      exit={{    opacity: 0, scale: 0.88, ...motionDir }}
      transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
      style={style}
    >
      <div className="relative bg-background/96 backdrop-blur-2xl border border-white/[0.1] rounded-xl shadow-2xl shadow-black/60 overflow-hidden">
        {/* Progress bar — fills over 300ms during "holding" phase */}
        <AnimatePresence>
          {phase === "holding" && (
            <motion.div
              key="bar"
              className="absolute top-0 left-0 h-0.5 bg-primary/50"
              initial={{ width: "0%" }}
              animate={{ width: "100%" }}
              transition={{ duration: 0.3, ease: "linear" }}
            />
          )}
          {phase === "ready" && (
            <motion.div
              key="bar-done"
              className="absolute top-0 left-0 h-0.5 bg-primary/80 w-full"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            />
          )}
        </AnimatePresence>

        <div className="px-3 pt-3 pb-2.5 flex flex-col gap-0.5 min-w-[148px]">
          {/* Module label */}
          <span className={`text-[11px] font-semibold font-mono whitespace-nowrap transition-colors duration-200 ${phase === "ready" ? "text-foreground" : "text-foreground/60"}`}>
            {label}
          </span>
          {/* Line 1 */}
          <span className={`text-[9px] font-mono whitespace-nowrap transition-colors duration-200 ${phase === "ready" ? "text-muted-foreground/40 line-through" : "text-muted-foreground/70"}`}>
            Hold for 0.3 seconds to select
          </span>
          {/* Line 2 */}
          <span className={`text-[9px] font-mono whitespace-nowrap transition-colors duration-200 ${phase === "ready" ? "text-primary/80" : "text-muted-foreground/30"}`}>
            Release to pick this module
          </span>
        </div>

        {/* Pointer arrow */}
        <div
          className="absolute w-2.5 h-2.5 bg-background/96 border-r border-b border-white/[0.1]"
          style={arrowPos}
        />
      </div>
    </motion.div>,
    document.body,
  );
}

// ─── Module Manager Panel ─────────────────────────────────────────────────────

function ModuleManagerPanel({
  orderedIds, hiddenIds, onToggleHidden, navPosition,
}: {
  orderedIds:     ModuleId[];
  hiddenIds:      ModuleId[];
  onToggleHidden: (id: ModuleId) => void;
  navPosition:    NavPosition;
}) {
  const panelPos: Record<NavPosition, string> = {
    bottom: "absolute bottom-full right-0 mb-2",
    top:    "absolute top-full right-0 mt-2",
    left:   "absolute left-full bottom-0 ml-2",
    right:  "absolute right-full bottom-0 mr-2",
  };

  const animY = navPosition === "bottom" ? 8 : navPosition === "top" ? -8 : 0;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.93, y: animY }}
      animate={{ opacity: 1, scale: 1,    y: 0 }}
      exit={{    opacity: 0, scale: 0.93, y: animY }}
      transition={{ duration: 0.17, ease: [0.16, 1, 0.3, 1] }}
      className={`${panelPos[navPosition]} bg-background/95 backdrop-blur-2xl border border-white/[0.07] rounded-2xl shadow-2xl shadow-black/60 p-2 z-20`}
      style={{ minWidth: 190 }}
    >
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center justify-between px-2 pt-1 pb-1.5">
          <span className="text-[9px] font-mono text-muted-foreground/40 uppercase tracking-wider">All modules</span>
          <span className="text-[9px] font-mono text-muted-foreground/30">{orderedIds.length} shown</span>
        </div>
        {MODULES.map(mod => {
          const isHidden = hiddenIds.includes(mod.id);
          return (
            <button
              key={mod.id}
              onClick={() => onToggleHidden(mod.id)}
              className={`flex items-center gap-2.5 px-2 py-1.5 rounded-lg transition-all duration-150 text-left group ${
                isHidden
                  ? "opacity-30 hover:opacity-60"
                  : "opacity-75 hover:opacity-100 hover:bg-white/[0.04]"
              }`}
            >
              <mod.Icon className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="text-[10px] font-mono flex-1">{mod.label}</span>
              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 transition-colors ${isHidden ? "bg-white/10" : "bg-primary/60"}`} />
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}

// ─── NavCapsule ───────────────────────────────────────────────────────────────

function NavCapsule({
  activeId, setActiveId,
  orderedIds, onReorder,
  hiddenIds, onToggleHidden,
  onOpenSettings, settingsOpen,
  navPosition,
}: {
  activeId:       ModuleId;
  setActiveId:    (id: ModuleId) => void;
  orderedIds:     ModuleId[];
  onReorder:      (ids: ModuleId[]) => void;
  hiddenIds:      ModuleId[];
  onToggleHidden: (id: ModuleId) => void;
  onOpenSettings: () => void;
  settingsOpen:   boolean;
  navPosition:    NavPosition;
}) {
  // Hover tooltip — only for utility buttons (⊞, ⚙)
  const [hoveredId,    setHoveredId]    = useState<string | null>(null);
  const [hoveredRect,  setHoveredRect]  = useState<DOMRect | null>(null);
  const [managerOpen,  setManagerOpen]  = useState(false);
  const capsuleRef   = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);

  // Long-press state — for module icons
  const [holdId,    setHoldId]    = useState<string | null>(null);
  const [holdPhase, setHoldPhase] = useState<"holding" | "ready">("holding");
  const [holdRect,  setHoldRect]  = useState<DOMRect | null>(null);
  const holdPhaseRef  = useRef<"holding" | "ready">("holding");
  holdPhaseRef.current = holdPhase;
  const holdTimerRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);

  const clearHold = useCallback(() => {
    if (holdTimerRef.current) { clearTimeout(holdTimerRef.current); holdTimerRef.current = null; }
    setHoldId(null);
    setHoldPhase("holding");
    setHoldRect(null);
    pointerStartRef.current = null;
  }, []);

  const onModulePointerDown = useCallback((id: string, e: React.PointerEvent) => {
    if (isDraggingRef.current) return;
    // Do NOT call setPointerCapture — framer-motion Reorder needs pointer events for drag
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    setHoldId(id);
    setHoldPhase("holding");
    setHoldRect(rect);
    holdTimerRef.current = setTimeout(() => {
      setHoldPhase("ready");
      holdPhaseRef.current = "ready";
      if ("vibrate" in navigator) navigator.vibrate(12);
    }, 300);
  }, []);

  const onModulePointerMove = useCallback((e: React.PointerEvent) => {
    // Without capture, this only fires while pointer stays within the button.
    // Drag cancellation is handled by onDragStart → clearHold on the Reorder.Item.
    if (!pointerStartRef.current || !holdId) return;
    const dx = Math.abs(e.clientX - pointerStartRef.current.x);
    const dy = Math.abs(e.clientY - pointerStartRef.current.y);
    if (dx > 7 || dy > 7) clearHold();
  }, [holdId, clearHold]);

  const onModulePointerUp = useCallback((id: string) => {
    const wasReady = holdPhaseRef.current === "ready";
    clearHold();
    if (wasReady && !isDraggingRef.current) setActiveId(id as ModuleId);
  }, [clearHold, setActiveId]);

  const isVertical  = navPosition === "left" || navPosition === "right";
  const visibleMods = orderedIds.map(id => MODULES.find(m => m.id === id)).filter(Boolean) as typeof MODULES;

  // Wheel → cycle visible modules
  useEffect(() => {
    const el = capsuleRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = Math.sign(e.deltaY || e.deltaX);
      const idx   = orderedIds.indexOf(activeId);
      const next  = Math.max(0, Math.min(orderedIds.length - 1, idx + delta));
      if (next !== idx) setActiveId(orderedIds[next] as ModuleId);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [activeId, orderedIds, setActiveId]);

  // Close manager on outside click
  useEffect(() => {
    if (!managerOpen) return;
    const h = (e: MouseEvent) => {
      if (!capsuleRef.current?.contains(e.target as HTMLElement)) setManagerOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [managerOpen]);

  const posClass: Record<NavPosition, string> = {
    bottom: "bottom-4 left-1/2 -translate-x-1/2",
    top:    "top-20 left-1/2 -translate-x-1/2",
    left:   "left-4 top-1/2 -translate-y-1/2",
    right:  "right-4 top-1/2 -translate-y-1/2",
  };

  const capsuleClass = isVertical
    ? "relative flex flex-col items-center gap-1 px-2 py-3 max-h-[calc(100vh-3rem)] overflow-y-auto bg-background/85 backdrop-blur-2xl border border-white/[0.06] rounded-2xl shadow-[0_8px_40px_rgba(0,0,0,0.55),0_0_0_1px_rgba(255,255,255,0.03)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    : "relative flex flex-row items-center gap-1 px-3 py-2 bg-background/85 backdrop-blur-2xl border border-white/[0.06] rounded-full shadow-[0_8px_40px_rgba(0,0,0,0.55),0_0_0_1px_rgba(255,255,255,0.03)]";

  const btnBase = "w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-200 cursor-grab active:cursor-grabbing";
  const utilBtn = "w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-200";

  const onHover = (id: string, e: React.MouseEvent | React.FocusEvent) => {
    if (isDraggingRef.current) return;
    setHoveredId(id);
    setHoveredRect((e.currentTarget as HTMLElement).getBoundingClientRect());
  };
  const onLeave = () => setHoveredId(null);

  const tooltipLabel =
    hoveredId === "__manager"  ? "Manage modules" :
    hoveredId === "__settings" ? "Settings" :
    MODULES.find(m => m.id === hoveredId)?.label ?? "";

  return (
    <div className={`fixed z-50 ${posClass[navPosition]}`}>
      <div ref={capsuleRef} className={capsuleClass}>

        {/* Module manager floating panel */}
        <AnimatePresence>
          {managerOpen && (
            <ModuleManagerPanel
              orderedIds={orderedIds}
              hiddenIds={hiddenIds}
              onToggleHidden={onToggleHidden}
              navPosition={navPosition}
            />
          )}
        </AnimatePresence>

        {/* Draggable module icons via framer-motion Reorder */}
        <Reorder.Group
          axis={isVertical ? "y" : "x"}
          values={orderedIds}
          onReorder={(newOrder) => onReorder(newOrder as ModuleId[])}
          as="div"
          style={{
            display: "flex",
            flexDirection: isVertical ? "column" : "row",
            alignItems: "center",
            gap: 4,
            listStyle: "none",
            padding: 0,
            margin: 0,
          }}
        >
          {visibleMods.map(({ id, label: _label, Icon }) => {
            const isHeld  = holdId === id;
            const isReady = isHeld && holdPhase === "ready";
            return (
              <Reorder.Item
                key={id}
                value={id}
                as="div"
                style={{ flexShrink: 0, position: "relative" }}
                whileDrag={{ scale: 1.14, zIndex: 999, boxShadow: "0 12px 40px rgba(0,0,0,0.55)", borderRadius: 12 }}
                onDragStart={() => { isDraggingRef.current = true; clearHold(); }}
                onDragEnd={() => setTimeout(() => { isDraggingRef.current = false; }, 60)}
              >
                <button
                  data-testid={`nav-${id}`}
                  onPointerDown={(e) => onModulePointerDown(id, e)}
                  onPointerMove={onModulePointerMove}
                  onPointerUp={() => onModulePointerUp(id)}
                  onPointerLeave={clearHold}
                  onPointerCancel={clearHold}
                  className={`${btnBase} transition-all duration-150 ${
                    activeId === id
                      ? "bg-primary text-primary-foreground shadow-md shadow-primary/40"
                      : isReady
                        ? "bg-white/[0.12] text-foreground ring-1 ring-white/20 shadow-md shadow-white/10"
                        : isHeld
                          ? "bg-white/[0.06] text-foreground/70"
                          : "text-muted-foreground/50 hover:bg-white/[0.07] hover:text-foreground"
                  }`}
                  style={isReady ? { filter: "drop-shadow(0 0 6px rgba(255,255,255,0.35))" } : undefined}
                >
                  <JiggleIcon Icon={Icon} />
                </button>
              </Reorder.Item>
            );
          })}
        </Reorder.Group>

        {/* Divider */}
        <div className={isVertical ? "h-px w-5 bg-white/10 my-0.5 flex-shrink-0" : "w-px h-5 bg-white/10 mx-0.5 flex-shrink-0"} />

        {/* Module manager toggle */}
        <div
          className="flex-shrink-0"
          onMouseEnter={(e) => onHover("__manager", e)}
          onMouseLeave={onLeave}
        >
          <button
            onClick={() => setManagerOpen(v => !v)}
            aria-label="Manage modules"
            className={`${utilBtn} ${
              managerOpen
                ? "bg-white/[0.1] text-foreground"
                : "text-muted-foreground/50 hover:bg-white/[0.07] hover:text-foreground"
            }`}
          >
            <JiggleIcon Icon={LayoutGrid} />
          </button>
        </div>

        {/* Settings gear */}
        <div
          className="flex-shrink-0"
          onMouseEnter={(e) => onHover("__settings", e)}
          onMouseLeave={onLeave}
        >
          <button
            onClick={onOpenSettings}
            aria-label="Settings"
            className={`${utilBtn} ${
              settingsOpen
                ? "bg-white/[0.1] text-foreground"
                : "text-muted-foreground/50 hover:bg-white/[0.07] hover:text-foreground"
            }`}
          >
            <JiggleIcon Icon={Settings} />
          </button>
        </div>
      </div>

      {/* Hover tooltip — utility buttons only */}
      <AnimatePresence>
        {hoveredId && hoveredRect && tooltipLabel && (
          <NavTooltip
            key={hoveredId}
            text={tooltipLabel}
            rect={hoveredRect}
            navPosition={navPosition}
          />
        )}
      </AnimatePresence>

      {/* Hold tooltip — module icons */}
      <AnimatePresence>
        {holdId && holdRect && (() => {
          const mod = MODULES.find(m => m.id === holdId);
          return mod ? (
            <NavHoldTooltip
              key={holdId}
              label={mod.label}
              phase={holdPhase}
              rect={holdRect}
              navPosition={navPosition}
            />
          ) : null;
        })()}
      </AnimatePresence>
    </div>
  );
}

// ─── App Shell ────────────────────────────────────────────────────────────────

const queryClient = new QueryClient();

function AppInner() {
  const [activeId,       setActiveId]       = useState<ModuleId>("maths");
  const [navPosition,    setNavPosition]    = useState<NavPosition>(() => loadLS("petra-nav-position", "bottom"));
  const [orderedIds,     setOrderedIds]     = useState<ModuleId[]>(() => {
    const saved = loadLS<ModuleId[] | null>("petra-ordered-ids", null);
    if (Array.isArray(saved) && saved.length > 0) return saved;
    return MODULES.map(m => m.id);
  });
  const [hiddenIds,      setHiddenIds]      = useState<ModuleId[]>(() => loadLS("petra-hidden-ids", []));
  const [settingsOpen,   setSettingsOpen]   = useState(false);
  const [settingsPinned, setSettingsPinned] = useState(() => loadLS("petra-settings-pinned", false));
  const [settingsPos,    setSettingsPos]    = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hintState, setHintState] = useState<"closed" | "question" | "open">("closed");
  const hintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep refs in sync for use inside closures
  const settingsPinnedRef = useRef(settingsPinned);
  settingsPinnedRef.current = settingsPinned;

  const settingsPosRef = useRef(settingsPos);
  settingsPosRef.current = settingsPos;

  const navPositionRef = useRef(navPosition);
  navPositionRef.current = navPosition;

  const active = MODULES.find((m) => m.id === activeId)!;

  // Persist nav position
  const handleSetNavPosition = (p: NavPosition) => {
    setNavPosition(p);
    localStorage.setItem("petra-nav-position", JSON.stringify(p));
  };

  // Persist reordered IDs (visible modules in drag order)
  const handleReorder = useCallback((ids: ModuleId[]) => {
    setOrderedIds(ids);
    localStorage.setItem("petra-ordered-ids", JSON.stringify(ids));
  }, []);

  // Toggle a module's hidden/shown state
  const handleToggleHidden = useCallback((id: ModuleId) => {
    setHiddenIds(prev => {
      const isHidden = prev.includes(id);
      const nextHidden = isHidden ? prev.filter(h => h !== id) : [...prev, id];
      localStorage.setItem("petra-hidden-ids", JSON.stringify(nextHidden));
      setOrderedIds(cur => {
        if (isHidden) {
          // Showing: append if missing
          const n = cur.includes(id) ? cur : [...cur, id];
          localStorage.setItem("petra-ordered-ids", JSON.stringify(n));
          return n;
        } else {
          // Hiding: remove from visible order
          const n = cur.filter(oid => oid !== id);
          localStorage.setItem("petra-ordered-ids", JSON.stringify(n));
          return n;
        }
      });
      return nextHidden;
    });
  }, []);

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem(SKILLS_STORAGE_KEY) ?? "{}") as Record<string, number>;
    if (!stored["maths"]) { stored["maths"] = Date.now(); localStorage.setItem(SKILLS_STORAGE_KEY, JSON.stringify(stored)); }
  }, []);

  // ── Hint: title click → "question", ? click → "open" ────────────────────────
  const toggleHint = useCallback(() => {
    // title click: closed → show ?, or close if already showing
    setHintState((s) => s === "closed" ? "question" : "closed");
    if (hintTimerRef.current) { clearTimeout(hintTimerRef.current); hintTimerRef.current = null; }
  }, []);

  const openHintContent = useCallback(() => {
    // ? click: show the RSVP content in the module, start auto-close timer
    setHintState("open");
    if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
    hintTimerRef.current = setTimeout(() => setHintState("closed"), 10000);
  }, []);

  // Close hint when module changes
  useEffect(() => {
    setHintState("closed");
    if (hintTimerRef.current) { clearTimeout(hintTimerRef.current); hintTimerRef.current = null; }
  }, [activeId]);

  // Cleanup timer on unmount
  useEffect(() => () => { if (hintTimerRef.current) clearTimeout(hintTimerRef.current); }, []);

  // Open settings: compute position from nav direction, or restore pinned position
  const openSettings = useCallback(() => {
    const pinnedPos = settingsPinnedRef.current
      ? loadLS<{ x: number; y: number } | null>("petra-settings-pos", null)
      : null;
    setSettingsPos(pinnedPos ?? computeDefaultSettingsPos(navPositionRef.current));
    setSettingsOpen(true);
  }, []);

  // Toggle settings: open if closed, close if open
  const toggleSettings = useCallback(() => {
    setSettingsOpen((prev) => {
      if (prev) return false;
      const pinnedPos = settingsPinnedRef.current
        ? loadLS<{ x: number; y: number } | null>("petra-settings-pos", null)
        : null;
      setSettingsPos(pinnedPos ?? computeDefaultSettingsPos(navPositionRef.current));
      return true;
    });
  }, []);

  // When navPosition changes while settings open + not pinned, reposition
  useEffect(() => {
    if (settingsOpen && !settingsPinned) {
      setSettingsPos(computeDefaultSettingsPos(navPosition));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navPosition]);

  // Let modules request settings open
  useEffect(() => {
    return onRequestOpenSettings(openSettings);
  }, [openSettings]);

  // ── Drag logic ──────────────────────────────────────────────────────────────
  const dragState = useRef({ mouseX: 0, mouseY: 0, posX: 0, posY: 0 });

  const handleSettingsHeaderPointerDown = useCallback((e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    dragState.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      posX:   settingsPosRef.current.x,
      posY:   settingsPosRef.current.y,
    };

    const onMove = (ev: PointerEvent) => {
      const nx = Math.max(0, Math.min(window.innerWidth  - SETTINGS_W - 4, dragState.current.posX + ev.clientX - dragState.current.mouseX));
      const ny = Math.max(0, Math.min(window.innerHeight - 80,              dragState.current.posY + ev.clientY - dragState.current.mouseY));
      setSettingsPos({ x: nx, y: ny });
    };

    const onUp = (ev: PointerEvent) => {
      const nx = Math.max(0, Math.min(window.innerWidth  - SETTINGS_W - 4, dragState.current.posX + ev.clientX - dragState.current.mouseX));
      const ny = Math.max(0, Math.min(window.innerHeight - 80,              dragState.current.posY + ev.clientY - dragState.current.mouseY));
      const finalPos = { x: nx, y: ny };
      setSettingsPos(finalPos);
      if (settingsPinnedRef.current) {
        localStorage.setItem("petra-settings-pos", JSON.stringify(finalPos));
      }
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup",   onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup",   onUp);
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

  // Click-outside closes unpinned settings
  const mainRef     = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const insideMain     = mainRef.current?.contains(target)     ?? false;
      const insideSettings = settingsRef.current?.contains(target) ?? false;
      if (insideMain && !insideSettings && !settingsPinned) {
        setSettingsOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [settingsPinned]);

  // Content padding driven by nav position
  const mainStyle: React.CSSProperties = {
    paddingBottom: navPosition === "bottom" ? "80px" : "16px",
    paddingTop:    navPosition === "top"    ? "128px" : "64px",
    paddingLeft:   navPosition === "left"   ? "80px" : "0",
    paddingRight:  navPosition === "right"  ? "80px" : "0",
  };

  return (
    <HintContext.Provider value={hintState === "open"}>
    <div ref={mainRef} className="h-[100dvh] bg-background overflow-hidden relative">
      <main className="absolute inset-0 overflow-hidden" style={mainStyle}>
        <div className="h-full flex flex-col">
          <div className="flex-1 min-h-0">
            <active.Component />
          </div>
        </div>
      </main>

      <TopToolbar
        moduleLabel={active.label}
        hintState={hintState}
        onTitleClick={toggleHint}
        onQuestionClick={openHintContent}
      />

      {/* Settings panel — positioned via drag state, animates from nav direction */}
      <AnimatePresence>
        {settingsOpen && (
          <div
            ref={settingsRef}
            style={{ position: "fixed", left: settingsPos.x, top: settingsPos.y, zIndex: 60 }}
          >
            <SettingsPanel
              onClose={() => setSettingsOpen(false)}
              pinned={settingsPinned}
              setPinned={(v) => { setSettingsPinned(v); localStorage.setItem("petra-settings-pinned", JSON.stringify(v)); }}
              navPosition={navPosition}
              setNavPosition={handleSetNavPosition}
              activeModuleId={activeId}
              navAnimOrigin={navPosition}
              onHeaderPointerDown={handleSettingsHeaderPointerDown}
            />
          </div>
        )}
      </AnimatePresence>

      <NavCapsule
        activeId={activeId}
        setActiveId={handleSetActiveId}
        orderedIds={orderedIds}
        onReorder={handleReorder}
        hiddenIds={hiddenIds}
        onToggleHidden={handleToggleHidden}
        onOpenSettings={toggleSettings}
        settingsOpen={settingsOpen}
        navPosition={navPosition}
      />
    </div>
    </HintContext.Provider>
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
