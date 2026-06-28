// ─── Skills Module ─────────────────────────────────────────────────────────────
//
// Shows a retention bar for each module based on the Ebbinghaus forgetting curve.
// R = e^(-t / S)  where t = days elapsed, S = stability (module-specific).
// Bars are updated live; last-practiced timestamps come from localStorage.

import { useState, useEffect } from "react";
import {
  Hash, BrainCircuit, Lightbulb, ScrollText,
  Compass, Landmark, Mic,
} from "lucide-react";
import { RSVP } from "@/components/RSVP";

const STORAGE_KEY = "petra-module-last-practiced";

interface SkillDef {
  id:        string;
  label:     string;
  Icon:      React.ComponentType<{ className?: string }>;
  stability: number; // days until ~63 % forgotten
  hue:       number; // HSL hue for the bar accent
  description: string;
}

const SKILL_DEFS: SkillDef[] = [
  {
    id: "maths", label: "Maths", Icon: Hash, stability: 5, hue: 262,
    description: "Mental arithmetic — addition, subtraction, multiplication, and division under pressure.",
  },
  {
    id: "memory", label: "Memory", Icon: BrainCircuit, stability: 3, hue: 200,
    description: "Working memory sequences, patterns, and recall — short-term retention sharpener.",
  },
  {
    id: "logic", label: "Logic", Icon: Lightbulb, stability: 7, hue: 45,
    description: "Deductive and inductive reasoning — spotting patterns and solving logical puzzles.",
  },
  {
    id: "news", label: "Patch", Icon: ScrollText, stability: 14, hue: 150,
    description: "Current affairs and updates — staying aware of world events.",
  },
  {
    id: "geography", label: "Navigate", Icon: Compass, stability: 10, hue: 28,
    description: "Transport networks, routes, and spatial awareness — knowing how to get around.",
  },
  {
    id: "politics", label: "Politics", Icon: Landmark, stability: 7, hue: 0,
    description: "Political structures and current events — understanding how decisions are made.",
  },
  {
    id: "transcription", label: "Voice", Icon: Mic, stability: 5, hue: 280,
    description: "Speech and transcription practice — improving listening and verbal accuracy.",
  },
];

// ── Helpers ──────────────────────────────────────────────────────────────────

function loadTimestamps(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function getRetention(ts: number | undefined, stabilityDays: number): number {
  if (!ts) return 0;
  const elapsedDays = (Date.now() - ts) / 86_400_000;
  return Math.exp(-elapsedDays / stabilityDays);
}

function formatAgo(ts: number | undefined): string {
  if (!ts) return "Never practiced";
  const diff  = Date.now() - ts;
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);
  const weeks = Math.floor(days / 7);
  if (mins  < 2)  return "Just now";
  if (mins  < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days  < 7)  return `${days}d ago`;
  return `${weeks}w ago`;
}

// ── SkillRow ─────────────────────────────────────────────────────────────────

