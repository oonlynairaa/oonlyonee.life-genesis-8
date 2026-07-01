// ─── Anatomy Body Viewer — Tessellated 3D-style Wireframe ────────────────────
// Front-view human muscular anatomy as a dense, hollow, monochrome wireframe.
// Body parts are GENERALIZED CYLINDERS (a stack of elliptical cross-sections);
// the engine lofts each into a dense 3D ring-mesh, projects it orthographically
// to the front, and colours every edge by DEPTH (front-facing edges bright, the
// back-side edges faint) — producing a transparent, see-through 3D form built
// purely from straight lines. Muscle groups are separately targetable.
//
// NOTE: BODY (tubes/patches/seams) is the geometry spec — refined from the
// anatomy-design workflow. The engine below is geometry-agnostic.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { ZoomIn, ZoomOut, RotateCcw, Crosshair, Info, MoreHorizontal, ChevronLeft } from "lucide-react";
import { MUSCLES, MUSCLE_ICONS, type MuscleId } from "@/modules/anatomyData";
import { BODY, type Section, type Tube, type Patch } from "@/modules/anatomyData";

const W = 400, H = 900, CX = 200, CY = 460;

// ── geometry ──────────────────────────────────────────────────────────────────
type V3 = [number, number, number];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function lerpSec(a: Section, b: Section, t: number): Section {
  return {
    x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t),
    rx: lerp(a.rx, b.rx, t), rz: lerp(a.rz, b.rz, t),
    fb: lerp(a.fb ?? 1, b.fb ?? 1, t),
  };
}
const mirrorTube = (t: Tube): Tube => ({
  ...t, mirror: false,
  sections: t.sections.map(s => ({ ...s, x: W - s.x })),
});

// Loft a tube into rings of projected points. d = "frontness" in -1..1 (the side
// of the cross-section a point sits on): +1 nearest the viewer, -1 furthest back.
interface RPt { sx: number; sy: number; d: number; }
function loft(t: Tube): RPt[][] {
  const secs = t.sections;
  if (secs.length < 2) return [];
  const dense: Section[] = [];
  const sub = Math.max(0, t.subdiv ?? 0);
  for (let i = 0; i < secs.length - 1; i++) {
    const steps = sub + 1;
    for (let s = 0; s < steps; s++) dense.push(lerpSec(secs[i], secs[i + 1], s / steps));
  }
  dense.push(secs[secs.length - 1]);
  const N = Math.max(6, t.radial ?? 14);
  return dense.map((sec, idx) => {
    const prev = dense[Math.max(0, idx - 1)], next = dense[Math.min(dense.length - 1, idx + 1)];
    let ax = next.x - prev.x, ay = next.y - prev.y;
    const al = Math.hypot(ax, ay) || 1; ax /= al; ay /= al;
    const px = -ay, py = ax;            // perpendicular to axis, in the screen plane
    const ring: RPt[] = [];
    for (let j = 0; j < N; j++) {
      const th = (j / N) * Math.PI * 2;
      const c = Math.cos(th), si = Math.sin(th);
      // orthographic front projection: only the width (rx along the perpendicular)
      // affects screen position; depth becomes the front/back line hierarchy.
      ring.push({ sx: sec.x + sec.rx * c * px, sy: sec.y + sec.rx * c * py, d: si });
    }
    return ring;
  });
}

type Edge = [RPt, RPt];
function tubeEdges(rings: RPt[][]): Edge[] {
  const out: Edge[] = [];
  const N = rings[0]?.length ?? 0;
  for (let i = 0; i < rings.length; i++) {
    const r = rings[i];
    for (let j = 0; j < N; j++) out.push([r[j], r[(j + 1) % N]]);            // circumferential
    if (i < rings.length - 1) {
      const nx = rings[i + 1];
      for (let j = 0; j < N; j++) {
        out.push([r[j], nx[j]]);                                            // longitudinal
        out.push([r[j], nx[(j + 1) % N]]);                                  // diagonal → triangles
      }
    }
  }
  return out;
}

