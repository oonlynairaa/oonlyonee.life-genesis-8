// ─── Skill Map Module ─────────────────────────────────────────────────────────
// Shows a clean spider at rest. Click → full skill web expands.
// Auto-collapses after 20 s. Skills derived from modules, not module names.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  { id: "executive",  label: "Executive",  hue: 292, measurable: true,  subs: ["Planning", "Follow-through"] },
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
  width, height, expanded, onCentreClick, execStrength,
}: {
  width: number; height: number;
  expanded: boolean;
  onCentreClick: () => void;
  execStrength: number; // 0..1 — grows with lifetime completed Task List steps
}) {
  // Graded pathways: skills whose strength is EARNED rather than binary. The
  // Executive pathway thickens/brightens as tasks get completed in Task List.
  const strengthOf = (id: string): number | null => (id === "executive" ? execStrength : null);
  const cx = width  / 2;
  const cy = height / 2;
  const minD = Math.min(width, height);
  const R1   = minD * 0.27;   // skill-node ring radius
  const R2   = minD * 0.43;   // sub-node ring radius
  const N    = SKILLS.length;
  const step = 360 / N;

  // ── Mouse-reactive silk ─────────────────────────────────────────────────────
  // The cursor tugs nearby strands toward it like a finger on a real web. React
  // renders the RESTING web once; the warp runs imperatively in a rAF loop that
  // patches SVG attributes directly (no re-renders in the hot path — re-rendering
  // ~150 framer elements per frame can't hold 60fps). A virtual mouse lerps
  // toward the real one for a springy lag, and strength decays when the mouse
  // leaves OR goes quiet (>1.2s), so the silk always settles back to rest.
  type Pt = { x: number; y: number };
  const svgRef    = useRef<SVGSVGElement>(null);
  const targetRef = useRef<{ x: number; y: number; at: number } | null>(null);
  const simRef    = useRef({ x: 0, y: 0, s: 0 });
  const rafRef    = useRef(0);

  // Rest geometry (pure function of the container size)
  const RINGS = 4;
  const geo = useMemo(() => ({
    skill:  SKILLS.map((_, i) => radialPt(cx, cy, R1, i * step)),
    subs:   SKILLS.map((skill, i) => {
      const pa = i * step, spread = 13, half = ((skill.subs.length - 1) * spread) / 2;
      return skill.subs.map((_, j) => radialPt(cx, cy, R2, pa - half + j * spread));
    }),
    rings:  Array.from({ length: RINGS }, (_, ri) => R1 * 0.18 + ri * (R1 * 0.29)),
    spokes: SKILLS.map((_, i) => radialPt(cx, cy, R2 * 1.06, i * step)),
  }), [cx, cy, R1, R2, step]);

  const ID = (p: Pt) => p;
  // Ring outline through warped vertices AND edge midpoints, so edges bend too.
  const ringPoints = useCallback((r: number, W: (p: Pt) => Pt) => {
    const pts: string[] = [];
    for (let i = 0; i < N; i++) {
      const a = radialPt(cx, cy, r, i * step);
      const b = radialPt(cx, cy, r, ((i + 1) % N) * step);
      const wa = W(a); pts.push(`${wa.x},${wa.y}`);
      const wm = W({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); pts.push(`${wm.x},${wm.y}`);
    }
    return pts.join(" ");
  }, [cx, cy, N, step]);
  // A quadratic that passes THROUGH the warped midpoint, so strands visibly bend.
  const bentPath = useCallback((a: Pt, b: Pt, W: (p: Pt) => Pt) => {
    const mid = W({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const c = { x: 2 * mid.x - (a.x + b.x) / 2, y: 2 * mid.y - (a.y + b.y) / 2 };
    return `M ${a.x} ${a.y} Q ${c.x} ${c.y} ${b.x} ${b.y}`;
  }, []);

  const kick = useCallback(() => {
    if (rafRef.current) return;
    const WARP_R = minD * 0.38, WARP_PULL = 16;
    const loop = () => {
      const svg = svgRef.current;
      if (!svg) { rafRef.current = 0; return; }
      const t     = targetRef.current;
      const fresh = !!t && performance.now() - t.at < 1200;
      const cur   = simRef.current;
      const s = cur.s + (((fresh ? 1 : 0) - cur.s) * 0.14);
      const x = fresh && t ? cur.x + (t.x - cur.x) * 0.22 : cur.x;
      const y = fresh && t ? cur.y + (t.y - cur.y) * 0.22 : cur.y;
      const done = !fresh && s < 0.008;
      simRef.current = { x, y, s: done ? 0 : s };

      const W: (p: Pt) => Pt = done ? ID : (p) => {
        const dx = x - p.x, dy = y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > WARP_R || dist < 1) return p;
        const f = (1 - dist / WARP_R) ** 2 * WARP_PULL * s;
        return { x: p.x + (dx / dist) * f, y: p.y + (dy / dist) * f };
      };

      // Patch the strands + node positions in place (identity W restores rest).
      svg.querySelectorAll<SVGPolygonElement>("[data-w-ring]").forEach(el =>
        el.setAttribute("points", ringPoints(geo.rings[+el.dataset.wRing!], W)));
      svg.querySelectorAll<SVGPathElement>("[data-w-spoke]").forEach(el =>
        el.setAttribute("d", bentPath({ x: cx, y: cy }, W(geo.spokes[+el.dataset.wSpoke!]), W)));
      svg.querySelectorAll<SVGPathElement>("[data-w-cl]").forEach(el =>
        el.setAttribute("d", bentPath({ x: cx, y: cy }, W(geo.skill[+el.dataset.wCl!]), W)));
      svg.querySelectorAll<SVGLineElement>("[data-w-sl]").forEach(el => {
        const [i, j] = el.dataset.wSl!.split("-").map(Number);
        const a = W(geo.skill[i]), b = W(geo.subs[i][j]);
        el.setAttribute("x1", String(a.x)); el.setAttribute("y1", String(a.y));
        el.setAttribute("x2", String(b.x)); el.setAttribute("y2", String(b.y));
      });
      svg.querySelectorAll<SVGGElement>("[data-w-sub]").forEach(el => {
        const [i, j] = el.dataset.wSub!.split("-").map(Number);
        const o = geo.subs[i][j], p = W(o);
        el.setAttribute("transform", `translate(${p.x - o.x} ${p.y - o.y})`);
      });
      svg.querySelectorAll<SVGGElement>("[data-w-skill]").forEach(el => {
        const o = geo.skill[+el.dataset.wSkill!], p = W(o);
        el.setAttribute("transform", `translate(${p.x - o.x} ${p.y - o.y})`);
      });

      rafRef.current = done ? 0 : requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  }, [geo, minD, cx, cy, ringPoints, bentPath]);
  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const skillPos = geo.skill;
  const subPos   = geo.subs;
  const webRings = geo.rings;

  const ease = [0.16, 1, 0.3, 1] as const;
  const dur  = 0.65;

  return (
    <svg
      ref={svgRef}
      width={width} height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ display: "block" }}
      onMouseMove={expanded ? (e) => {
        const r = svgRef.current?.getBoundingClientRect();
        if (!r) return;
        const p = { x: e.clientX - r.x, y: e.clientY - r.y, at: performance.now() };
        // seed the virtual mouse AT the cursor when the web is at rest, so the
        // first tug starts under the pointer instead of lerping in from afar
        if (simRef.current.s < 0.01) simRef.current = { x: p.x, y: p.y, s: 0 };
        targetRef.current = p;
        kick();
      } : undefined}
      onMouseLeave={expanded ? () => { targetRef.current = null; kick(); } : undefined}
    >
      {/* ── Web rings ── */}
      {webRings.map((r, ri) => (
        <motion.polygon
          key={ri}
          data-w-ring={ri}
          points={ringPoints(r, ID)}
          fill="none"
          stroke="hsl(0 0% 100% / 0.05)"
          strokeWidth="1"
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: expanded ? 1 : 0, scale: expanded ? 1 : 0 }}
          transition={{ duration: dur, delay: ri * 0.07, ease }}
          style={{ transformOrigin: `${cx}px ${cy}px` }}
        />
      ))}

      {/* ── Spokes (centre → edge) — bend through their warped midpoint ── */}
      {SKILLS.map((_, i) => (
        <motion.path
          key={i}
          data-w-spoke={i}
          d={bentPath({ x: cx, y: cy }, geo.spokes[i], ID)}
          fill="none"
          stroke="hsl(0 0% 100% / 0.04)"
          strokeWidth="1"
          initial={{ opacity: 0 }}
          animate={{ opacity: expanded ? 1 : 0 }}
          transition={{ duration: 0.4, delay: 0.18 + i * 0.04, ease }}
        />
      ))}

      {/* ── Lines: centre → skill node — bend through their warped midpoint.
             Graded pathways (Executive) thicken + brighten with earned strength. ── */}
      {SKILLS.map((skill, i) => {
        const s = strengthOf(skill.id);
        return (
          <motion.path
            key={`cl-${i}`}
            data-w-cl={i}
            d={bentPath({ x: cx, y: cy }, skillPos[i], ID)}
            fill="none"
            stroke={s !== null
              ? `hsl(${skill.hue} 65% 58% / ${0.2 + 0.55 * s})`
              : skill.measurable
                ? `hsl(${skill.hue} 60% 55% / 0.55)`
                : `hsl(0 0% 55% / 0.22)`}
            strokeWidth={s !== null ? 1.2 + 2.6 * s : (skill.measurable ? 1.8 : 1.2)}
            initial={{ opacity: 0, pathLength: 0 }}
            animate={{ opacity: expanded ? 1 : 0, pathLength: expanded ? 1 : 0 }}
            transition={{ duration: 0.55, delay: 0.1 + i * 0.05, ease }}
          />
        );
      })}

      {/* ── Lines: skill node → sub-nodes ── */}
      {SKILLS.map((skill, i) =>
        skill.subs.map((_, j) => (
          <motion.line
            key={`sl-${i}-${j}`}
            data-w-sl={`${i}-${j}`}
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
              <g data-w-sub={`${i}-${j}`}>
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
              </g>
            </motion.g>
          );
        })
      )}

      {/* ── Skill nodes — graded pathways glow brighter as their strength grows ── */}
      {SKILLS.map((skill, i) => {
        const p  = skillPos[i];
        const al = labelAlign(i * step, 28);
        const s  = strengthOf(skill.id);
        return (
          <motion.g
            key={`sk-${i}`}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: expanded ? 1 : 0, scale: expanded ? 1 : 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 22, delay: 0.18 + i * 0.06 }}
            style={{ transformOrigin: `${p.x}px ${p.y}px` }}
          >
            <g data-w-skill={i}>
            {/* halo */}
            <circle
              cx={p.x} cy={p.y} r={19}
              fill={s !== null
                ? `hsl(${skill.hue} 60% 30% / ${0.05 + 0.22 * s})`
                : skill.measurable
                  ? `hsl(${skill.hue} 60% 30% / 0.14)`
                  : `hsl(0 0% 20% / 0.08)`}
              stroke={s !== null
                ? `hsl(${skill.hue} 55% 55% / ${0.1 + 0.32 * s})`
                : skill.measurable
                  ? `hsl(${skill.hue} 55% 55% / 0.22)`
                  : `hsl(0 0% 50% / 0.12)`}
              strokeWidth="1"
            />
            {/* dot */}
            <circle
              cx={p.x} cy={p.y} r={7}
              fill={s !== null
                ? `hsl(${skill.hue} 65% 45% / ${0.35 + 0.6 * s})`
                : skill.measurable
                  ? `hsl(${skill.hue} 65% 45% / 0.9)`
                  : `hsl(0 0% 28% / 0.75)`}
              stroke={s !== null
                ? `hsl(${skill.hue} 70% 72% / ${0.4 + 0.6 * s})`
                : skill.measurable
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
              fill={s !== null
                ? `hsl(${skill.hue} 60% 82% / ${0.5 + 0.5 * s})`
                : skill.measurable
                  ? `hsl(${skill.hue} 60% 82%)`
                  : `hsl(0 0% 50%)`}
            >
              {skill.label}
            </text>
            </g>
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

// Lifetime completed Task List steps — written by ModuleTasks, feeds the
// Executive pathway. Saturating curve: ~63% strength at 12 completions.
const COMPLETED_KEY = "petra-tasks-completed-total";
const readCompleted = () => parseInt(localStorage.getItem(COMPLETED_KEY) ?? "0", 10) || 0;

export function ModuleSpider() {
  const hintOpen     = useHint();
  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef     = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [dims,     setDims]     = useState({ w: 800, h: 600 });
  const [expanded, setExpanded] = useState(false);

  // Executive pathway strength — live: updates the moment a task is checked
  // (ModuleTasks dispatches petra-tasks-completed; both cards stay mounted).
  const [tasksDone, setTasksDone] = useState(readCompleted);
  useEffect(() => {
    const h = (e: Event) => setTasksDone((e as CustomEvent<number>).detail ?? readCompleted());
    window.addEventListener("petra-tasks-completed", h);
    return () => window.removeEventListener("petra-tasks-completed", h);
  }, []);
  const execStrength = 1 - Math.exp(-tasksDone / 12);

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
            execStrength={execStrength}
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
