// ─── Spider / Brain Map Module ────────────────────────────────────────────────
//
// Radial SVG diagram — spider in centre, modules as first-level nodes,
// sub-components as second-level nodes.  Purely visual, not interactive.

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { RSVP } from "@/components/RSVP";
import { useHint } from "@/contexts/HintContext";

const DESCRIPTION =
  "Brain Map — a radial diagram showing every module and its sub-skills. Use it to see how everything you practice connects and where your knowledge has grown.";

// ── Data ──────────────────────────────────────────────────────────────────────

const NODES = [
  {
    id: "maths", label: "Maths", hue: 262,
    subs: ["Addition", "Subtraction", "Multiplication", "Division", "Easy / Med / Hard"],
  },
  {
    id: "memory", label: "Memory", hue: 200,
    subs: ["Sequences", "Patterns", "Recall"],
  },
  {
    id: "logic", label: "Logic", hue: 45,
    subs: ["Deductive", "Inductive", "Pattern Recognition"],
  },
  {
    id: "navigate", label: "Navigate", hue: 28,
    subs: ["World", "Home", "Transport", "Network", "Routes", "Speed Cameras"],
  },
  {
    id: "exercise", label: "Exercise", hue: 150,
    subs: ["Gym", "Calisthenics", "Push", "Pull", "Legs", "Core", "Skills"],
  },
  {
    id: "voice", label: "Voice", hue: 280,
    subs: ["Transcription", "Speech"],
  },
  {
    id: "politics", label: "Politics", hue: 0,
    subs: ["Government", "Policy", "Current Affairs"],
  },
  {
    id: "patch", label: "Patch", hue: 160,
    subs: ["Updates", "World Events"],
  },
  {
    id: "skills", label: "Skills", hue: 320,
    subs: ["Retention Bars", "Forgetting Curve", "Practice Streaks"],
  },
];

// ── Spider body SVG ──────────────────────────────────────────────────────────

function SpiderSVG({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size} height={size}
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* abdomen */}
      <ellipse cx="18" cy="22" rx="5.5" ry="6.5" strokeWidth="1.4" />
      {/* head */}
      <circle cx="18" cy="13" r="4" strokeWidth="1.4" />
      {/* eyes */}
      <circle cx="16.2" cy="12.2" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="19.8" cy="12.2" r="0.9" fill="currentColor" stroke="none" />
      {/* legs left */}
      <path d="M13.5 15 Q8 12 4 9"   strokeWidth="1.2" />
      <path d="M13.2 17 Q7 16 3 15"  strokeWidth="1.2" />
      <path d="M13.2 19 Q7 20 3 21"  strokeWidth="1.2" />
      <path d="M13.5 21 Q8 25 5 29"  strokeWidth="1.2" />
      {/* legs right */}
      <path d="M22.5 15 Q28 12 32 9"  strokeWidth="1.2" />
      <path d="M22.8 17 Q29 16 33 15" strokeWidth="1.2" />
      <path d="M22.8 19 Q29 20 33 21" strokeWidth="1.2" />
      <path d="M22.5 21 Q28 25 31 29" strokeWidth="1.2" />
    </svg>
  );
}

// ── Spider icon (sidebar) ────────────────────────────────────────────────────

export function SpiderIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse cx="18" cy="22" rx="5.5" ry="6.5" strokeWidth="1.6" />
      <circle cx="18" cy="13" r="4" strokeWidth="1.6" />
      <circle cx="16.2" cy="12.2" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="19.8" cy="12.2" r="0.9" fill="currentColor" stroke="none" />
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

// ── Diagram ───────────────────────────────────────────────────────────────────

interface Pt { x: number; y: number; }