// frontness d∈[-1,1] → tier (0 = furthest back … TIERS-1 = nearest front)
const TIERS = 5;
const tierOf = (d: number) => Math.max(0, Math.min(TIERS - 1, Math.round(((d + 1) / 2) * (TIERS - 1))));
const TIER_OP = [0.11, 0.2, 0.4, 0.72, 1.0];      // back → front opacity (depth hierarchy)
const TIER_SW = [0.32, 0.36, 0.44, 0.52, 0.62];   // stroke width per tier

// Build, per muscle, a path string per depth tier (so muscles can be highlighted)
interface MeshGroup { muscle: MuscleId; tiers: string[]; }
function buildMesh(): MeshGroup[] {
  const byMuscle = new Map<MuscleId, string[]>();
  const add = (m: MuscleId, tier: number, e: Edge) => {
    if (!byMuscle.has(m)) byMuscle.set(m, Array(TIERS).fill(""));
    const arr = byMuscle.get(m)!;
    arr[tier] += `M${e[0].sx.toFixed(1)} ${e[0].sy.toFixed(1)}L${e[1].sx.toFixed(1)} ${e[1].sy.toFixed(1)}`;
  };
  const tubes: Tube[] = [];
  BODY.tubes.forEach(t => { tubes.push(t); if (t.mirror) tubes.push(mirrorTube(t)); });
  tubes.forEach(t => {
    const m = (t.muscleIds[0] ?? "abs") as MuscleId;
    tubeEdges(loft(t)).forEach(e => add(m, tierOf((e[0].d + e[1].d) / 2), e));
  });
  return [...byMuscle.entries()].map(([muscle, tiers]) => ({ muscle, tiers }));
}

// Front muscle patches (bright overlays) → outline + light tessellation
function patchPaths(): { id: string; muscle: MuscleId; outline: string; web: string }[] {
  const out: { id: string; muscle: MuscleId; outline: string; web: string }[] = [];
  const build = (p: Patch, pts: [number, number][]) => {
    const outline = "M" + pts.map(q => `${q[0]} ${q[1]}`).join("L") + "Z";
    // centroid web
    let cx = 0, cy = 0; pts.forEach(q => { cx += q[0]; cy += q[1]; }); cx /= pts.length; cy /= pts.length;
    let web = "";
    pts.forEach((q, i) => {
      web += `M${cx.toFixed(1)} ${cy.toFixed(1)}L${q[0]} ${q[1]}`;
      const n = pts[(i + 1) % pts.length];
      web += `M${q[0]} ${q[1]}L${((q[0] + n[0]) / 2).toFixed(1)} ${((q[1] + n[1]) / 2).toFixed(1)}`;
    });
    out.push({ id: p.id + (p.mirror ? "" : ""), muscle: p.muscle as MuscleId, outline, web });
  };
  BODY.patches.forEach(p => {
    const pts = p.outline.map(q => [q[0], q[1]] as [number, number]);
    build(p, pts);
    if (p.mirror) build({ ...p, id: p.id + "-m" }, pts.map(q => [W - q[0], q[1]] as [number, number]));
  });
  return out;
}

const seamPath = () =>
  BODY.seams.map(s => `M${s[0][0]} ${s[0][1]}L${s[1][0]} ${s[1][1]}`).join("");

// ── Component ─────────────────────────────────────────────────────────────────
interface ViewState { scale: number; tx: number; ty: number; }
const INIT: ViewState = { scale: 1, tx: 0, ty: 0 };
const clamp = (s: number) => Math.max(0.45, Math.min(7, s));

