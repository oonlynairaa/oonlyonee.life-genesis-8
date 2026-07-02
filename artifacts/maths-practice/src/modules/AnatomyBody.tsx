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
import { ZoomIn, ZoomOut, RotateCcw, RotateCw, Crosshair, Info, MoreHorizontal, ChevronLeft } from "lucide-react";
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

// Loft a tube into rings of projected points at a given TURNTABLE angle phi
// (radians, about the body's vertical axis at x = CX, z = 0). Cross-sections are
// true 3D ellipses (rx = width, rz = depth, offset by the section's z), rotated
// then orthographically projected. d = normalized depth (-1 back … +1 front).
interface RPt { sx: number; sy: number; d: number; }
const DEPTH_NORM = 55; // world units → full front/back tier spread
function loft(t: Tube, phi: number): RPt[][] {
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
  const cosF = Math.cos(phi), sinF = Math.sin(phi);
  return dense.map((sec, idx) => {
    const prev = dense[Math.max(0, idx - 1)], next = dense[Math.min(dense.length - 1, idx + 1)];
    let ax = next.x - prev.x, ay = next.y - prev.y;
    const al = Math.hypot(ax, ay) || 1; ax /= al; ay /= al;
    const px = -ay, py = ax;            // perpendicular to axis, in the screen plane
    const ring: RPt[] = [];
    for (let j = 0; j < N; j++) {
      const th = (j / N) * Math.PI * 2;
      const c = Math.cos(th), si = Math.sin(th);
      // world-space point on the elliptical cross-section
      const wx = sec.x + sec.rx * c * px;
      const wy = sec.y + sec.rx * c * py;
      const wz = sec.z + sec.rz * si;
      // spin about the central vertical axis, then project orthographically
      const dx = wx - CX;
      const sx = CX + dx * cosF + wz * sinF;
      const d  = (-dx * sinF + wz * cosF) / DEPTH_NORM;
      ring.push({ sx, sy: wy, d: Math.max(-1, Math.min(1, d)) });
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
// at a given turntable angle. Called once for the initial render and imperatively
// per frame while spinning (the paths' d attributes are patched in place).
interface MeshGroup { muscle: MuscleId; tiers: string[]; }
function buildMesh(phi: number): MeshGroup[] {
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
    tubeEdges(loft(t, phi)).forEach(e => add(m, tierOf((e[0].d + e[1].d) / 2), e));
  });
  return [...byMuscle.entries()].map(([muscle, tiers]) => ({ muscle, tiers }));
}

// Front muscle patches (bright overlays) → outline + straight-line TRIANGULATED
// tessellation: a centroid fan to every vertex AND edge-midpoint, plus the
// inscribed midpoint ring — every facet is a triangle. Dense patches also get
// an inner ring at half-depth, doubling the facet count for hero muscles.
function patchPaths(): { id: string; muscle: MuscleId; outline: string; web: string }[] {
  const out: { id: string; muscle: MuscleId; outline: string; web: string }[] = [];
  const F = (n: number) => n.toFixed(1);
  const build = (p: Patch, pts: [number, number][]) => {
    const outline = "M" + pts.map(q => `${q[0]} ${q[1]}`).join("L") + "Z";
    let cx = 0, cy = 0; pts.forEach(q => { cx += q[0]; cy += q[1]; }); cx /= pts.length; cy /= pts.length;
    const mids = pts.map((q, i) => {
      const n = pts[(i + 1) % pts.length];
      return [(q[0] + n[0]) / 2, (q[1] + n[1]) / 2] as [number, number];
    });
    let web = "";
    pts.forEach(q  => { web += `M${F(cx)} ${F(cy)}L${q[0]} ${q[1]}`; });        // spokes → vertices
    mids.forEach(m => { web += `M${F(cx)} ${F(cy)}L${F(m[0])} ${F(m[1])}`; });  // spokes → midpoints (triangle fan)
    web += "M" + mids.map(m => `${F(m[0])} ${F(m[1])}`).join("L") + "Z";        // inscribed midpoint ring
    if (p.dense) {
      const inner = pts.map(q => [q[0] + (cx - q[0]) * 0.5, q[1] + (cy - q[1]) * 0.5] as [number, number]);
      web += "M" + inner.map(m => `${F(m[0])} ${F(m[1])}`).join("L") + "Z";     // inner ring (half-depth)
      inner.forEach((m, i) => { web += `M${F(m[0])} ${F(m[1])}L${F(mids[i][0])} ${F(mids[i][1])}`; }); // cross-links
    }
    out.push({ id: p.id, muscle: p.muscle as MuscleId, outline, web });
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
  const dragRef = useRef<{ x: number; y: number; ty: number; rot: number } | null>(null);
  const ptrs    = useRef<Map<number, [number, number]>>(new Map());
  const pinchD  = useRef<number | null>(null);
  const lastTap = useRef(0);

  // ── 360° global rotation (turntable) — runs IMPERATIVELY, no React re-renders.
  // Horizontal drag spins the body (with momentum on release); the front-detail
  // layer (patches / seams / labels / hit-areas) fades away as it turns and
  // returns at the front. Degrees readout updates via ref.
  const rotRef   = useRef(0);                 // radians
  const rotVel   = useRef(0);                 // radians / frame (momentum)
  const spinRaf  = useRef(0);
  const applyPending = useRef(false);
  const frontRef = useRef<SVGGElement>(null);
  const degRef   = useRef<HTMLSpanElement>(null);

  const applyRotation = useCallback(() => {
    const svg = svgRef.current; if (!svg) return;
    const phi = rotRef.current;
    buildMesh(phi).forEach(g => g.tiers.forEach((d, t) => {
      const el = svg.querySelector(`[data-mesh="${g.muscle}-${t}"]`);
      if (el) el.setAttribute("d", d || "M0 0");
    }));
    const front = frontRef.current;
    if (front) {
      const f = Math.max(0, Math.cos(phi)) ** 1.6;   // front detail only faces forward
      front.style.opacity = String(f);
      front.style.pointerEvents = f < 0.25 ? "none" : "";
    }
    if (degRef.current) {
      const deg = Math.round(((phi * 180 / Math.PI) % 360 + 360) % 360);
      degRef.current.textContent = `${deg}°`;
    }
  }, []);
  const scheduleApply = useCallback(() => {
    if (applyPending.current) return;
    applyPending.current = true;
    requestAnimationFrame(() => { applyPending.current = false; applyRotation(); });
  }, [applyRotation]);
  // momentum glide after release (or a push from the spin buttons)
  const startSpin = useCallback(() => {
    if (spinRaf.current) return;
    const step = () => {
      rotVel.current *= 0.94;
      if (Math.abs(rotVel.current) < 0.0004) { spinRaf.current = 0; return; }
      rotRef.current += rotVel.current;
      applyRotation();
      spinRaf.current = requestAnimationFrame(step);
    };
    spinRaf.current = requestAnimationFrame(step);
  }, [applyRotation]);
  useEffect(() => () => cancelAnimationFrame(spinRaf.current), []);

  const resetAll = useCallback(() => {
    cancelAnimationFrame(spinRaf.current); spinRaf.current = 0;
    rotRef.current = 0; rotVel.current = 0;
    setView(INIT);
    applyRotation();
  }, [applyRotation]);

  const mesh    = useMemo(() => buildMesh(0), []);
  const patches = useMemo(patchPaths, []);
  const seams   = useMemo(seamPath, []);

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
    if (now - lastTap.current < 280 && ptrs.current.size === 1) resetAll();      // double-tap reset
    lastTap.current = now;
    cancelAnimationFrame(spinRaf.current); spinRaf.current = 0; rotVel.current = 0; // grab a spinning body
    if (ptrs.current.size === 1) setView(v => { dragRef.current = { x: e.clientX, y: e.clientY, ty: v.ty, rot: rotRef.current }; return v; });
    else if (ptrs.current.size === 2) { const [a, b] = [...ptrs.current.values()]; pinchD.current = Math.hypot(a[0]-b[0], a[1]-b[1]); dragRef.current = null; }
  }, [resetAll]);
  const onPM = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (ptrs.current.has(e.pointerId)) ptrs.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.current.size >= 2 && pinchD.current) {
      const [a, b] = [...ptrs.current.values()]; const d = Math.hypot(a[0]-b[0], a[1]-b[1]);
      const f = d / pinchD.current; pinchD.current = d;
      setView(v => ({ ...v, scale: clamp(v.scale * f) })); return;
    }
    if (!dragRef.current) return;
    const d = dragRef.current;
    // horizontal drag = spin the body · vertical drag = pan
    const K = 0.011; // radians per pixel (~0.63°/px)
    const target = d.rot + (e.clientX - d.x) * K;
    rotVel.current = (target - rotRef.current) * 0.55;   // momentum source
    rotRef.current = target;
    scheduleApply();
    setView(v => (Math.abs(d.ty + e.clientY - d.y - v.ty) < 0.5 ? v : { ...v, ty: d.ty + e.clientY - d.y }));
  }, [scheduleApply]);
  const onPU = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size < 2) pinchD.current = null;
    if (ptrs.current.size === 0) { dragRef.current = null; startSpin(); }        // glide with momentum
  }, [startSpin]);

  const zoom = (f: number) => setView(v => ({ ...v, scale: clamp(v.scale * f) }));
  const nudgeSpin = (dir: 1 | -1) => { rotVel.current = dir * 0.085; startSpin(); }; // ~quarter-turn push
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
        <div className="absolute top-16 right-5 z-10 flex flex-col items-center rounded-2xl overflow-hidden border border-white/[0.08]" style={{ background: "rgba(255,255,255,0.03)" }}>
          <Ctrl onClick={resetAll} title="Recenter"><Crosshair className="w-4 h-4" /></Ctrl>
          <Ctrl onClick={() => zoom(1.2)}  title="Zoom in"><ZoomIn   className="w-4 h-4" /></Ctrl>
          <Ctrl onClick={() => zoom(0.84)} title="Zoom out"><ZoomOut className="w-4 h-4" /></Ctrl>
          <Ctrl onClick={() => nudgeSpin(-1)} title="Spin left"><RotateCcw className="w-4 h-4" /></Ctrl>
          <Ctrl onClick={() => nudgeSpin(1)}  title="Spin right"><RotateCw  className="w-4 h-4" /></Ctrl>
          <span ref={degRef} className="pb-2 pt-0.5 text-[9px] font-mono tabular-nums" style={{ color: "rgba(255,255,255,0.4)" }}>0°</span>
        </div>

        {/* SVG */}
        <div className="flex-1 min-h-0 overflow-hidden flex items-center justify-center">
          <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} width="100%" height="100%"
            style={{ display: "block", maxHeight: "100%", touchAction: "none", cursor: dragRef.current ? "grabbing" : "grab" }}
            onPointerDown={onPD} onPointerMove={onPM} onPointerUp={onPU} onPointerCancel={onPU}>
            <rect width={W} height={H} fill="#070709" />
            <g transform={transform} fill="none" strokeLinecap="round" strokeLinejoin="round">

              {/* mesh — per muscle, per depth tier. `d` is patched imperatively while
                  spinning (data-mesh); React only owns highlight width/opacity. */}
              {mesh.map(g => g.tiers.map((d, t) => (
                // every tier path ALWAYS exists (even empty at rest) — rotation moves
                // edges between tiers, and the spin loop patches d by data-mesh key.
                <path key={`${g.muscle}-${t}`} d={d || "M0 0"} data-mesh={`${g.muscle}-${t}`}
                  stroke="#ffffff"
                  strokeWidth={(active === g.muscle ? TIER_SW[t] + 0.35 : TIER_SW[t])}
                  opacity={active && active !== g.muscle ? TIER_OP[t] * 0.35 : (active === g.muscle ? Math.min(1, TIER_OP[t] + 0.25) : TIER_OP[t])}
                />
              )))}

              {/* front-facing detail — patches, seams, labels, hit-areas. Fades away
                  as the body turns (opacity driven imperatively by applyRotation). */}
              <g ref={frontRef}>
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

                {/* hover hit-areas — invisible fills so muscles highlight directly ON the
                    model (spec: hover → highlight → fade rest → info panel) */}
                <g stroke="none">
                  {patches.map(p => (
                    <path key={`hit-${p.id}`} d={p.outline} fill="transparent"
                      style={{ pointerEvents: "all", cursor: "pointer" }}
                      onPointerEnter={() => setActive(p.muscle)}
                      onPointerLeave={() => setActive(a => (a === p.muscle ? null : a))}
                      onClick={e => { e.stopPropagation(); setActive(p.muscle); }}
                    />
                  ))}
                </g>
              </g>
            </g>
          </svg>
        </div>

        {/* Info panel — appears while a muscle is highlighted */}
        {active && (() => {
          const m = MUSCLES.find(x => x.id === active);
          return m ? (
            <div className="absolute left-5 bottom-10 z-10 max-w-[250px] rounded-2xl border border-white/[0.08] px-4 py-3 pointer-events-none"
              style={{ background: "rgba(10,10,14,0.85)", backdropFilter: "blur(12px)" }}>
              <div className="text-[12px] font-medium text-white mb-0.5">{m.label}</div>
              <div className="text-[10px] leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>{m.blurb}</div>
            </div>
          ) : null;
        })()}

        {/* Footer hint */}
        <div className="text-center pb-3 flex-shrink-0">
          <span className="text-[10px] tracking-wide" style={{ color: "rgba(255,255,255,0.32)" }}>
            {active ? MUSCLES.find(m => m.id === active)?.label : "Drag to spin 360°  ·  Pinch to zoom  ·  Double tap to reset"}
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