function toPt(cx: number, cy: number, r: number, angleDeg: number): Pt {
  const rad = (angleDeg - 90) * (Math.PI / 180);
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function SpiderDiagram({ width, height }: { width: number; height: number }) {
  const cx = width  / 2;
  const cy = height / 2;

  const R1    = Math.min(width, height) * 0.26;   // module ring
  const R2    = Math.min(width, height) * 0.44;   // sub-node ring
  const RINGS = 3;

  // Web rings
  const webRings = Array.from({ length: RINGS }, (_, i) =>
    R1 * 0.55 + i * (R1 * 0.43)
  );

  const n     = NODES.length;
  const step  = 360 / n;

  // Build node positions
  const modulePos = NODES.map((_, i) => toPt(cx, cy, R1, i * step));

  // Sub positions — fan around parent angle
  const subPos: Pt[][] = NODES.map((node, i) => {
    const parentAngle = i * step;
    const spread      = Math.min(22, 110 / node.subs.length);
    const totalSpread = spread * (node.subs.length - 1);
    return node.subs.map((_, j) => {
      const a = parentAngle - totalSpread / 2 + j * spread;
      return toPt(cx, cy, R2, a);
    });
  });

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ display: "block" }}
    >
      <defs>
        {/* Radial glow for centre */}
        <radialGradient id="centreGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="hsl(262 70% 60%)" stopOpacity="0.25" />
          <stop offset="100%" stopColor="hsl(262 70% 60%)" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* ── Spider web rings ── */}
      {webRings.map((r, ri) => (
        <polygon
          key={ri}
          points={NODES.map((_, i) => {
            const p = toPt(cx, cy, r, i * step);
            return `${p.x},${p.y}`;
          }).join(" ")}
          fill="none"
          stroke="hsl(0 0% 100% / 0.04)"
          strokeWidth="1"
        />
      ))}

      {/* ── Radial spokes from centre to edge ── */}
      {NODES.map((_, i) => {
        const outer = toPt(cx, cy, R2 * 1.12, i * step);
        return (
          <line
            key={i}
            x1={cx} y1={cy}
            x2={outer.x} y2={outer.y}
            stroke="hsl(0 0% 100% / 0.04)"
            strokeWidth="1"
          />
        );
      })}

      {/* ── Lines: module → sub-nodes ── */}
      {NODES.map((node, i) =>
        node.subs.map((_, j) => (
          <motion.line
            key={`${i}-${j}`}
            x1={modulePos[i].x} y1={modulePos[i].y}
            x2={subPos[i][j].x} y2={subPos[i][j].y}
            stroke={`hsl(${node.hue} 55% 50% / 0.25)`}
            strokeWidth="1"
            initial={{ opacity: 0, pathLength: 0 }}
            animate={{ opacity: 1, pathLength: 1 }}
            transition={{ duration: 0.6, delay: 0.35 + i * 0.06 + j * 0.04 }}
          />
        ))
      )}

      {/* ── Lines: centre → modules ── */}
      {NODES.map((node, i) => (
        <motion.line
          key={`c-${i}`}
          x1={cx} y1={cy}
          x2={modulePos[i].x} y2={modulePos[i].y}
          stroke={`hsl(${node.hue} 60% 55% / 0.40)`}
          strokeWidth="1.5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.1 + i * 0.06 }}
        />
      ))}

      {/* ── Centre glow ── */}
      <circle cx={cx} cy={cy} r={R1 * 0.35} fill="url(#centreGlow)" />

      {/* ── Sub-nodes ── */}
      {NODES.map((node, i) =>
        node.subs.map((sub, j) => {
          const p = subPos[i][j];
          return (
            <motion.g
              key={`s-${i}-${j}`}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.5 + i * 0.06 + j * 0.04 }}
              style={{ transformOrigin: `${p.x}px ${p.y}px` }}
            >
              <circle
                cx={p.x} cy={p.y} r={4}
                fill={`hsl(${node.hue} 50% 40% / 0.5)`}
                stroke={`hsl(${node.hue} 60% 60% / 0.55)`}
                strokeWidth="1"
              />
              <text
                x={p.x}
                y={p.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="8.5"
                fontFamily="monospace"
                fill={`hsl(${node.hue} 50% 72%)`}
                style={{
                  transform: `translateY(${p.y < cy ? "-13px" : "13px"})`,
                }}
              >
                {sub}
              </text>
            </motion.g>
          );
        })
      )}

      {/* ── Module nodes ── */}
      {NODES.map((node, i) => {
        const p  = modulePos[i];
        const isLeft  = p.x < cx - 20;
        const isRight = p.x > cx + 20;
        return (
          <motion.g
            key={`m-${i}`}
            initial={{ opacity: 0, scale: 0.3 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 22, delay: 0.15 + i * 0.07 }}
            style={{ transformOrigin: `${p.x}px ${p.y}px` }}
          >
            {/* halo */}
            <circle
              cx={p.x} cy={p.y} r={22}
              fill={`hsl(${node.hue} 60% 30% / 0.12)`}
              stroke={`hsl(${node.hue} 55% 55% / 0.2)`}
              strokeWidth="1"
            />
            {/* dot */}
            <circle
              cx={p.x} cy={p.y} r={7}
              fill={`hsl(${node.hue} 65% 45% / 0.85)`}
              stroke={`hsl(${node.hue} 70% 70%)`}
              strokeWidth="1.5"
            />
            {/* label */}
            <text
              x={p.x + (isLeft ? -28 : isRight ? 28 : 0)}
              y={p.y + (p.y < cy - 20 ? -26 : p.y > cy + 20 ? 26 : 0)}
              textAnchor={isLeft ? "end" : isRight ? "start" : "middle"}
              dominantBaseline="middle"
              fontSize="11"
              fontWeight="600"
              fontFamily="monospace"
              fill={`hsl(${node.hue} 60% 78%)`}
            >
              {node.label}
            </text>
          </motion.g>
        );
      })}

      {/* ── Centre: spider ── */}
      <motion.g
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 18, delay: 0.05 }}
        style={{ transformOrigin: `${cx}px ${cy}px` }}
      >
        {/* bg circle */}
        <circle
          cx={cx} cy={cy} r={30}
          fill="hsl(262 40% 12%)"
          stroke="hsl(262 50% 50% / 0.5)"
          strokeWidth="1.5"
        />
        {/* spider SVG centred */}
        <foreignObject
          x={cx - 18} y={cy - 18}
          width={36}  height={36}
          style={{ overflow: "visible" }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "hsl(262 70% 75%)",
            }}
          >
            <SpiderSVG size={32} />
          </div>
        </foreignObject>
      </motion.g>
    </svg>
  );
}

// ── Module export ─────────────────────────────────────────────────────────────

export function ModuleSpider() {
  const hintOpen = useHint();
  const containerRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ w: 800, h: 600 });

  useEffect(() => {
    const update = () => {
      if (containerRef.current) {
        const r = containerRef.current.getBoundingClientRect();
        setDims({ w: r.width, h: r.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="flex flex-col h-full">
      {/* ── Diagram ── */}
      <div ref={containerRef} className="flex-1 overflow-hidden relative">
        {dims.w > 0 && (
          <SpiderDiagram width={dims.w} height={dims.h} />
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