export function AnatomyBody() {
  const [view, setView]   = useState<ViewState>(INIT);
  const [labels, setLabels] = useState(false);
  const [active, setActive] = useState<MuscleId | null>(null);
  const svgRef  = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);
  const ptrs    = useRef<Map<number, [number, number]>>(new Map());
  const pinchD  = useRef<number | null>(null);
  const lastTap = useRef(0);

  const mesh   = useMemo(buildMesh, []);
  const patches = useMemo(patchPaths, []);
  const seams  = useMemo(seamPath, []);

  useEffect(() => {
    const el = svgRef.current; if (!el) return;
    const onWheel = (e: WheelEvent) => { e.preventDefault(); setView(v => ({ ...v, scale: clamp(v.scale * (e.deltaY < 0 ? 1.12 : 0.9)) })); };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const onPD = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    ptrs.current.set(e.pointerId, [e.clientX, e.clientY]);
    const now = Date.now();
    if (now - lastTap.current < 280 && ptrs.current.size === 1) setView(INIT);   // double-tap reset
    lastTap.current = now;
    if (ptrs.current.size === 1) setView(v => { dragRef.current = { x: e.clientX, y: e.clientY, tx: v.tx, ty: v.ty }; return v; });
    else if (ptrs.current.size === 2) { const [a, b] = [...ptrs.current.values()]; pinchD.current = Math.hypot(a[0]-b[0], a[1]-b[1]); dragRef.current = null; }
  }, []);
  const onPM = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (ptrs.current.has(e.pointerId)) ptrs.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.current.size >= 2 && pinchD.current) {
      const [a, b] = [...ptrs.current.values()]; const d = Math.hypot(a[0]-b[0], a[1]-b[1]);
      const f = d / pinchD.current; pinchD.current = d;
      setView(v => ({ ...v, scale: clamp(v.scale * f) })); return;
    }
    if (!dragRef.current) return;
    const d = dragRef.current; setView(v => ({ ...v, tx: d.tx + e.clientX - d.x, ty: d.ty + e.clientY - d.y }));
  }, []);
  const onPU = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size < 2) pinchD.current = null;
    if (ptrs.current.size === 0) dragRef.current = null;
  }, []);

  const zoom = (f: number) => setView(v => ({ ...v, scale: clamp(v.scale * f) }));
  const transform = `translate(${CX + view.tx}, ${CY + view.ty}) scale(${view.scale}) translate(${-CX}, ${-CY})`;

  return (
    <div className="flex h-full w-full select-none" style={{ background: "#070709" }}>

      {/* ── Left rail: muscle groups ── */}
      <aside className="w-[180px] flex-shrink-0 border-r border-white/[0.06] flex flex-col">
        <div className="flex-1 overflow-y-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {MUSCLES.map(m => {
            const on = active === m.id;
            return (
              <button key={m.id}
                onMouseEnter={() => setActive(m.id)}
                onMouseLeave={() => setActive(a => (a === m.id ? null : a))}
                onClick={() => setActive(a => (a === m.id ? null : m.id))}
                className={`group flex items-center gap-2.5 w-full pl-4 pr-3 py-2 text-left transition-colors duration-150 ${on ? "bg-white/[0.06]" : "hover:bg-white/[0.03]"}`}
              >
                <span className="w-5 h-5 flex items-center justify-center flex-shrink-0"
                  style={{ color: on ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.45)" }}
                  dangerouslySetInnerHTML={{ __html: MUSCLE_ICONS[m.id] }} />
                <span className="text-[12px] tracking-wide" style={{ color: on ? "#fff" : "rgba(255,255,255,0.55)" }}>{m.label}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-t border-white/[0.06]">
          <span className="text-[11px]" style={{ color: "rgba(255,255,255,0.5)" }}>Show Labels</span>
          <button onClick={() => setLabels(l => !l)} role="switch" aria-checked={labels}
            className={`relative w-9 h-5 rounded-full flex-shrink-0 transition-colors ${labels ? "bg-white/80" : "bg-white/15"}`}>
            <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full transition-transform ${labels ? "translate-x-4 bg-[#070709]" : "bg-white/70"}`} />
          </button>
        </div>
      </aside>

      {/* ── Stage ── */}
      <div className="relative flex-1 min-w-0 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-2 flex-shrink-0">
          <div className="flex items-center gap-1.5 text-[13px]" style={{ color: "rgba(255,255,255,0.55)" }}>
            <ChevronLeft className="w-4 h-4" /> Exercise
          </div>
          <div className="text-center">
            <div className="text-[15px] font-medium text-white">Body</div>
            <div className="text-[10px] tracking-wide" style={{ color: "rgba(255,255,255,0.4)" }}>Muscular Anatomy</div>
          </div>
          <div className="flex items-center gap-2" style={{ color: "rgba(255,255,255,0.5)" }}>
            <Info className="w-4 h-4" /><MoreHorizontal className="w-4 h-4" />
          </div>
        </div>

        {/* Right control cluster */}
        <div className="absolute top-16 right-5 z-10 flex flex-col rounded-2xl overflow-hidden border border-white/[0.08]" style={{ background: "rgba(255,255,255,0.03)" }}>
          <Ctrl onClick={() => setView(INIT)} title="Recenter"><Crosshair className="w-4 h-4" /></Ctrl>
          <Ctrl onClick={() => zoom(1.2)}  title="Zoom in"><ZoomIn   className="w-4 h-4" /></Ctrl>
          <Ctrl onClick={() => zoom(0.84)} title="Zoom out"><ZoomOut className="w-4 h-4" /></Ctrl>
          <Ctrl onClick={() => setView(INIT)} title="Reset"><RotateCcw className="w-4 h-4" /></Ctrl>
        </div>

        {/* SVG */}
        <div className="flex-1 min-h-0 overflow-hidden flex items-center justify-center">
          <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} width="100%" height="100%"
            style={{ display: "block", maxHeight: "100%", touchAction: "none", cursor: dragRef.current ? "grabbing" : "grab" }}
            onPointerDown={onPD} onPointerMove={onPM} onPointerUp={onPU} onPointerCancel={onPU}>
            <rect width={W} height={H} fill="#070709" />
            <g transform={transform} fill="none" strokeLinecap="round" strokeLinejoin="round">

              {/* mesh — per muscle, per depth tier */}
              {mesh.map(g => g.tiers.map((d, t) => d && (
                <path key={`${g.muscle}-${t}`} d={d}
                  stroke="#ffffff"
                  strokeWidth={(active === g.muscle ? TIER_SW[t] + 0.35 : TIER_SW[t])}
                  opacity={active && active !== g.muscle ? TIER_OP[t] * 0.35 : (active === g.muscle ? Math.min(1, TIER_OP[t] + 0.25) : TIER_OP[t])}
                />
              )))}

              {/* front muscle patches (bright) */}
              <g>
                {patches.map(p => (
                  <g key={p.id}>
                    <path d={p.web} stroke="#dfe6f0" strokeWidth="0.4"
                      opacity={active && active !== p.muscle ? 0.18 : 0.45} />
                    <path d={p.outline} stroke="#ffffff"
                      strokeWidth={active === p.muscle ? 1.2 : 0.8}
                      opacity={active && active !== p.muscle ? 0.4 : 0.95} />
                  </g>
                ))}
                <path d={seams} stroke="#ffffff" strokeWidth="0.7" opacity="0.85" />
              </g>

              {/* labels */}
              {labels && (
                <g fontSize="8" fontFamily="ui-monospace, monospace" fill="#cdd7e6" stroke="none" textAnchor="middle">
                  {MUSCLES.map(m => m.lx != null && m.ly != null && (
                    <text key={m.id} x={m.lx} y={m.ly} opacity={active === m.id ? 1 : 0.6}>{m.label}</text>
                  ))}
                </g>
              )}
            </g>
          </svg>
        </div>

        {/* Footer hint */}
        <div className="text-center pb-3 flex-shrink-0">
          <span className="text-[10px] tracking-wide" style={{ color: "rgba(255,255,255,0.32)" }}>
            {active ? MUSCLES.find(m => m.id === active)?.label : "Pinch to zoom  ·  Drag to pan  ·  Double tap to reset"}
          </span>
        </div>
      </div>
    </div>
  );
}

function Ctrl({ onClick, title, children }: { onClick: () => void; title: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} title={title}
      className="w-10 h-10 flex items-center justify-center transition-colors"
      style={{ color: "rgba(255,255,255,0.45)" }}
      onMouseEnter={e => (e.currentTarget.style.color = "rgba(255,255,255,0.9)")}
      onMouseLeave={e => (e.currentTarget.style.color = "rgba(255,255,255,0.45)")}>
      {children}
    </button>
  );
}
