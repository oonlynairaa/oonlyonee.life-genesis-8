// ─── Skill Map Module ─────────────────────────────────────────────────────────
// Shows a clean spider at rest. Click → full skill web expands.
// Auto-collapses after 20 s. Skills derived from modules, not module names.

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { RSVP } from "@/components/RSVP";
import { useHint } from "@/contexts/HintContext";

const DESCRIPTION =
  "Skill Map — the skills you build from each module. Measurable skills are highlighted; others are greyed until they can be tracked.";

// ── Skills ────────────────────────────────────────────────────────────────────
// measurable = score-trackable right now (only Arithmetic via Maths).
// Everything else is greyed out — built but not yet measurable.

const SKILLS = [
  { id: "arithmetic", label: "Arithmetic", hue: 262, measurable: true,  subs: ["Addition", "Subtraction", "Multiplication", "Division"] },
  { id: "rhythm",     label: "Rhythm",     hue: 175, measurable: false, subs: ["Tempo", "Melody"] },
  { id: "memory",     label: "Memory",     hue: 200, measurable: false, subs: ["Sequences", "Patterns"] },
  { id: "reasoning",  label: "Reasoning",  hue:  48, measurable: false, subs: ["Deduction", "Inference"] },
  { id: "geography",  label: "Geography",  hue: 120, measurable: false, subs: ["Landmarks", "Routes"] },
  { id: "listening",  label: "Listening",  hue: 280, measurable: false, subs: ["Dictation", "Comprehension"] },
  { id: "fitness",    label: "Fitness",    hue: 150, measurable: false, subs: ["Strength", "Endurance"] },
  { id: "finance",    label: "Finance",    hue:  55, measurable: false, subs: ["Budgeting", "Analysis"] },
  { id: "history",    label: "History",    hue:  25, measurable: false, subs: ["Timeline", "Events"] },
  { id: "drawing",    label: "Drawing",    hue: 320, measurable: false, subs: ["Freehand", "Composition"] },
] as const;

// ── Geometry helpers ──────────────────────────────────────────────────────────

function radialPt(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg - 90) * (Math.PI / 180);
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function labelAlign(deg: number, pushPx: number): { dx: number; dy: number; anchor: "middle" | "start" | "end" } {
  const a = ((deg % 360) + 360) % 360;
  const rad = (a - 90) * (Math.PI / 180);
  const dx = Math.cos(rad) * pushPx;
  const dy = Math.sin(rad) * pushPx;
  const anchor: "middle" | "start" | "end" =
    dx > 4 ? "start" : dx < -4 ? "end" : "middle";
  return { dx, dy, anchor };
}

// ── Spider SVG (centre piece) ─────────────────────────────────────────────────

function SpiderBody({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 36 36"
      fill="none" stroke="currentColor"
      strokeLinecap="round" strokeLinejoin="round"
    >
      <ellipse cx="18" cy="22" rx="5.5" ry="6.5" strokeWidth="1.4" />
      <circle  cx="18" cy="13" r="4" strokeWidth="1.4" />
      <circle  cx="16.2" cy="12.2" r="0.9" fill="currentColor" stroke="none" />
      <circle  cx="19.8" cy="12.2" r="0.9" fill="currentColor" stroke="none" />
      <path d="M13.5 15 Q8 12 4 9"   strokeWidth="1.2" />
      <path d="M13.2 17 Q7 16 3 15"  strokeWidth="1.2" />
      <path d="M13.2 19 Q7 20 3 21"  strokeWidth="1.2" />
      <path d="M13.5 21 Q8 25 5 29"  strokeWidth="1.2" />
      <path d="M22.5 15 Q28 12 32 9"  strokeWidth="1.2" />
      <path d="M22.8 17 Q29 16 33 15" strokeWidth="1.2" />
      <path d="M22.8 19 Q29 20 33 21" strokeWidth="1.2" />
      <path d="M22.5 21 Q28 25 31 29" strokeWidth="1.2" />
    </svg>
  );
}

// ── Nav-bar icon (exported) ───────────────────────────────────────────────────

export function SpiderIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36" className={className}
      fill="none" stroke="currentColor"
      strokeLinecap="round" strokeLinejoin="round"
    >
      <ellipse cx="18" cy="22" rx="5.5" ry="6.5" strokeWidth="1.6" />
      <circle  cx="18" cy="13" r="4" strokeWidth="1.6" />
      <circle  cx="16.2" cy="12.2" r="0.9" fill="currentColor" stroke="none" />
      <circle  cx="19.8" cy="12.2" r="0.9" fill="currentColor" stroke="none" />
      <path d="M13.5 15 Q8 12 4 9"   strokeWidth="1.3" />
      <path d="M13.2 17 Q7 16 3 15"  strokeWidth="1.3" />
      <path d="M13.2 19 Q7 20 3 21"  strokeWidth="1.3" />
      <path d="M13.5 21 Q8 25 5 29"  strokeWidth="1.3" />
      <path d="M22.5 15 Q28 12 32 9"  strokeWidth="1.3" />
      <path d="M22.8 17 Q29 16 33 15" strokeWidth="1.3" />
      <path d="M22.8 19 Q29 20 33 21" strokeWidth="1.3" />
      <path d="M22.5 21 Q28 25 31 29" strokeWidth="1.3" />
    </svg>
  );
}

