// ─── Body Module — Tessellated 3D-style Wireframe Anatomy ────────────────────
// Standalone module: front-view human anatomy as a dense, hollow, monochrome
// wireframe. Body parts are GENERALIZED CYLINDERS (a stack of elliptical
// cross-sections); the engine lofts each into a dense 3D ring-mesh, projects it
// orthographically to the front, and colours every edge by DEPTH (front-facing
// edges bright, the back-side edges faint) — producing a transparent,
// see-through 3D form built purely from straight lines.
//
// Motion design:
//   · card PREVIEW  → the model bobs gently on the y axis while touring a
//     continuous 360° turntable rotation.
//   · card ACTIVATED / category picked → a fast, tasteful spin that decelerates
//     into the front view, then the model stabilises and stays still.
//   · muscle group SELECTED → the view zooms into that region and the region
//     breathes with a soft glow.
//
// NOTE: BODY (tubes/patches/seams) is the geometry spec — refined from the
// anatomy-design workflow. The engine below is geometry-agnostic.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useRef, useCallback, useEffect } from "react";
import { ZoomIn, ZoomOut, RotateCcw, RotateCw, Crosshair, Hand, ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from "lucide-react";
import { CardSlot, useCardEngaged, useCardCentered } from "@/components/CardSlots";
import { loadState as loadTasksState } from "@/modules/ModuleTasks";
import { MUSCLES, MUSCLE_ICONS, type MuscleId } from "@/modules/anatomyData";
import { BODIES, HEART_TUBES, type BodySpec, type Section, type Tube, type Patch } from "@/modules/anatomyData";

type Sex = keyof typeof BODIES;
const SEXES = Object.keys(BODIES) as Sex[];

const W = 400, H = 900, CX = 200, CY = 460;
const TAU = Math.PI * 2;
// representative front-surface bulge (viewBox units) used to sweep the flat
// detail overlays sideways as the body turns, so they track the limbs (tuned
// to the forearms — the patches that sit furthest from the turntable axis and
// so detach the most)
const PATCH_DEPTH = 12;
const GROUND_Y = 872, FEET_Y = 866;   // the floor line and the soles, at 1× zoom

// floating-chrome capsule chrome — same recipe as ModuleTasks
const CAPSULE = "bg-background/85 backdrop-blur-2xl border border-white/[0.07] shadow-[0_4px_24px_rgba(0,0,0,0.4)]";

// anatomy systems — muscular today; skeletal, organs… slot in here later
const CATEGORIES = [{ id: "muscular", label: "Muscular" }] as const;
type CategoryId = (typeof CATEGORIES)[number]["id"];

// preview motion
const IDLE_SPEED = TAU / 14;   // rad/s — one full turntable tour every ~14s
const BOB_AMP    = 7;          // viewBox units — gentle y float
const BOB_HZ     = 0.18;       // bob cycles per second

// ── geometry ──────────────────────────────────────────────────────────────────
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

// ── Tessellation (per the OonlyOnee.life wireframe spec) ──────────────────────
// The mesh is built EXCLUSIVELY from acute isosceles triangles: every ring is
// offset half a step from its neighbour (antiprism), so each triangle has its
// base on one ring and its apex centred over it — the two slanted sides are
// equal by construction. No jitter, no randomness: the network reads
// engineered, not decimated. Acuteness comes from tuning each tube's ring
// spacing to its chord length (radial/subdiv in the body spec — large open
// triangles on the torso and thighs, small ones on the face, hands and feet),
// and density transitions ride the authored sections so they stay gradual.
function loft(t: Tube, phi: number, footFlex = 0, armRise = 0): RPt[][] {
  let secs = t.sections;
  if (secs.length < 2) return [];
  // ELEVATION animates the extremities.
  // Feet: plantar flexion — sole points drop in proportion to how far forward
  // they sit (pointed in the air, flat on the ground).
  if (footFlex > 0 && (t.id === "foot" || t.id.startsWith("toe"))) {
    secs = secs.map(s => ({ ...s, y: s.y + footFlex * s.z * 0.28 }));
  }
  // Arms: RISING opens them outward and upward — a simple, clean extension —
  // the spread proportional to how far the body has risen, and the armpit
  // angle NEVER exceeding 75°. The shoulder stays welded to the torso (the
  // rotation blends in over the first ~34 units below the pivot).
  if (armRise > 0 && (t.id === "upperArm" || t.id === "forearm" || t.id === "hand" || t.id.startsWith("finger") || t.id === "thumb")) {
    const side = secs[0].x >= CX ? 1 : -1;
    const Px = side > 0 ? 252 : W - 252, Py = 174;
    const thMax = armRise * (75 * Math.PI / 180);
    secs = secs.map(s => {
      const anchor = Math.min(1, Math.max(0, (s.y - Py) / 34));
      const th = thMax * anchor;
      const c = Math.cos(th), sn = Math.sin(th);
      const dx = s.x - Px, dy = s.y - Py;
      return { ...s, x: Px + dx * c + side * dy * sn, y: Py - side * dx * sn + dy * c };
    });
  }
  const dense: Section[] = [];
  const sub = Math.max(0, t.subdiv ?? 0);
  for (let i = 0; i < secs.length - 1; i++) {
    const steps = sub + 1;
    for (let s = 0; s < steps; s++) dense.push(lerpSec(secs[i], secs[i + 1], s / steps));
  }
  dense.push(secs[secs.length - 1]);
  const N = Math.max(6, t.radial ?? 14);
  const cosF = Math.cos(phi), sinF = Math.sin(phi);
  // ring-orientation CONTINUITY down the tube: a non-monotonic profile (the
  // foot's heel→arch→ball dip) can make the screen-plane axis degenerate or
  // reverse — inherit the previous ring's perpendicular when the axis
  // vanishes, and never let it flip 180° ring-to-ring (that produced a
  // collapsed ring + bowtie crossing at the instep)
  let lpx = 0, lpy = 0;
  return dense.map((sec, idx) => {
    const prev = dense[Math.max(0, idx - 1)], next = dense[Math.min(dense.length - 1, idx + 1)];
    let ax = next.x - prev.x, ay = next.y - prev.y;
    const al = Math.hypot(ax, ay);
    let px: number, py: number;
    if (al < 1e-6) { px = lpx; py = lpy; }
    else {
      ax /= al; ay /= al; px = -ay; py = ax;
      if (px * lpx + py * lpy < 0) { px = -px; py = -py; }
    }
    lpx = px; lpy = py;
    const twist = (idx % 2) * 0.5;      // antiprism offset — the isosceles generator
    const ring: RPt[] = [];
    for (let j = 0; j < N; j++) {
      const th = ((j + twist) / N) * Math.PI * 2;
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
function buildMesh(phi: number, body: BodySpec, footFlex = 0, armRise = 0): MeshGroup[] {
  const byMuscle = new Map<MuscleId, string[]>();
  const add = (m: MuscleId, tier: number, e: Edge) => {
    if (!byMuscle.has(m)) byMuscle.set(m, Array(TIERS).fill(""));
    const arr = byMuscle.get(m)!;
    arr[tier] += `M${e[0].sx.toFixed(1)} ${e[0].sy.toFixed(1)}L${e[1].sx.toFixed(1)} ${e[1].sy.toFixed(1)}`;
  };
  const tubes: Tube[] = [];
  body.tubes.forEach(t => { tubes.push(t); if (t.mirror) tubes.push(mirrorTube(t)); });
  tubes.forEach(t => {
    const m = (t.muscleIds[0] ?? "abs") as MuscleId;
    tubeEdges(loft(t, phi, footFlex, armRise)).forEach(e => add(m, tierOf((e[0].d + e[1].d) / 2), e));
  });
  return [...byMuscle.entries()].map(([muscle, tiers]) => ({ muscle, tiers }));
}

// Front muscle patches (bright overlays) → outline + straight-line TRIANGULATED
// tessellation: a centroid fan to every vertex AND edge-midpoint, plus the
// inscribed midpoint ring — every facet is a triangle. Dense patches also get
// an inner ring at half-depth, doubling the facet count for hero muscles.
function patchPaths(list: Patch[]): { id: string; muscle: MuscleId; outline: string; web: string }[] {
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
  list.forEach(p => {
    const pts = p.outline.map(q => [q[0], q[1]] as [number, number]);
    build(p, pts);
    if (p.mirror) build({ ...p, id: p.id + "-m" }, pts.map(q => [W - q[0], q[1]] as [number, number]));
  });
  return out;
}

// face seams (everything above the neck line) render as their own slightly
// bolder layer so the features read against the cranium mesh
const FACE_Y = 140;
const seamPath = (body: BodySpec, face: boolean) =>
  body.seams
    .filter(s => (s[0][1] < FACE_Y && s[1][1] < FACE_Y) === face)
    .map(s => `M${s[0][0]} ${s[0][1]}L${s[1][0]} ${s[1][1]}`).join("");

// the heart's wireframe at a given turntable angle — same loft, same isosceles
// language, rebuilt per frame so it turns inside the chest with the body
function buildHeart(phi: number): string {
  let d = "";
  HEART_TUBES.forEach(t => tubeEdges(loft(t, phi)).forEach(e => {
    d += `M${e[0].sx.toFixed(1)} ${e[0].sy.toFixed(1)}L${e[1].sx.toFixed(1)} ${e[1].sy.toFixed(1)}`;
  }));
  return d;
}
const HEART_D0 = buildHeart(0);

// ── Component ─────────────────────────────────────────────────────────────────
interface ViewState { scale: number; tx: number; ty: number; }
const INIT: ViewState = { scale: 1, tx: 0, ty: 0 };
const clamp = (s: number) => Math.max(0.45, Math.min(7, s));
// pan bounds — upward, any part of the body (crown → toes) can be centred
// while part of the model always stays in view. Downward, the GROUND IS
// SOLID whenever it is on stage: as long as the floor line (which recedes
// with zoom) is still visible, the feet cannot be pushed past it. Only once
// zoom has carried the floor out of view is downward navigation free (so a
// magnified head is still reachable).
const clampTy = (ty: number, s: number) => {
  const groundVisible = CY + (GROUND_Y - CY) * s <= 920;
  const down = groundVisible ? 6 * s : 430 * s;
  return Math.max(-430 * s, Math.min(down, ty));
};

// world-space bbox per muscle (patch outlines, mirrors included) → the view a
// selection zooms to: region centred in the viewport with breathing room.
function muscleViews(body: BodySpec): Partial<Record<MuscleId, ViewState>> {
  const box = new Map<MuscleId, { x0: number; y0: number; x1: number; y1: number }>();
  body.patches.forEach(p => {
    const grow = (pts: [number, number][]) => {
      const b = box.get(p.muscle) ?? { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
      pts.forEach(([x, y]) => { b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y); });
      box.set(p.muscle, b);
    };
    grow(p.outline);
    if (p.mirror) grow(p.outline.map(([x, y]) => [W - x, y] as [number, number]));
  });
  const out: Partial<Record<MuscleId, ViewState>> = {};
  box.forEach((b, m) => {
    const bw = Math.max(1, b.x1 - b.x0), bh = Math.max(1, b.y1 - b.y0);
    const bx = (b.x0 + b.x1) / 2, by = (b.y0 + b.y1) / 2;
    const scale = clamp(Math.min(3.2, (W * 0.62) / bw, (H * 0.52) / bh));
    out[m] = { scale, tx: -scale * (bx - CX), ty: H / 2 - CY - scale * (by - CY) };
  });
  return out;
}

// geometry is immutable per body spec — computed ONCE per session (not per
// mount), so rapid module switching never pays the mesh loft again
interface Geo {
  mesh: MeshGroup[];
  patches: ReturnType<typeof patchPaths>;
  backPatches: ReturnType<typeof patchPaths>;
  seams: string; faceSeams: string;
  views: Partial<Record<MuscleId, ViewState>>;
}
const GEO_CACHE = new Map<BodySpec, Geo>();
function geoFor(body: BodySpec): Geo {
  let g = GEO_CACHE.get(body);
  if (!g) {
    g = {
      mesh: buildMesh(0, body),
      patches: patchPaths(body.patches),
      backPatches: patchPaths(body.backPatches),
      seams: seamPath(body, false),
      faceSeams: seamPath(body, true),
      views: muscleViews(body),
    };
    GEO_CACHE.set(body, g);
  }
  return g;
}

export function AnatomyBody() {
  const engaged  = useCardEngaged();                // preview card vs clicked-into card
  const centered = useCardCentered();               // centre card vs parked neighbour
  const [view, setView]     = useState<ViewState>(INIT);
  const [labels, setLabels] = useState(false);
  const [sex, setSex]       = useState<Sex>("male");
  const [category, setCategory] = useState<CategoryId>("muscular");
  const [hovered, setHovered]   = useState<MuscleId | null>(null);
  const [selected, setSelected] = useState<MuscleId | null>(null);
  // workout builder — multi-select muscle groups, pick a day, send to Task List
  const [workout, setWorkout]       = useState(false);
  const [workoutSet, setWorkoutSet] = useState<Set<MuscleId>>(new Set());
  const [pickingDay, setPickingDay] = useState(false);
  const [sentMsg, setSentMsg]       = useState<string | null>(null);
  const body = BODIES[sex];
  const bodyRef = useRef(body); bodyRef.current = body;
  const viewRef = useRef(view);                     // live mirror for imperative readers
  const { mesh, patches, backPatches, seams, faceSeams, views } = geoFor(body);
  const focus = hovered ?? selected;                // highlight follows hover, falls back to selection
  const svgRef  = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{ x: number; y: number; ty: number; rot: number } | null>(null);
  const ptrs    = useRef<Map<number, [number, number]>>(new Map());
  const pinchD  = useRef<number | null>(null);
  const lastTap = useRef(0);
  const movedRef      = useRef(false);   // gesture travelled past click slop → ignore the trailing click
  const suppressClick = useRef(false);   // double-tap reset consumed the gesture → ignore the trailing click

  // ── 360° global rotation (turntable) — runs IMPERATIVELY, no React re-renders.
  // Horizontal drag spins the body (with momentum on release); the front-detail
  // layer (patches / seams / labels / hit-areas) fades away as it turns and
  // returns at the front. Degrees readout updates via ref.
  const rotRef   = useRef(0);                 // radians
  const rotVel   = useRef(0);                 // radians / frame (momentum)
  const panVel   = useRef(0);                 // ty units / frame (vertical momentum — glides + decels like the spin)
  const spinRaf  = useRef(0);                 // momentum glide loop (spin + vertical pan)
  const animRaf  = useRef(0);                 // idle tour / settle-to-front loop
  const viewRaf  = useRef(0);                 // zoom/pan tween loop
  const applyPending = useRef(false);
  const frontRef  = useRef<SVGGElement>(null);
  const backRef   = useRef<SVGGElement>(null);
  const bobRef    = useRef<SVGGElement>(null);
  const shadowRef = useRef<SVGEllipseElement>(null);
  const heartRef  = useRef<SVGPathElement>(null);
  const bobVal   = useRef(0);
  const degRef   = useRef<HTMLSpanElement>(null);

  // mesh path elements, cached once per mount (querySelector per tier per
  // frame was ~75 DOM lookups every frame of the idle tour) — rebuilt lazily
  // if React ever recreates the paths
  const pathCache = useRef<Map<string, Element>>(new Map());
  const applyRotation = useCallback(() => {
    const svg = svgRef.current; if (!svg) return;
    const phi = rotRef.current;
    // TOTAL elevation above the floor — bob, pan and zoom folded into one
    // scale-free measure. A small rise points the toes almost immediately;
    // the arms open gradually with height, reaching their full (≤75°) spread
    // only on a real lift.
    const v = viewRef.current;
    const groundScreen = CY + (GROUND_Y - CY) * v.scale;
    const feetScreen = (CY + v.ty) + v.scale * (FEET_Y - CY + bobVal.current);
    const above = (groundScreen - feetScreen) / v.scale;
    const flex = Math.min(1, Math.max(0, (above - 7) / 6));
    const armRise = Math.min(1, Math.max(0, (above - 7) / 55));
    const cache = pathCache.current;
    const probe = cache.values().next().value as Element | undefined;
    if (!probe || !probe.isConnected) {
      cache.clear();
      svg.querySelectorAll("[data-mesh]").forEach(el => cache.set(el.getAttribute("data-mesh")!, el));
    }
    buildMesh(phi, bodyRef.current, flex, armRise).forEach(g => g.tiers.forEach((d, t) => {
      const el = cache.get(`${g.muscle}-${t}`);
      if (el) el.setAttribute("d", d || "M0 0");
    }));
    // detail overlays are FLAT projections — they must be fully gone by ~63°
    // of rotation (or they float beside the silhouette) AND they fade out as
    // the arms rise (the patches can't follow the opened-arm pose)
    // …and they TRACK the mesh through rotation: the turntable spins about the
    // vertical screen axis at x=CX, so every front-surface point's x foreshortens
    // by cos(phi) about that axis — a horizontal scale we can apply to the whole
    // flat detail group, plus a small depth sweep so the forearms (which bulge
    // forward) ride with their tubes instead of floating beside them.
    const cf = Math.cos(phi), sf = Math.sin(phi);
    const front = frontRef.current;
    if (front) {
      const f = Math.max(0, (cf - 0.45) / 0.55) ** 1.6 * (1 - armRise);
      front.style.opacity = String(f);
      front.style.pointerEvents = f < 0.25 ? "none" : "";
      front.setAttribute("transform",
        `translate(${(CX + PATCH_DEPTH * sf).toFixed(2)} 0) scale(${cf.toFixed(4)} 1) translate(${-CX} 0)`);
    }
    const back = backRef.current;
    if (back) {
      const b = Math.max(0, (-cf - 0.45) / 0.55) ** 1.6 * (1 - armRise);
      back.style.opacity = String(b);
      back.style.pointerEvents = b < 0.25 ? "none" : "";
      // back detail lives in 180°-view space: it foreshortens by -cos(phi) about
      // the axis and sweeps the opposite way
      back.setAttribute("transform",
        `translate(${(CX - PATCH_DEPTH * sf).toFixed(2)} 0) scale(${(-cf).toFixed(4)} 1) translate(${-CX} 0)`);
    }
    // the heart stays STATIONARY (front-facing, mid-chest) for now — it takes
    // its natural left seat and turns with the body once Organs arrives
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
  // The GROUND is fixed to the stage: the shadow never moves — it only grows
  // and shrinks with how far the feet actually are above it.
  const updateShadow = useCallback(() => {
    const sh = shadowRef.current; if (!sh) return;
    const v = viewRef.current;
    // the floor is solid against PANNING but recedes naturally with ZOOM —
    // moving out of the way at exactly the zoom rate, returning on zoom-out
    const ground = CY + (GROUND_Y - CY) * v.scale;
    const feetScreen = (CY + v.ty) + v.scale * (FEET_Y - CY + bobVal.current);
    const above = Math.max(0, (ground - feetScreen) / v.scale);   // daylight (scale-free)
    const below = Math.max(0, (feetScreen - ground) / v.scale);   // sunk past the floor (down-pan)
    sh.setAttribute("cy", ground.toFixed(1));
    const k = Math.max(0.12, 1 - above / 120);
    sh.setAttribute("rx", (84 * v.scale * k).toFixed(1));
    sh.setAttribute("ry", (7 * Math.max(0.6, Math.min(1.6, v.scale)) * k).toFixed(2));
    sh.setAttribute("opacity", (Math.max(0, 0.13 * (1 - above / 150)) * Math.max(0, 1 - below / 60)).toFixed(3));
  }, []);
  const setBob = useCallback((y: number) => {
    bobVal.current = y;
    bobRef.current?.setAttribute("transform", `translate(0 ${y.toFixed(2)})`);
    updateShadow();
  }, [updateShadow]);
  // momentum glide after release (or a push from the spin buttons) — never
  // while an idle/settle loop owns the rotation. The SAME loop carries the
  // vertical pan, so moving up/down glides and decelerates exactly like a spin.
  const startSpin = useCallback(() => {
    if (spinRaf.current || animRaf.current) return;
    const step = () => {
      rotVel.current *= 0.94;
      panVel.current *= 0.94;
      const spinning = Math.abs(rotVel.current) >= 0.0004;
      const panning  = Math.abs(panVel.current) >= 0.02;   // ty units / frame
      if (!spinning && !panning) { spinRaf.current = 0; return; }
      if (spinning) rotRef.current += rotVel.current;
      if (panning) setView(v => {
        const ny = clampTy(v.ty + panVel.current, v.scale);
        if (ny === v.ty) panVel.current = 0;               // hit the floor / off-screen bound — stop pushing
        return ny === v.ty ? v : { ...v, ty: ny };
      });
      applyRotation();
      spinRaf.current = requestAnimationFrame(step);
    };
    spinRaf.current = requestAnimationFrame(step);
  }, [applyRotation]);

  const stopAnim = useCallback(() => { cancelAnimationFrame(animRaf.current); animRaf.current = 0; }, []);
  // rotation-only stop — leaves a running zoom tween alive so it can finish
  // (settle/idle spins compose fine with an in-flight zoom; killing the tween
  // here would strand the view mid-zoom with nothing left to re-target it)
  const stopRotMotion = useCallback(() => {
    stopAnim();
    cancelAnimationFrame(spinRaf.current); spinRaf.current = 0; rotVel.current = 0; panVel.current = 0;
  }, [stopAnim]);
  const stopAllMotion = useCallback(() => {
    stopRotMotion();
    cancelAnimationFrame(viewRaf.current); viewRaf.current = 0;
  }, [stopRotMotion]);

  // preview tour — gentle y-axis bob + continuous 360° turntable rotation.
  // The bob (a cheap transform) runs every frame; the mesh REBUILD (the
  // expensive part) runs at ~30Hz — indistinguishable at this tour speed,
  // and it halves the ambient CPU cost.
  const startIdle = useCallback(() => {
    stopRotMotion();
    let last = performance.now(), phase = 0, meshAcc = 1;
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      phase += dt;
      rotRef.current = (rotRef.current + IDLE_SPEED * dt) % TAU;
      setBob(Math.sin(phase * BOB_HZ * TAU) * BOB_AMP);
      meshAcc += dt;
      if (meshAcc >= 1 / 32) { meshAcc = 0; applyRotation(); }
      animRaf.current = requestAnimationFrame(step);
    };
    animRaf.current = requestAnimationFrame(step);
  }, [applyRotation, setBob, stopRotMotion]);

  // fast, tasteful spin that DECELERATES into the front view, then holds still.
  // extraTurns tunes the flourish: activation gets a big sweep, a category pick
  // a shorter one. The bob eases out on the same curve.
  const settleToFront = useCallback((extraTurns = 2, dur = 1600) => {
    stopRotMotion();
    const phi0 = ((rotRef.current % TAU) + TAU) % TAU;
    rotRef.current = phi0;
    const target = phi0 + ((TAU - phi0) % TAU) + TAU * extraTurns;
    const bob0 = bobVal.current;
    const t0 = performance.now();
    const ease = (t: number) => 1 - (1 - t) ** 4;   // easeOutQuart — fast launch, gentle landing
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / dur), e = ease(t);
      rotRef.current = phi0 + (target - phi0) * e;
      setBob(bob0 * (1 - e));
      applyRotation();
      if (t < 1) { animRaf.current = requestAnimationFrame(step); return; }
      animRaf.current = 0;
      rotRef.current = 0;                            // exact front, normalized
      setBob(0);
      applyRotation();
    };
    animRaf.current = requestAnimationFrame(step);
  }, [applyRotation, setBob, stopRotMotion]);

  // engagement drives the state machine: centred preview → idle tour;
  // activation → settle to front and stay still (mount straight into the
  // engaged card skips the flourish and just presents the front view); parked
  // neighbour → hold a static front at zero cost.
  const mounted = useRef(false);
  useEffect(() => {
    const dropGesture = () => { ptrs.current.clear(); dragRef.current = null; pinchD.current = null; };
    if (!centered) {
      stopAllMotion(); dropGesture();
      setSelected(null); setHovered(null);
      rotRef.current = 0; setBob(0); applyRotation();
    } else if (engaged) {
      if (mounted.current) settleToFront(2, 1600);
      else { stopRotMotion(); rotRef.current = 0; setBob(0); applyRotation(); }
    } else {
      setSelected(null); setHovered(null);
      dropGesture();
      startIdle();
    }
    mounted.current = true;
    return stopAnim;
  }, [engaged, centered, settleToFront, startIdle, applyRotation, setBob, stopRotMotion, stopAllMotion, stopAnim]);
  useEffect(() => () => { cancelAnimationFrame(spinRaf.current); cancelAnimationFrame(animRaf.current); cancelAnimationFrame(viewRaf.current); }, []);

  const resetAll = useCallback(() => {
    stopAllMotion();
    rotRef.current = 0;
    setBob(0);
    setSelected(null); setHovered(null);
    setView(INIT);
    applyRotation();
  }, [applyRotation, setBob, stopAllMotion]);

  // ── zoom tween — eases the view to a target (selection zoom / zoom-out) ──────
  // pan/zoom change the feet's height above the floor → the shadow AND the
  // extremities' dangle (scheduleApply coalesces the mesh rebuild per frame)
  useEffect(() => { viewRef.current = view; updateShadow(); scheduleApply(); }, [view, updateShadow, scheduleApply]);
  const tweenView = useCallback((to: ViewState, dur = 700) => {
    cancelAnimationFrame(viewRaf.current);
    const from = { ...viewRef.current };
    if (Math.abs(from.scale - to.scale) < 0.001 && Math.abs(from.tx - to.tx) < 0.5 && Math.abs(from.ty - to.ty) < 0.5) return;
    const t0 = performance.now();
    const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2); // easeInOutCubic
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / dur), e = ease(t);
      setView({ scale: lerp(from.scale, to.scale, e), tx: lerp(from.tx, to.tx, e), ty: lerp(from.ty, to.ty, e) });
      if (t < 1) viewRaf.current = requestAnimationFrame(step); else viewRaf.current = 0;
    };
    viewRaf.current = requestAnimationFrame(step);
  }, []);
  // selecting a muscle group zooms the stage into that region (and back out).
  // If the body is rotated or still gliding, settle it to the front first —
  // the glow and patches live on the front detail layer, and the zoom targets
  // are front-projected. Order matters: settleToFront only stops ROTATION, so
  // the tween registered right after survives and both run together.
  useEffect(() => {
    if (selected) {
      const phi = ((rotRef.current % TAU) + TAU) % TAU;
      if (spinRaf.current || animRaf.current || (phi > 0.02 && phi < TAU - 0.02)) settleToFront(0, 600);
    }
    tweenView(selected ? (views[selected] ?? INIT) : INIT);
  }, [selected, views, tweenView, settleToFront]);

  const pickCategory = (id: CategoryId) => {
    setCategory(id);
    setSelected(null); setHovered(null);
    settleToFront(1, 1000);                          // short, gently decelerating sweep → stable
  };
  const pickSex = (s: Sex) => {
    if (s === sex) return;
    setSex(s);
    setSelected(null); setHovered(null);
    if (engaged) settleToFront(1, 900);              // present the new model with the same flourish
  };

  // ── workout builder ───────────────────────────────────────────────────────
  // a muscle click either TOGGLES membership (workout mode) or selects/zooms
  const tapMuscle = (m: MuscleId) => {
    if (workout) {
      setWorkoutSet(prev => {
        const next = new Set(prev);
        if (next.has(m)) next.delete(m); else next.add(m);
        return next;
      });
    } else {
      setSelected(s => (s === m ? null : m));
    }
  };
  // finalize: write a dated list into the Task List module's store — through
  // the module's OWN loader, so its migration/seed path is never bypassed
  const sentTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(sentTimer.current), []);
  const sendWorkout = (d: Date) => {
    if (workoutSet.size === 0) { setPickingDay(false); return; }   // nothing selected — nothing to send
    const s = loadTasksState();
    const name = `Workout — ${d.toLocaleString("en", { month: "short" })} ${d.getDate()}`;
    const items = MUSCLES.filter(m => workoutSet.has(m.id))
      .map(m => ({ id: crypto.randomUUID(), text: `Train ${m.label}`, done: false }));
    const list = { id: crypto.randomUUID(), name, items, relevance: "once" as const, lastReset: Date.now(), date: d.getTime() };
    const next = { ...s, lists: [...s.lists, list], activeId: list.id };
    localStorage.setItem("petra-tasks-v2", JSON.stringify(next));
    window.dispatchEvent(new CustomEvent("petra-tasks-refresh"));   // a mounted Task List re-reads live
    setPickingDay(false); setWorkout(false); setWorkoutSet(new Set());
    setSentMsg(`${name} → Task List`);
    window.clearTimeout(sentTimer.current);
    sentTimer.current = window.setTimeout(() => setSentMsg(null), 2800);
  };
  // the next seven days — enough to plan a split without a full calendar
  const dayOptions = () => Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i);
    return d;
  });

  // a sex switch re-renders the mesh at φ=0 — re-apply the live rotation on top
  useEffect(() => { applyRotation(); }, [body, applyRotation]);

  useEffect(() => {
    const el = svgRef.current; if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cancelAnimationFrame(viewRaf.current); viewRaf.current = 0;
      setView(v => ({ ...v, scale: clamp(v.scale * (e.deltaY < 0 ? 1.12 : 0.9)) }));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const onPD = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    try { (e.target as Element).setPointerCapture?.(e.pointerId); } catch { /* pointer already gone */ }
    ptrs.current.set(e.pointerId, [e.clientX, e.clientY]);
    const now = Date.now();
    movedRef.current = ptrs.current.size >= 2;      // a pinch is never a click
    if (now - lastTap.current < 280 && ptrs.current.size === 1) {
      resetAll();                                                                // double-tap reset…
      suppressClick.current = true;                                              // …must eat the trailing click
    } else if (ptrs.current.size === 1) suppressClick.current = false;
    lastTap.current = now;
    stopAllMotion();                                                             // grab a moving body
    setBob(0);
    if (ptrs.current.size === 1) setView(v => { dragRef.current = { x: e.clientX, y: e.clientY, ty: v.ty, rot: rotRef.current }; return v; });
    else if (ptrs.current.size === 2) { const [a, b] = [...ptrs.current.values()]; pinchD.current = Math.hypot(a[0]-b[0], a[1]-b[1]); dragRef.current = null; }
  }, [resetAll, setBob, stopAllMotion]);
  const onPM = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (ptrs.current.has(e.pointerId)) ptrs.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.current.size >= 2 && pinchD.current) {
      movedRef.current = true;
      const [a, b] = [...ptrs.current.values()]; const d = Math.hypot(a[0]-b[0], a[1]-b[1]);
      const f = d / pinchD.current; pinchD.current = d;
      setView(v => ({ ...v, scale: clamp(v.scale * f) })); return;
    }
    if (!dragRef.current) return;
    const d = dragRef.current;
    if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 4) movedRef.current = true;
    // horizontal drag = spin the body · vertical drag = pan
    const K = 0.011; // radians per pixel (~0.63°/px)
    const target = d.rot + (e.clientX - d.x) * K;
    rotVel.current = (target - rotRef.current) * 0.55;   // momentum source
    rotRef.current = target;
    scheduleApply();
    setView(v => {
      const ny = clampTy(d.ty + e.clientY - d.y, v.scale);
      panVel.current = (ny - v.ty) * 0.55;   // vertical momentum source (same capture as the spin)
      return Math.abs(ny - v.ty) < 0.5 ? v : { ...v, ty: ny };
    });
  }, [scheduleApply]);
  const onPU = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size < 2) pinchD.current = null;
    if (ptrs.current.size === 0) { dragRef.current = null; startSpin(); }        // glide with momentum
  }, [startSpin]);

  const zoom = (f: number) => { cancelAnimationFrame(viewRaf.current); viewRaf.current = 0; setView(v => ({ ...v, scale: clamp(v.scale * f) })); };
  const nudgeSpin = (dir: 1 | -1) => { stopAnim(); setBob(0); rotVel.current = dir * 0.085; startSpin(); }; // ~quarter-turn push
  const transform = `translate(${CX + view.tx}, ${CY + view.ty}) scale(${view.scale}) translate(${-CX}, ${-CY})`;
  // the card itself is inert while previewing (overlay button) — the floating
  // capsules live OUTSIDE the card, so mute them too until the card is engaged
  // (`inert` also removes them from the keyboard tab order, which
  // pointer-events-none alone would not)
  const muted = !engaged;
  const chrome = engaged ? "" : "pointer-events-none";

  return (
    <div className="flex h-full w-full select-none" style={{ background: "#070709" }}>
      <style>{`@keyframes anatomy-breath{0%,100%{opacity:.3}50%{opacity:.9}}.anatomy-breath{animation:anatomy-breath 2.8s ease-in-out infinite}
@keyframes anatomy-heartbeat{0%,100%{transform:scale(1)}8%{transform:scale(1.09)}16%{transform:scale(1)}24%{transform:scale(1.055)}36%{transform:scale(1)}}
.anatomy-heart{animation:anatomy-heartbeat 1.5s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes anatomy-sway{0%,100%{transform:translate(0,0)}12%{transform:translate(-6px,0)}25%{transform:translate(6px,0)}37%{transform:translate(0,0)}62%{transform:translate(0,-6px)}75%{transform:translate(0,6px)}87%{transform:translate(0,0)}}
.anatomy-sway{animation:anatomy-sway 4s ease-in-out infinite}
@keyframes anatomy-cue-h{0%,37%{opacity:1}50%,87%{opacity:.2}100%{opacity:1}}
@keyframes anatomy-cue-v{0%,37%{opacity:.2}50%,87%{opacity:1}100%{opacity:.2}}
.anatomy-cue-h{animation:anatomy-cue-h 4s ease-in-out infinite}
.anatomy-cue-v{animation:anatomy-cue-v 4s ease-in-out infinite}`}</style>

      {/* ── Model + category selectors — floating capsules above the card, top-right ── */}
      <CardSlot slot="top-right">
        <div inert={muted} className={`flex gap-1 rounded-full p-1 ${CAPSULE} ${chrome}`}>
          {SEXES.map(s => (
            <button key={s} onClick={() => pickSex(s)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold capitalize transition-all duration-200 ${
                sex === s ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30" : "text-muted-foreground hover:text-foreground"}`}>
              {s}
            </button>
          ))}
        </div>
        <div inert={muted} className={`flex gap-1 rounded-full p-1 ${CAPSULE} ${chrome}`}>
          {CATEGORIES.map(c => (
            <button key={c.id} onClick={() => pickCategory(c.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold transition-all duration-200 ${
                category === c.id ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30" : "text-muted-foreground hover:text-foreground"}`}>
              {c.label}
            </button>
          ))}
          {/* Organs — coming soon (the heart moves to its natural left seat
              and rotates with the body when this goes live) */}
          <button disabled title="Organs — coming soon"
            className="px-3.5 py-1.5 rounded-full text-xs font-mono text-muted-foreground/35 cursor-not-allowed whitespace-nowrap">
            Organs · soon
          </button>
        </div>
      </CardSlot>

      {/* ── Muscle groups — floating capsules beside the card, from the top-left edge ── */}
      <CardSlot slot="left">
        {MUSCLES.map(m => {
          const on = focus === m.id || (workout && workoutSet.has(m.id));
          return (
            <button key={m.id} inert={muted}
              onPointerEnter={() => setHovered(m.id)}
              onPointerLeave={() => setHovered(h => (h === m.id ? null : h))}
              onClick={() => tapMuscle(m.id)}
              className={`flex items-center gap-1.5 h-9 px-3 rounded-full text-xs whitespace-nowrap transition-all duration-200 ${CAPSULE} ${chrome} ${
                on ? "!bg-primary text-primary-foreground shadow-sm shadow-primary/30" : "text-muted-foreground/70 hover:text-foreground"}`}
            >
              <span className="w-4 h-4 flex items-center justify-center flex-shrink-0"
                dangerouslySetInnerHTML={{ __html: MUSCLE_ICONS[m.id] }} />
              {m.label}
            </button>
          );
        })}
        <button onClick={() => setLabels(l => !l)} role="switch" aria-checked={labels} inert={muted}
          className={`flex items-center gap-2 h-9 px-3 rounded-full text-xs whitespace-nowrap transition-all duration-200 ${CAPSULE} ${chrome} ${
            labels ? "text-foreground" : "text-muted-foreground/70 hover:text-foreground"}`}
        >
          Labels
          <span className={`relative w-7 h-4 rounded-full flex-shrink-0 transition-colors ${labels ? "bg-primary" : "bg-white/15"}`}>
            <span className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full transition-transform ${labels ? "translate-x-3 bg-primary-foreground" : "bg-white/70"}`} />
          </span>
        </button>
      </CardSlot>

      {/* ── Workout builder — capsule below the card's bottom-left edge ── */}
      <CardSlot slot="bottom-left">
        <button inert={muted}
          onClick={() => { setWorkout(w => !w); setPickingDay(false); setSelected(null); }}
          className={`flex items-center gap-2 h-9 px-4 rounded-full text-xs font-mono font-semibold transition-all duration-200 ${CAPSULE} ${chrome} ${
            workout ? "!bg-primary text-primary-foreground shadow-sm shadow-primary/30" : "text-muted-foreground/70 hover:text-foreground"}`}
        >
          Workout{workout && workoutSet.size > 0 ? ` · ${workoutSet.size}` : ""}
        </button>
        {sentMsg && (
          <span className={`flex items-center h-9 px-4 rounded-full text-xs font-mono text-primary ${CAPSULE}`}>{sentMsg} ✓</span>
        )}
      </CardSlot>

      {/* ── Done → pick the day → send to the Task List (bottom-right edge) ── */}
      {workout && (
        <CardSlot slot="bottom-right">
          {pickingDay ? (
            <div inert={muted} className={`flex items-center gap-1 rounded-full p-1 ${CAPSULE} ${chrome}`}>
              {dayOptions().map((d, i) => (
                <button key={d.getTime()} onClick={() => sendWorkout(d)}
                  className="px-2.5 py-1.5 rounded-full text-[11px] font-mono whitespace-nowrap text-muted-foreground/70 hover:text-primary-foreground hover:bg-primary transition-colors">
                  {i === 0 ? "Today" : i === 1 ? "Tmrw" : `${d.toLocaleString("en", { weekday: "short" })} ${d.getDate()}`}
                </button>
              ))}
            </div>
          ) : (
            <button inert={muted} disabled={workoutSet.size === 0}
              onClick={() => setPickingDay(true)}
              className={`flex items-center gap-2 h-9 px-4 rounded-full text-xs font-mono font-semibold transition-all duration-200 ${CAPSULE} ${chrome} ${
                workoutSet.size > 0 ? "!bg-primary text-primary-foreground shadow-sm shadow-primary/30" : "text-muted-foreground/40 cursor-not-allowed"}`}
            >
              Done
            </button>
          )}
        </CardSlot>
      )}

      {/* ── View controls — floating capsule beside the card, top-right edge ── */}
      <CardSlot slot="right">
        <div className="relative" inert={muted}>
          <div className={`flex flex-col items-center rounded-full overflow-hidden ${CAPSULE} ${chrome}`}>
            <Ctrl onClick={resetAll} title="Recenter"><Crosshair className="w-4 h-4" /></Ctrl>
            <Ctrl onClick={() => zoom(1.2)}  title="Zoom in"><ZoomIn   className="w-4 h-4" /></Ctrl>
            <Ctrl onClick={() => zoom(0.84)} title="Zoom out"><ZoomOut className="w-4 h-4" /></Ctrl>
            <Ctrl onClick={() => nudgeSpin(-1)} title="Spin left"><RotateCcw className="w-4 h-4" /></Ctrl>
            <Ctrl onClick={() => nudgeSpin(1)}  title="Spin right"><RotateCw  className="w-4 h-4" /></Ctrl>
          </div>
          {/* degrees readout — its own capsule, floating at the controls' top right */}
          <span ref={degRef}
            className={`absolute left-full top-0 ml-2 h-8 px-2.5 flex items-center rounded-full text-[10px] font-mono tabular-nums pointer-events-none ${CAPSULE}`}
            style={{ color: "rgba(255,255,255,0.55)" }}>0°</span>
        </div>
      </CardSlot>

      {/* ── Stage ── */}
      <div className="relative flex-1 min-w-0 flex flex-col">
        {/* SVG */}
        <div className="flex-1 min-h-0 overflow-hidden flex items-center justify-center">
          <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} width="100%" height="100%"
            style={{ display: "block", maxHeight: "100%", touchAction: "none", cursor: dragRef.current ? "grabbing" : "grab" }}
            onPointerDown={onPD} onPointerMove={onPM} onPointerUp={onPU} onPointerCancel={onPU}>
            <defs>
              <filter id="anatomyGlow" x="-80%" y="-80%" width="260%" height="260%">
                <feGaussianBlur stdDeviation="3.5" />
              </filter>
            </defs>
            <rect width={W} height={H} fill="#070709" />
            {/* the GROUND — fixed to the stage (outside every model transform);
                only its SIZE tracks how far the feet are from the floor */}
            <ellipse ref={shadowRef} cx={CX} cy={872} rx={84} ry={7} fill="#ffffff" opacity={0.13} stroke="none" />
            <g transform={transform} fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* bob group — gentle preview float, driven imperatively */}
            <g ref={bobRef}>

              {/* mesh — per muscle, per depth tier. `d` is patched imperatively while
                  spinning (data-mesh); React only owns highlight width/opacity. */}
              {mesh.map(g => g.tiers.map((d, t) => (
                // every tier path ALWAYS exists (even empty at rest) — rotation moves
                // edges between tiers, and the spin loop patches d by data-mesh key.
                <path key={`${g.muscle}-${t}`} d={d || "M0 0"} data-mesh={`${g.muscle}-${t}`}
                  stroke="#ffffff"
                  strokeWidth={(focus === g.muscle ? TIER_SW[t] + 0.35 : TIER_SW[t])}
                  opacity={focus && focus !== g.muscle ? TIER_OP[t] * 0.35 : (focus === g.muscle ? Math.min(1, TIER_OP[t] + 0.25) : TIER_OP[t])}
                />
              )))}

              {/* the heart — a REAL anatomical heart in the same wireframe
                  language (ventricles, atria, aortic arch, pulmonary trunk),
                  faint purple, beating at ALL times (CSS-driven) and turning
                  inside the chest with the body */}
              <g className="anatomy-heart" opacity={0.34}>
                <path ref={heartRef} d={HEART_D0}
                  stroke="hsl(262 85% 68%)" strokeWidth={0.5} fill="none" />
              </g>

              {/* front-facing detail — patches, seams, labels, hit-areas. Fades away
                  as the body turns (opacity driven imperatively by applyRotation). */}
              <g ref={frontRef}>
                <g>
                  {patches.map(p => (
                    <g key={p.id}>
                      <path d={p.web} stroke="#dfe6f0" strokeWidth="0.4"
                        opacity={focus && focus !== p.muscle ? 0.18 : 0.45} />
                      <path d={p.outline} stroke="#ffffff"
                        strokeWidth={focus === p.muscle ? 1.2 : 0.8}
                        opacity={focus && focus !== p.muscle ? 0.4 : 0.95} />
                    </g>
                  ))}
                  <path d={seams} stroke="#ffffff" strokeWidth="0.7" opacity="0.85" />
                  <path d={faceSeams} stroke="#ffffff" strokeWidth="1.05" opacity="0.95" />
                </g>

                {/* breathing glow — the hovered/selected region pulses softly */}
                {focus && (
                  <g className="anatomy-breath" filter="url(#anatomyGlow)"
                    stroke="hsl(262 85% 68%)" fill="hsl(262 85% 62% / 0.10)">
                    {patches.filter(p => p.muscle === focus).map(p => (
                      <path key={`glow-${p.id}`} d={p.outline} strokeWidth={2.4} />
                    ))}
                  </g>
                )}

                {/* labels */}
                {labels && (
                  <g fontSize="8" fontFamily="ui-monospace, monospace" fill="#cdd7e6" stroke="none" textAnchor="middle">
                    {MUSCLES.map(m => m.lx != null && m.ly != null && (
                      <text key={m.id} x={m.lx} y={m.ly} opacity={focus === m.id ? 1 : 0.6}>{m.label}</text>
                    ))}
                  </g>
                )}

                {/* hover hit-areas — invisible fills so muscles highlight directly ON the
                    model (spec: hover → highlight → fade rest → info panel) */}
                <g stroke="none">
                  {patches.map(p => (
                    <path key={`hit-${p.id}`} d={p.outline} fill="transparent"
                      style={{ pointerEvents: "all", cursor: "pointer" }}
                      onPointerEnter={() => setHovered(p.muscle)}
                      onPointerLeave={() => setHovered(h => (h === p.muscle ? null : h))}
                      onClick={e => {
                        e.stopPropagation();
                        if (movedRef.current) return;                            // that was a drag, not a click
                        if (suppressClick.current) { suppressClick.current = false; return; }  // double-tap reset
                        tapMuscle(p.muscle);
                      }}
                    />
                  ))}
                </g>
              </g>

              {/* rear-facing detail — the back's intermuscular map (traps, lats,
                  erectors, rear delts, triceps, glutes, hamstring + calf heads).
                  Fades in as the body turns away (driven by applyRotation). */}
              <g ref={backRef} style={{ opacity: 0 }}>
                <g>
                  {backPatches.map(p => (
                    <g key={p.id}>
                      <path d={p.web} stroke="#dfe6f0" strokeWidth="0.4"
                        opacity={focus && focus !== p.muscle ? 0.18 : 0.45} />
                      <path d={p.outline} stroke="#ffffff"
                        strokeWidth={focus === p.muscle ? 1.2 : 0.8}
                        opacity={focus && focus !== p.muscle ? 0.4 : 0.95} />
                    </g>
                  ))}
                </g>
                {/* breathing glow — mirrors the front behaviour */}
                {focus && (
                  <g className="anatomy-breath" filter="url(#anatomyGlow)"
                    stroke="hsl(262 85% 68%)" fill="hsl(262 85% 62% / 0.10)">
                    {backPatches.filter(p => p.muscle === focus).map(p => (
                      <path key={`glow-${p.id}`} d={p.outline} strokeWidth={2.4} />
                    ))}
                  </g>
                )}
                {/* hover hit-areas */}
                <g stroke="none">
                  {backPatches.map(p => (
                    <path key={`hit-${p.id}`} d={p.outline} fill="transparent"
                      style={{ pointerEvents: "all", cursor: "pointer" }}
                      onPointerEnter={() => setHovered(p.muscle)}
                      onPointerLeave={() => setHovered(h => (h === p.muscle ? null : h))}
                      onClick={e => {
                        e.stopPropagation();
                        if (movedRef.current) return;
                        if (suppressClick.current) { suppressClick.current = false; return; }
                        tapMuscle(p.muscle);
                      }}
                    />
                  ))}
                </g>
              </g>
            </g>
            </g>
          </svg>
        </div>

        {/* Info panel — appears while a muscle is highlighted */}
        {focus && (() => {
          const m = MUSCLES.find(x => x.id === focus);
          return m ? (
            <div className="absolute left-5 bottom-10 z-10 max-w-[250px] rounded-2xl border border-white/[0.08] px-4 py-3 pointer-events-none"
              style={{ background: "rgba(10,10,14,0.85)", backdropFilter: "blur(12px)" }}>
              <div className="text-[12px] font-medium text-white mb-0.5">{m.label}</div>
              <div className="text-[10px] leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>{m.blurb}</div>
            </div>
          ) : null;
        })()}

        {/* Footer — just the focused muscle's name; no instructional hint */}
        <div className="text-center pb-3 flex-shrink-0 min-h-[26px]">
          {focus && (
            <span className="text-[10px] tracking-wide" style={{ color: "rgba(255,255,255,0.32)" }}>
              {MUSCLES.find(m => m.id === focus)?.label}
            </span>
          )}
        </div>

        {/* preview gesture — a swaying hand ringed by chevrons: swipe, grab,
            and pan up/down */}
        {!engaged && (
          <div className="pointer-events-none absolute bottom-7 inset-x-0 flex flex-col items-center gap-0.5" style={{ color: "rgba(255,255,255,0.38)" }}>
            <ChevronUp className="w-3.5 h-3.5 anatomy-cue-v" />
            <div className="flex items-center gap-2.5">
              <ChevronLeft className="w-4 h-4 anatomy-cue-h" />
              <Hand className="w-5 h-5 anatomy-sway" />
              <ChevronRight className="w-4 h-4 anatomy-cue-h" />
            </div>
            <ChevronDown className="w-3.5 h-3.5 anatomy-cue-v" />
          </div>
        )}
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
