// ─── History Module ───────────────────────────────────────────────────────────
//
// Unified activity timeline — module visits and financial receipts,
// grouped by calendar day, most recent first.

import { useState, useEffect } from "react";
import {
  Hash, BrainCircuit, Lightbulb, ScrollText, Compass,
  Landmark, Mic, Dumbbell, BarChart2, PoundSterling,
  Network, RefreshCw,
} from "lucide-react";
import { loadActivityLog, type ActivityEntry } from "@/lib/activityLog";
import { RSVP } from "@/components/RSVP";

// ── Icon map ─────────────────────────────────────────────────────────────────

const MODULE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  maths:         Hash,
  memory:        BrainCircuit,
  logic:         Lightbulb,
  news:          ScrollText,
  geography:     Compass,
  politics:      Landmark,
  transcription: Mic,
  exercise:      Dumbbell,
  skills:        BarChart2,
  finance:       PoundSterling,
  spider:        Network,
};

const MODULE_HUES: Record<string, number> = {
  maths:         262,
  memory:        200,
  logic:         45,
  news:          160,
  geography:     28,
  politics:      0,
  transcription: 280,
  exercise:      150,
  skills:        320,
  finance:       45,
  spider:        262,
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function dayKey(ts: number): string {
  return new Date(ts).toLocaleDateString("en-GB", {
    weekday: "long",
    day:     "numeric",
    month:   "long",
    year:    "numeric",
  });
}

function timeStr(ts: number): string {
  return new Date(ts).toLocaleTimeString("en-GB", {
    hour:   "2-digit",
    minute: "2-digit",
  });
}

function groupByDay(entries: ActivityEntry[]): { day: string; items: ActivityEntry[] }[] {
  const map = new Map<string, ActivityEntry[]>();
  for (const e of entries) {
    const k = dayKey(e.timestamp);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(e);
  }
  return Array.from(map.entries()).map(([day, items]) => ({ day, items }));
}

// ── Entry row ─────────────────────────────────────────────────────────────────

function EntryRow({ entry }: { entry: ActivityEntry }) {
  const hue  = MODULE_HUES[entry.moduleId] ?? 0;
  const Icon = MODULE_ICONS[entry.moduleId] ?? Hash;

  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-border/15 last:border-0">
      {/* Icon */}
      <div
        className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0"
        style={{ background: `hsla(${hue} 60% 50% / 0.10)` }}
      >
        <Icon className="w-3 h-3" style={{ color: `hsl(${hue} 60% 62%)` }} />
      </div>

      {/* Label */}
      <p className="flex-1 text-xs font-mono text-foreground/60 min-w-0 truncate">
        {entry.label}
      </p>

      {/* Time */}
      <span className="text-[10px] font-mono tabular-nums text-muted-foreground/30 flex-shrink-0">
        {timeStr(entry.timestamp)}
      </span>
    </div>
  );
}

// ── Day section ───────────────────────────────────────────────────────────────

function DaySection({ day, items }: { day: string; items: ActivityEntry[] }) {
  return (
    <div className="mb-6">
      <p className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground/30 mb-2 sticky top-0 bg-background py-1">
        {day}
      </p>
      {items.map((e) => <EntryRow key={e.id} entry={e} />)}
    </div>
  );
}

// ── Module export ─────────────────────────────────────────────────────────────

const RSVP_TEXT =
  "Every visit, every receipt, every action — logged here in chronological order. " +
  "Your history shows the rhythm of your practice and spending at a glance.";

export function ModuleHistory() {
  const [log, setLog] = useState<ActivityEntry[]>([]);

  const refresh = () => setLog(loadActivityLog());

  useEffect(() => {
    refresh();
    // Refresh when tab regains focus
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);

  const groups  = groupByDay(log);
  const isEmpty = log.length === 0;

  return (
    <div className="flex flex-col h-full">

      {/* ── Header ── */}
      <div className="px-8 py-6 border-b border-border/30">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground/80">History</h1>
            <p className="text-xs text-muted-foreground/50 mt-0.5 font-mono">
              Activity log · {log.length} events
            </p>
          </div>
          <button
            onClick={refresh}
            title="Refresh"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground/40 hover:text-muted-foreground/70 hover:bg-secondary transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="mt-4">
          <RSVP text={RSVP_TEXT} />
        </div>
      </div>

      {/* ── Timeline ── */}
      <div className="flex-1 overflow-y-auto px-8 py-4">
        {isEmpty ? (
          <div className="text-center py-12">
            <p className="text-xs font-mono text-muted-foreground/30">
              No activity yet — start using modules to build your history
            </p>
          </div>
        ) : (
          groups.map(({ day, items }) => (
            <DaySection key={day} day={day} items={items} />
          ))
        )}
      </div>
    </div>
  );
}