// ── SVG web ───────────────────────────────────────────────────────────────────

function SkillWeb({
  width, height, expanded, onCentreClick,
}: {
  width: number; height: number;
  expanded: boolean;
  onCentreClick: () => void;
}) {
  const cx = width  / 2;
  const cy = height / 2;
  const minD = Math.min(width, height);
  const R1   = minD * 0.27;   // skill-node ring radius
  const R2   = minD * 0.43;   // sub-node ring radius
  const N    = SKILLS.length;
  const step = 360 / N;

  const skillPos = SKILLS.map((_, i) => radialPt(cx, cy, R1, i * step));

  const subPos = SKILLS.map((skill, i) => {
    const pa = i * step;
    const spread  = 13;
    const half    = ((skill.subs.length - 1) * spread) / 2;
    return skill.subs.map((_, j) => radialPt(cx, cy, R2, pa - half + j * spread));
  });

  // Web rings (polygon outlines)
  const RINGS = 4;
  const webRings = Array.from({ length: RINGS }, (_, ri) => R1 * 0.18 + ri * (R1 * 0.29));

  const ease = [0.16, 1, 0.3, 1];
  const dur  = 0.65;

  return (
    <svg
      width={width} height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ display: "block" }}
    >
      {/* ── Web rings ── */}
      {webRings.map((r, ri) => (
        <motion.polygon
          key={ri}
          points={SKILLS.map((_, i) => { const p = radialPt(cx, cy, r, i * step); return `${p.x},${p.y}`; }).join(" ")}
          fill="none"
          stroke="hsl(0 0% 100% / 0.05)"
          strokeWidth="1"
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: expanded ? 1 : 0, scale: expanded ? 1 : 0 }}
          transition={{ duration: dur, delay: ri * 0.07, ease }}
          style={{ transformOrigin: `${cx}px ${cy}px` }}
        />
      ))}

      {/* ── Spokes (centre → edge) ── */}
      {SKILLS.map((_, i) => {
        const outer = radialPt(cx, cy, R2 * 1.06, i * step);
        return (
          <motion.line
            key={i}
            x1={cx} y1={cy} x2={outer.x} y2={outer.y}
            stroke="hsl(0 0% 100% / 0.04)"
            strokeWidth="1"
            initial={{ opacity: 0 }}
            animate={{ opacity: expanded ? 1 : 0 }}
            transition={{ duration: 0.4, delay: 0.18 + i * 0.04, ease }}
          />
        );
      })}

      {/* ── Lines: centre → skill node ── */}
      {SKILLS.map((skill, i) => (
        <motion.line
          key={`cl-${i}`}
          x1={cx} y1={cy}
          x2={skillPos[i].x} y2={skillPos[i].y}
          stroke={skill.measurable
            ? `hsl(${skill.hue} 60% 55% / 0.55)`
            : `hsl(0 0% 55% / 0.22)`}
          strokeWidth={skill.measurable ? 1.8 : 1.2}
          initial={{ opacity: 0, pathLength: 0 }}
          animate={{ opacity: expanded ? 1 : 0, pathLength: expanded ? 1 : 0 }}
          transition={{ duration: 0.55, delay: 0.1 + i * 0.05, ease }}
        />
      ))}

      {/* ── Lines: skill node → sub-nodes ── */}
      {SKILLS.map((skill, i) =>
        skill.subs.map((_, j) => (
          <motion.line
            key={`sl-${i}-${j}`}
            x1={skillPos[i].x} y1={skillPos[i].y}
            x2={subPos[i][j].x} y2={subPos[i][j].y}
            stroke={skill.measurable
              ? `hsl(${skill.hue} 55% 50% / 0.3)`
              : `hsl(0 0% 50% / 0.13)`}
            strokeWidth="1"
            initial={{ opacity: 0 }}
            animate={{ opacity: expanded ? 1 : 0 }}
            transition={{ duration: 0.4, delay: 0.38 + i * 0.05 + j * 0.03, ease }}
          />
        ))
      )}

      {/* ── Sub-nodes ── */}
      {SKILLS.map((skill, i) =>
        skill.subs.map((sub, j) => {
          const p = subPos[i][j];
          const subAngle = i * step - (((skill.subs.length - 1) * 13) / 2) + j * 13;
          const al = labelAlign(subAngle, 13);
          return (
            <motion.g
              key={`sn-${i}-${j}`}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: expanded ? 1 : 0, scale: expanded ? 1 : 0 }}
              transition={{ duration: 0.35, delay: 0.48 + i * 0.05 + j * 0.03, ease }}
              style={{ transformOrigin: `${p.x}px ${p.y}px` }}
            >
              <circle
                cx={p.x} cy={p.y} r={3.5}
                fill={skill.measurable
                  ? `hsl(${skill.hue} 50% 40% / 0.65)`
                  : `hsl(0 0% 28% / 0.55)`}
                stroke={skill.measurable
                  ? `hsl(${skill.hue} 60% 65% / 0.65)`
                  : `hsl(0 0% 58% / 0.22)`}
                strokeWidth="1"
              />
              <text
                x={p.x + al.dx}
                y={p.y + al.dy}
                textAnchor={al.anchor}
                dominantBaseline="middle"
                fontSize="7.5"
                fontFamily="monospace"
                fill={skill.measurable
                  ? `hsl(${skill.hue} 45% 72%)`
                  : `hsl(0 0% 48%)`}
              >
                {sub}
              </text>
            </motion.g>
          );
        })
      )}

      {/* ── Skill nodes ── */}
      {SKILLS.map((skill, i) => {
        const p  = skillPos[i];
        const al = labelAlign(i * step, 28);
        return (
          <motion.g
            key={`sk-${i}`}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: expanded ? 1 : 0, scale: expanded ? 1 : 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 22, delay: 0.18 + i * 0.06 }}
            style={{ transformOrigin: `${p.x}px ${p.y}px` }}
          >
            {/* halo */}
            <circle
              cx={p.x} cy={p.y} r={19}
              fill={skill.measurable
                ? `hsl(${skill.hue} 60% 30% / 0.14)`
                : `hsl(0 0% 20% / 0.08)`}
              stroke={skill.measurable
                ? `hsl(${skill.hue} 55% 55% / 0.22)`
                : `hsl(0 0% 50% / 0.12)`}
              strokeWidth="1"
            />
            {/* dot */}
            <circle
              cx={p.x} cy={p.y} r={7}
              fill={skill.measurable
                ? `hsl(${skill.hue} 65% 45% / 0.9)`
                : `hsl(0 0% 28% / 0.75)`}
              stroke={skill.measurable
                ? `hsl(${skill.hue} 70% 72%)`
                : `hsl(0 0% 58% / 0.35)`}
              strokeWidth="1.5"
            />
            {/* label */}
            <text
              x={p.x + al.dx}
              y={p.y + al.dy}
              textAnchor={al.anchor}
              dominantBaseline="middle"
              fontSize="10.5"
              fontWeight="600"
              fontFamily="monospace"
              fill={skill.measurable
                ? `hsl(${skill.hue} 60% 82%)`
                : `hsl(0 0% 50%)`}
            >
              {skill.label}
            </text>
          </motion.g>
        );
      })}

      {/* ── Centre: spider (always visible, clickable) ── */}
      <motion.g
        onClick={onCentreClick}
        style={{ cursor: "pointer", transformOrigin: `${cx}px ${cy}px` }}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
      >
        {/* bg circle */}
        <circle
          cx={cx} cy={cy} r={32}
          fill="hsl(262 35% 10%)"
          stroke="hsl(262 50% 50% / 0.45)"
          strokeWidth="1.5"
        />
        {/* subtle pulse ring when collapsed */}
        {!expanded && (
          <motion.circle
            cx={cx} cy={cy} r={38}
            fill="none"
            stroke="hsl(262 50% 50% / 0.15)"
            strokeWidth="1"
            animate={{ r: [36, 44, 36], opacity: [0.2, 0, 0.2] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          />
        )}
        {/* spider */}
        <foreignObject
          x={cx - 18} y={cy - 19}
          width={36}   height={36}
          style={{ overflow: "visible", pointerEvents: "none" }}
        >
          <div
            style={{
              width: 36, height: 36,
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "hsl(262 70% 75%)",
            }}
          >
            <SpiderBody size={32} />
          </div>
        </foreignObject>
      </motion.g>

      {/* ── "tap to explore" hint when collapsed ── */}
      {!expanded && (
        <motion.text
          x={cx} y={cy + 50}
          textAnchor="middle"
          fontSize="9"
          fontFamily="monospace"
          fill="hsl(0 0% 38%)"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          tap to explore
        </motion.text>
      )}
    </svg>
  );
}

// ── Module ────────────────────────────────────────────────────────────────────

export function ModuleSpider() {
  const hintOpen     = useHint();
  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef     = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [dims,     setDims]     = useState({ w: 800, h: 600 });
  const [expanded, setExpanded] = useState(false);

  // Measure container
  useEffect(() => {
    const update = () => {
      if (!containerRef.current) return;
      const r = containerRef.current.getBoundingClientRect();
      setDims({ w: r.width, h: r.height });
    };
    update();
    const ro = new ResizeObserver(update);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // Click spider → expand and start 20 s collapse timer
  const handleCentreClick = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setExpanded(true);
    timerRef.current = setTimeout(() => setExpanded(false), 20_000);
  }, []);

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  return (
    <div className="flex flex-col h-full">
      <div ref={containerRef} className="flex-1 overflow-hidden relative">
        {dims.w > 0 && (
          <SkillWeb
            width={dims.w}
            height={dims.h}
            expanded={expanded}
            onCentreClick={handleCentreClick}
          />
        )}

        {hintOpen && (
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 w-full max-w-xs px-4">
            <RSVP text={DESCRIPTION} className="opacity-60" />
          </div>
        )}
      </div>
    </div>
  );
}