function SkillRow({ skill, ts }: { skill: SkillDef; ts: number | undefined }) {
  const retention   = getRetention(ts, skill.stability);
  const pct         = Math.round(retention * 100);
  const practiced   = !!ts;

  // Color: green → amber → red based on retention
  const barColor =
    !practiced   ? "hsl(0 0% 25%)"
    : pct > 65   ? `hsl(${skill.hue} 70% 55%)`
    : pct > 35   ? "hsl(38 85% 55%)"
    :              "hsl(0 70% 55%)";

  const labelColor =
    !practiced ? "text-muted-foreground/40"
    : pct > 65 ? "text-foreground/80"
    : pct > 35 ? "text-amber-400/80"
    :            "text-red-400/80";

  return (
    <div className="flex flex-col gap-2 py-3 border-b border-border/30 last:border-0">
      <div className="flex items-center justify-between gap-3">
        {/* Left: icon + name */}
        <div className="flex items-center gap-2.5">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{
              background: practiced
                ? `hsla(${skill.hue} 60% 50% / 0.12)`
                : "hsla(0 0% 50% / 0.06)",
            }}
          >
            <skill.Icon
              className="w-3.5 h-3.5"
              style={{ color: practiced ? `hsl(${skill.hue} 65% 60%)` : "hsl(0 0% 40%)" }}
            />
          </div>
          <span className={`text-sm font-semibold font-mono ${labelColor}`}>
            {skill.label}
          </span>
        </div>

        {/* Right: pct + time ago */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono tabular-nums text-muted-foreground/40">
            {formatAgo(ts)}
          </span>
          <span
            className="text-[10px] font-mono tabular-nums w-7 text-right"
            style={{ color: practiced ? barColor : "hsl(0 0% 35%)" }}
          >
            {practiced ? `${pct}%` : "—"}
          </span>
        </div>
      </div>

      {/* Retention bar */}
      <div className="relative w-full h-[3px] bg-secondary rounded-full overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-all duration-700"
          style={{
            width: `${pct}%`,
            background: barColor,
            boxShadow: practiced ? `0 0 6px 1px ${barColor}40` : "none",
          }}
        />
      </div>

      {/* Decay hint */}
      {practiced && (
        <p className="text-[10px] text-muted-foreground/30 font-mono">
          ~50% retained after {Math.round(skill.stability * 0.693)}d without practice
        </p>
      )}
    </div>
  );
}

// ── Module export ─────────────────────────────────────────────────────────────

const RSVP_TEXT =
  "Your skills decay naturally over time without practice — just like memory. " +
  "Each bar shows your estimated retention based on how recently you used that module. " +
  "Return to a skill before it fades to keep the bar high.";

export function ModuleSkills() {
  const [timestamps, setTimestamps] = useState<Record<string, number>>(loadTimestamps);

  // Refresh every minute so bars update live
  useEffect(() => {
    setTimestamps(loadTimestamps());
    const id = setInterval(() => setTimestamps(loadTimestamps()), 60_000);
    return () => clearInterval(id);
  }, []);

  // Sort: practiced first (desc by retention), then unpracticed
  const sorted = [...SKILL_DEFS].sort((a, b) => {
    const ra = timestamps[a.id] ?? 0;
    const rb = timestamps[b.id] ?? 0;
    if (ra === 0 && rb === 0) return 0;
    if (ra === 0) return 1;
    if (rb === 0) return -1;
    return rb - ra; // most recent first
  });

  const practicedCount = SKILL_DEFS.filter((s) => timestamps[s.id]).length;
  const avgRetention =
    practicedCount === 0
      ? 0
      : Math.round(
          (SKILL_DEFS.filter((s) => timestamps[s.id])
            .reduce((sum, s) => sum + getRetention(timestamps[s.id], s.stability), 0) /
            practicedCount) *
            100
        );

  return (
    <div className="flex flex-col h-full">
      {/* ── Header ── */}
      <div className="px-8 py-6 border-b border-border/30">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground/80">Skills</h1>
            <p className="text-xs text-muted-foreground/50 mt-0.5 font-mono">
              Retention tracker · {practicedCount} active
            </p>
          </div>

          {/* Average retention badge */}
          {practicedCount > 0 && (
            <div className="flex flex-col items-end gap-0.5">
              <span className="text-2xl font-bold font-mono tabular-nums text-foreground/60">
                {avgRetention}
                <span className="text-sm text-muted-foreground/40">%</span>
              </span>
              <span className="text-[10px] font-mono text-muted-foreground/30">avg retention</span>
            </div>
          )}
        </div>

        {/* RSVP intro */}
        <div className="mt-4">
          <RSVP text={RSVP_TEXT} />
        </div>
      </div>

      {/* ── Skill list ── */}
      <div className="flex-1 overflow-y-auto px-8 py-2">
        {sorted.map((skill) => (
          <SkillRow key={skill.id} skill={skill} ts={timestamps[skill.id]} />
        ))}
      </div>

      {/* ── Footer note ── */}
      <div className="px-8 py-3 border-t border-border/20">
        <p className="text-[10px] font-mono text-muted-foreground/25 text-center">
          Bars update when you visit each module · Based on Ebbinghaus forgetting curve
        </p>
      </div>
    </div>
  );
}
