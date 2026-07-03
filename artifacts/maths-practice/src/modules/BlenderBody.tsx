// ─── Blender Body ─────────────────────────────────────────────────────────────
// Loads the Blender-authored master anatomical asset (.glb) and renders it as
// the OonlyOnee hollow wireframe on the dark card, driven by a CUSTOM turntable
// controller that reproduces the SVG module's motion rules exactly:
//   • horizontal drag spins the body; vertical drag pans it up/down
//   • on release BOTH glide and decelerate on the same curve (vel *= 0.94/frame)
//   • idle preview = a slow continuous turntable tour + a gentle bob
//   • engaging the card settles the body to the front on an easeOutQuart flourish
//   • the spin buttons give a ~quarter-turn momentum push; a muscle focuses the
//     camera on that body region on the same glide.
// Full floating-capsule chrome (sex/category, muscle rail, Labels, workout
// builder → Task List, view controls + live degrees, info panel, gesture cue).
// The .glb lives in public/models, exported from blender/body model.
import { useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { ZoomIn, ZoomOut, RotateCcw, RotateCw, Crosshair, Orbit, Hand, ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from "lucide-react";
import { CardSlot, useCardCentered, useCardEngaged } from "@/components/CardSlots";
import { MUSCLES, MUSCLE_ICONS, type MuscleId } from "@/modules/anatomyData";
import { loadState as loadTasksState } from "@/modules/ModuleTasks";

const CAPSULE = "bg-background/85 backdrop-blur-2xl border border-white/[0.07] shadow-[0_4px_24px_rgba(0,0,0,0.4)]";
const MODELS: Record<"male" | "female", string> = { male: "body_male.glb", female: "body_female.glb" };
const url = (f: string) => `${import.meta.env.BASE_URL}models/${f}`;

const CATEGORIES = [{ id: "muscular", label: "Muscular" }] as const;
type CategoryId = (typeof CATEGORIES)[number]["id"];

// three-letter shorthand so every icon'd rail capsule is the SAME width (the
// icon already carries the meaning; the full name still shows on hover). Each
// abbreviation sits in a fixed-width centred slot so the capsules line up
// regardless of the (proportional) glyph widths.
const ABBR: Record<MuscleId, string> = {
  neck: "NEC", shoulders: "SHO", chest: "CHE", back: "BAC", abs: "ABS",
  obliques: "OBL", biceps: "BIC", triceps: "TRI", forearms: "FOR",
  glutes: "GLU", quads: "QUA", hamstrings: "HAM", calves: "CAL",
};

// legacy SVG head/feet band (viewBox units) → a muscle's label anchor maps to a
// height fraction of the model so selecting one presents that body region
const LY_TOP = 130, LY_BOT = 866;

// motion constants — lifted verbatim from the SVG turntable so the feel matches
const TAU = Math.PI * 2;
const IDLE_SPEED = TAU / 14;    // rad/s — one tour every ~14s
const BOB_HZ = 0.18;            // idle bob cycles/s
const DECAY = 0.975;            // per-frame momentum decay (spin / pan / tilt) — higher = slower, smoother glide
const SPIN_STOP = 0.0004;       // rad/frame — spin momentum cutoff
const DRAG_K = 0.011;           // rad/px — horizontal drag → spin (~0.63°/px)
const VEL_CAPTURE = 0.55;       // momentum seed = last frame's delta * this
const NUDGE = 0.085;            // spin-button impulse (~quarter turn)
const TILT_K = 0.009;          // rad/px — vertical drag → polar tilt (orbit mode)
const POLAR_MIN = 0.14, POLAR_MAX = Math.PI - 0.14;   // keep off the poles (avoid the flip)
const FOV = 35, FOV_HALF_TAN = Math.tan((FOV / 2) * Math.PI / 180);
const FRONT_AZ = Math.PI;        // the .glb faces −Z, so the body presents its front at az = π (shown as 0°)

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

type Base = { h: number; targetY0: number; radius0: number };
type Glide = { az0: number; az1: number; panY0: number; panY1: number; r0: number; r1: number; p0: number; p1: number; bob0: number; t0: number; dur: number };
type SceneState = {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera;
  model: THREE.Group | null; raf: number; run: boolean;
  base: Base | null;
  az: number; panY: number; radius: number; bob: number; polar: number;   // turntable + orbit state
  rotVel: number; panVel: number; polarVel: number;                        // momentum (spin / pan / tilt)
  idle: boolean; dragging: boolean; free: boolean;                         // free = orbit (tilt) mode
  glide: Glide | null;
  labels: boolean;
};

const clampPan = (v: number, base: Base | null) => { const m = base ? base.h * 0.55 : 1; return Math.max(-m, Math.min(m, v)); };
const clampR = (v: number, base: Base | null) => { const mn = base ? base.h * 0.45 : 0.5, mx = base ? base.h * 3.5 : 20; return Math.max(mn, Math.min(mx, v)); };
const clampPolar = (v: number) => Math.max(POLAR_MIN, Math.min(POLAR_MAX, v));
const nearestFront = (az: number) => Math.round((az - FRONT_AZ) / TAU) * TAU + FRONT_AZ;   // closest front orientation
function glideTo(st: SceneState, az1: number, panY1: number, r1: number, dur: number, polar1 = Math.PI / 2) {
  st.glide = { az0: st.az, az1, panY0: st.panY, panY1, r0: st.radius, r1, p0: st.polar, p1: polar1, bob0: st.bob, t0: performance.now(), dur };
  st.idle = false; st.rotVel = 0; st.panVel = 0; st.polarVel = 0;
}
function settleToFront(st: SceneState, extraTurns: number, dur: number) {
  const forward = (((FRONT_AZ - st.az) % TAU) + TAU) % TAU;      // spin FORWARD into the next front
  const az1 = st.az + forward + TAU * extraTurns;
  glideTo(st, az1, 0, st.base ? st.base.radius0 : st.radius, dur);
}

export function BlenderBody() {
  const mountRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const degRef = useRef<HTMLSpanElement>(null);
  const three = useRef<SceneState | null>(null);
  const mountedRef = useRef(false);

  const [sex, setSex] = useState<"male" | "female">("male");
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<CategoryId>("muscular");
  const [hovered, setHovered] = useState<MuscleId | null>(null);
  const [selected, setSelected] = useState<MuscleId | null>(null);
  const [labels, setLabels] = useState(false);
  const [freeOrbit, setFreeOrbit] = useState(false);
  const [workout, setWorkout] = useState(false);
  const [workoutSet, setWorkoutSet] = useState<Set<MuscleId>>(new Set());
  const [pickingDay, setPickingDay] = useState(false);
  const [sentMsg, setSentMsg] = useState<string | null>(null);

  const centered = useCardCentered();
  const engaged = useCardEngaged();
  const focus = hovered ?? selected;
  const muted = !engaged;
  const chrome = engaged ? "" : "pointer-events-none";

  // ── set up renderer / scene / camera + the turntable loop (once) ────────────
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);
    const dom = renderer.domElement;
    dom.style.width = "100%"; dom.style.height = "100%"; dom.style.display = "block";
    dom.style.touchAction = "none"; dom.style.cursor = "grab";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.01, 100);

    const st: SceneState = {
      renderer, scene, camera, model: null, raf: 0, run: true,
      base: null, az: FRONT_AZ, panY: 0, radius: 3, bob: 0, polar: Math.PI / 2,
      rotVel: 0, panVel: 0, polarVel: 0, idle: true, dragging: false, free: false, glide: null, labels: false,
    };
    three.current = st;

    const resize = () => {
      const w = mount.clientWidth || 1, h = mount.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(mount);

    const compose = () => {
      const yy = (st.base ? st.base.targetY0 : 0.95) + st.panY + st.bob;
      const sinP = Math.sin(st.polar), cosP = Math.cos(st.polar);   // polar = PI/2 → level turntable
      camera.position.set(st.radius * sinP * Math.sin(st.az), yy + st.radius * cosP, st.radius * sinP * Math.cos(st.az));
      camera.up.set(0, 1, 0);
      camera.lookAt(0, yy, 0);
    };

    // ── custom turntable input (replaces OrbitControls) ──────────────────────
    const ptrs = new Map<number, [number, number]>();
    let drag: { x: number; y: number; az: number; panY: number; polar: number; panK: number } | null = null;
    let pinchD: number | null = null;
    let lastTap = 0;

    const doReset = () => { setSelected(null); setHovered(null); glideTo(st, nearestFront(st.az), 0, st.base ? st.base.radius0 : st.radius, 700); };

    const onDown = (e: PointerEvent) => {
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      const now = performance.now();
      if (ptrs.size === 1 && now - lastTap < 280) { lastTap = now; doReset(); return; }   // double-tap → recenter
      lastTap = now;
      try { dom.setPointerCapture(e.pointerId); } catch { /* gone */ }
      st.glide = null; st.idle = false; st.rotVel = 0; st.panVel = 0; st.bob = 0;   // grab a moving body
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()]; pinchD = Math.hypot(a[0] - b[0], a[1] - b[1]); drag = null; st.dragging = true;
      } else {
        st.dragging = true;
        const visH = 2 * st.radius * FOV_HALF_TAN;                 // world height across the viewport
        const panK = visH / (mount.clientHeight || 1);            // 1:1 vertical drag
        drag = { x: e.clientX, y: e.clientY, az: st.az, panY: st.panY, polar: st.polar, panK };
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size >= 2 && pinchD) {                              // pinch → zoom
        const [a, b] = [...ptrs.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (d > 0) { st.radius = clampR(st.radius * (pinchD / d), st.base); pinchD = d; }
        return;
      }
      if (!drag) return;
      const hSign = st.free ? -1 : 1;                             // orbit inverts horizontal too
      const naz = drag.az + (e.clientX - drag.x) * DRAG_K * hSign; // horizontal → spin
      st.rotVel = (naz - st.az) * VEL_CAPTURE;                     // momentum source
      st.az = naz;
      if (st.free) {                                              // orbit → vertical drag TILTS (any angle, inverted)
        const nP = clampPolar(drag.polar - (e.clientY - drag.y) * TILT_K);
        st.polarVel = (nP - st.polar) * VEL_CAPTURE;              // same momentum capture as the spin
        st.polar = nP;
      } else {                                                    // turntable → vertical drag PANS
        const npanY = clampPan(drag.panY + (e.clientY - drag.y) * drag.panK, st.base);
        st.panVel = (npanY - st.panY) * VEL_CAPTURE;
        st.panY = npanY;
      }
    };
    const onUp = (e: PointerEvent) => {
      ptrs.delete(e.pointerId);
      if (ptrs.size < 2) pinchD = null;
      if (ptrs.size === 0) { drag = null; st.dragging = false; }   // release → momentum glide (loop)
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      st.glide = null;
      st.radius = clampR(st.radius * Math.exp(e.deltaY * 0.0012), st.base);
    };
    dom.addEventListener("pointerdown", onDown);
    dom.addEventListener("pointermove", onMove);
    dom.addEventListener("pointerup", onUp);
    dom.addEventListener("pointercancel", onUp);
    dom.addEventListener("wheel", onWheel, { passive: false });

    // ── labels projection ────────────────────────────────────────────────────
    const projV = new THREE.Vector3();
    const updateLabels = () => {
      const b = st.base; if (!b) return;
      const w = mount.clientWidth, h = mount.clientHeight;
      for (const m of MUSCLES) {
        const el = labelRefs.current[m.id];
        if (!el) continue;
        if (m.ly == null) { el.style.display = "none"; continue; }
        const t = clamp01((m.ly - LY_TOP) / (LY_BOT - LY_TOP));
        projV.set(0, b.h * (1 - t), 0).project(camera);
        if (projV.z > 1) { el.style.display = "none"; continue; }
        el.style.display = "";
        el.style.transform = `translate(${((projV.x * 0.5 + 0.5) * w).toFixed(1)}px, ${((-projV.y * 0.5 + 0.5) * h).toFixed(1)}px)`;
      }
    };

    // ── the loop ─────────────────────────────────────────────────────────────
    let last = performance.now(), phase = 0;
    const loop = () => {
      st.raf = requestAnimationFrame(loop);
      const now = performance.now();
      if (!st.run) { last = now; return; }                         // parked → paused
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const bobAmp = st.base ? st.base.h * 0.008 : 0.014;
      const panStop = st.base ? st.base.h * 0.00005 : 0.00005;
      if (st.glide) {                                              // settle / focus / recenter / level
        const g = st.glide;
        const t = Math.min(1, (now - g.t0) / g.dur), e = 1 - (1 - t) ** 4;   // easeOutQuart
        st.az = g.az0 + (g.az1 - g.az0) * e;
        st.panY = g.panY0 + (g.panY1 - g.panY0) * e;
        st.radius = g.r0 + (g.r1 - g.r0) * e;
        st.polar = g.p0 + (g.p1 - g.p0) * e;
        st.bob = g.bob0 * (1 - e);
        if (t >= 1) st.glide = null;
      } else if (st.idle) {                                        // preview tour + bob
        st.az += IDLE_SPEED * dt;
        phase += dt; st.bob = Math.sin(phase * BOB_HZ * TAU) * bobAmp;
      } else if (!st.dragging && (st.rotVel || st.panVel || st.polarVel)) {   // momentum glide (spin + pan/tilt)
        st.rotVel *= DECAY; st.panVel *= DECAY; st.polarVel *= DECAY;
        const spinning = Math.abs(st.rotVel) >= SPIN_STOP;
        const panning = Math.abs(st.panVel) >= panStop;
        const tilting = Math.abs(st.polarVel) >= SPIN_STOP;
        if (spinning) st.az += st.rotVel;
        if (panning) { const np = clampPan(st.panY + st.panVel, st.base); if (np === st.panY) st.panVel = 0; st.panY = np; }
        if (tilting) { const np = clampPolar(st.polar + st.polarVel); if (np === st.polar) st.polarVel = 0; st.polar = np; }
        if (!spinning && !panning && !tilting) { st.rotVel = 0; st.panVel = 0; st.polarVel = 0; }
      }
      compose();
      renderer.render(scene, camera);
      if (degRef.current) degRef.current.textContent = `${Math.round((((st.az - FRONT_AZ) * 180 / Math.PI) % 360 + 360) % 360)}°`;
      if (st.labels) updateLabels();
    };
    loop();

    return () => {
      cancelAnimationFrame(st.raf);
      ro.disconnect();
      dom.removeEventListener("pointerdown", onDown);
      dom.removeEventListener("pointermove", onMove);
      dom.removeEventListener("pointerup", onUp);
      dom.removeEventListener("pointercancel", onUp);
      dom.removeEventListener("wheel", onWheel);
      scene.traverse(o => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach(x => x.dispose()); else mat?.dispose();
      });
      renderer.dispose();
      dom.remove();
      three.current = null;
    };
  }, []);

  // ── (re)load the model when sex changes ────────────────────────────────────
  useEffect(() => {
    const st = three.current;
    if (!st) return;
    setLoading(true);
    const loader = new GLTFLoader();
    let cancelled = false;
    loader.load(url(MODELS[sex]), (gltf) => {
      if (cancelled) return;
      if (st.model) st.scene.remove(st.model);
      const model = gltf.scene;
      const wire = new THREE.MeshBasicMaterial({ color: 0xd6d2ff, wireframe: true, transparent: true, opacity: 0.85 });
      model.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.material = wire; });
      const box = new THREE.Box3().setFromObject(model);
      const cc = box.getCenter(new THREE.Vector3());
      model.position.x -= cc.x; model.position.z -= cc.z; model.position.y -= box.min.y;   // feet on the ground, centred
      st.scene.add(model);
      st.model = model;
      const h = box.max.y - box.min.y;
      st.base = { h, targetY0: h * 0.5, radius0: h * 1.15 };
      st.panY = 0; st.bob = 0; st.radius = h * 1.15; st.polar = Math.PI / 2; st.rotVel = 0; st.panVel = 0; st.polarVel = 0; st.glide = null;
      setLoading(false);
    }, undefined, () => setLoading(false));
    return () => { cancelled = true; };
  }, [sex]);

  // ── engagement state machine (mirrors the SVG module) ──────────────────────
  //   parked  → frozen at the front · preview → idle tour · engaged → settle+hold
  useEffect(() => {
    const st = three.current; if (!st) return;
    st.run = centered;
    if (!centered) {
      st.idle = false; st.glide = null; st.rotVel = 0; st.panVel = 0; st.polarVel = 0; st.az = FRONT_AZ; st.panY = 0; st.bob = 0; st.polar = Math.PI / 2;
    } else if (engaged) {
      st.idle = false;
      if (mountedRef.current) settleToFront(st, 2, 1600);          // present the model with a flourish
      else { st.glide = null; st.az = FRONT_AZ; st.panY = 0; st.bob = 0; st.polar = Math.PI / 2; if (st.base) st.radius = st.base.radius0; }
    } else {
      st.idle = true; st.glide = null; st.rotVel = 0; st.panVel = 0; st.polarVel = 0; st.panY = 0; st.az = FRONT_AZ; st.polar = Math.PI / 2;
    }
    mountedRef.current = true;
  }, [centered, engaged]);

  useEffect(() => { if (three.current) three.current.labels = labels; }, [labels]);

  // orbit mode: vertical drag tilts (view from any angle); leaving it re-levels the camera
  useEffect(() => {
    const st = three.current; if (!st) return;
    st.free = freeOrbit;
    if (!freeOrbit && Math.abs(st.polar - Math.PI / 2) > 1e-3) glideTo(st, st.az, st.panY, st.radius, 500);
  }, [freeOrbit]);

  // a selection presents that body region; clearing it reframes the whole body
  useEffect(() => {
    const st = three.current;
    if (!st || !st.base) return;
    const m = selected ? MUSCLES.find(x => x.id === selected) : null;
    if (m && m.ly != null) {
      const t = clamp01((m.ly - LY_TOP) / (LY_BOT - LY_TOP));
      const panY1 = st.base.h * (1 - t) - st.base.targetY0;
      glideTo(st, nearestFront(st.az), panY1, st.base.h * 0.72, 700);
    } else {
      glideTo(st, nearestFront(st.az), 0, st.base.radius0, 700);
    }
  }, [selected]);

  // ── view controls ──────────────────────────────────────────────────────────
  const zoom = (f: number) => { const st = three.current; if (!st) return; st.glide = null; st.radius = clampR(st.radius / f, st.base); };
  const nudgeSpin = (dir: 1 | -1) => { const st = three.current; if (!st) return; st.glide = null; st.idle = false; st.bob = 0; st.rotVel = dir * NUDGE; };
  const resetAll = () => { setSelected(null); setHovered(null); const st = three.current; if (st?.base) glideTo(st, nearestFront(st.az), 0, st.base.radius0, 700); };

  // ── selectors ───────────────────────────────────────────────────────────────
  const pickSex = (s: "male" | "female") => { if (s === sex) return; setSex(s); setSelected(null); setHovered(null); };
  const pickCategory = (id: CategoryId) => { setCategory(id); setSelected(null); setHovered(null); };

  // ── workout builder ──────────────────────────────────────────────────────────
  const tapMuscle = (m: MuscleId) => {
    if (workout) {
      setWorkoutSet(prev => { const next = new Set(prev); next.has(m) ? next.delete(m) : next.add(m); return next; });
    } else {
      setSelected(s => (s === m ? null : m));
    }
  };
  const sentTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(sentTimer.current), []);
  const sendWorkout = (d: Date) => {
    if (workoutSet.size === 0) { setPickingDay(false); return; }
    const s = loadTasksState();
    const name = `Workout — ${d.toLocaleString("en", { month: "short" })} ${d.getDate()}`;
    const items = MUSCLES.filter(m => workoutSet.has(m.id))
      .map(m => ({ id: crypto.randomUUID(), text: `Train ${m.label}`, done: false }));
    const list = { id: crypto.randomUUID(), name, items, relevance: "once" as const, lastReset: Date.now(), date: d.getTime() };
    const next = { ...s, lists: [...s.lists, list], activeId: list.id };
    localStorage.setItem("petra-tasks-v2", JSON.stringify(next));
    window.dispatchEvent(new CustomEvent("petra-tasks-refresh"));
    setPickingDay(false); setWorkout(false); setWorkoutSet(new Set());
    setSentMsg(`${name} → Task List`);
    window.clearTimeout(sentTimer.current);
    sentTimer.current = window.setTimeout(() => setSentMsg(null), 2800);
  };
  const dayOptions = () => Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i);
    return d;
  });

  const focusBlurb = focus ? MUSCLES.find(m => m.id === focus) : null;

  return (
    <div className="relative h-full w-full select-none">
      <style>{`@keyframes bb-sway{0%,100%{transform:translate(0,0)}12%{transform:translate(-6px,0)}25%{transform:translate(6px,0)}37%{transform:translate(0,0)}62%{transform:translate(0,-6px)}75%{transform:translate(0,6px)}87%{transform:translate(0,0)}}
.bb-sway{animation:bb-sway 4s ease-in-out infinite}
@keyframes bb-cue-h{0%,37%{opacity:1}50%,87%{opacity:.2}100%{opacity:1}}
@keyframes bb-cue-v{0%,37%{opacity:.2}50%,87%{opacity:1}100%{opacity:.2}}
.bb-cue-h{animation:bb-cue-h 4s ease-in-out infinite}
.bb-cue-v{animation:bb-cue-v 4s ease-in-out infinite}`}</style>

      {/* stage — the wireframe model fills the card */}
      <div ref={mountRef} className="absolute inset-0" style={{ touchAction: "none" }} />

      {/* projected muscle labels */}
      {labels && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {MUSCLES.map(m => (
            <span key={m.id} ref={el => { labelRefs.current[m.id] = el; }}
              className="absolute top-0 left-0 whitespace-nowrap text-[8px] font-mono tracking-wide will-change-transform"
              style={{ color: focus === m.id ? "rgba(214,210,255,1)" : "rgba(205,215,230,0.6)", marginLeft: 8, marginTop: -4 }}>
              {m.label}
            </span>
          ))}
        </div>
      )}

      {loading && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="text-[11px] font-mono tracking-[0.2em] uppercase text-muted-foreground/50">loading model…</span>
        </div>
      )}

      {/* ── Model + category selectors — top-right ── */}
      <CardSlot slot="top-right">
        <div inert={muted} className={`flex gap-1 rounded-full p-1 ${CAPSULE} ${chrome}`}>
          {(["male", "female"] as const).map(s => (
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
          <button disabled title="Organs — coming soon"
            className="px-3.5 py-1.5 rounded-full text-xs font-mono text-muted-foreground/35 cursor-not-allowed whitespace-nowrap">
            Organs · soon
          </button>
        </div>
      </CardSlot>

      {/* ── Muscle groups — left edge ── */}
      <CardSlot slot="left">
        {MUSCLES.map(m => {
          const on = focus === m.id || (workout && workoutSet.has(m.id));
          return (
            <button key={m.id} inert={muted} title={m.label}
              onPointerEnter={() => setHovered(m.id)}
              onPointerLeave={() => setHovered(h => (h === m.id ? null : h))}
              onClick={() => tapMuscle(m.id)}
              className={`flex items-center gap-1.5 h-9 px-3 rounded-full text-xs whitespace-nowrap transition-all duration-200 ${CAPSULE} ${chrome} ${
                on ? "!bg-primary text-primary-foreground shadow-sm shadow-primary/30" : "text-muted-foreground/70 hover:text-foreground"}`}
            >
              <span className="w-4 h-4 flex items-center justify-center flex-shrink-0"
                dangerouslySetInnerHTML={{ __html: MUSCLE_ICONS[m.id] }} />
              <span className="w-7 text-center tracking-wide">{ABBR[m.id]}</span>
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

      {/* ── Workout builder — bottom-left ── */}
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

      {/* ── Done → pick the day → send to the Task List — bottom-right ── */}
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

      {/* ── View controls — right edge ── */}
      <CardSlot slot="right">
        <div className="relative" inert={muted}>
          <div className={`flex flex-col items-center rounded-full overflow-hidden ${CAPSULE} ${chrome}`}>
            <Ctrl onClick={resetAll} title="Recenter"><Crosshair className="w-4 h-4" /></Ctrl>
            <Ctrl onClick={() => zoom(1.2)}  title="Zoom in"><ZoomIn   className="w-4 h-4" /></Ctrl>
            <Ctrl onClick={() => zoom(0.84)} title="Zoom out"><ZoomOut className="w-4 h-4" /></Ctrl>
            <Ctrl onClick={() => nudgeSpin(-1)} title="Spin left"><RotateCcw className="w-4 h-4" /></Ctrl>
            <Ctrl onClick={() => nudgeSpin(1)}  title="Spin right"><RotateCw  className="w-4 h-4" /></Ctrl>
          </div>
          <span ref={degRef}
            className={`absolute left-full top-0 ml-2 h-8 px-2.5 flex items-center rounded-full text-[10px] font-mono tabular-nums pointer-events-none ${CAPSULE}`}
            style={{ color: "rgba(255,255,255,0.55)" }}>0°</span>
        </div>
        {/* orbit toggle — below the controls · off = turntable (drag pans), on = free orbit (drag tilts to any angle) */}
        <button inert={muted} onClick={() => setFreeOrbit(v => !v)} role="switch" aria-checked={freeOrbit}
          title={freeOrbit ? "Orbit on — drag up/down to view from any angle" : "Orbit off — drag up/down pans (turntable)"}
          className={`w-10 h-10 flex items-center justify-center rounded-full transition-colors ${CAPSULE} ${chrome} ${
            freeOrbit ? "!bg-primary text-primary-foreground shadow-sm shadow-primary/30" : "text-muted-foreground/70 hover:text-foreground"}`}>
          <Orbit className="w-4 h-4" />
        </button>
      </CardSlot>

      {/* Info panel — while a muscle is highlighted */}
      {focusBlurb && (
        <div className="absolute left-5 bottom-10 z-10 max-w-[250px] rounded-2xl border border-white/[0.08] px-4 py-3 pointer-events-none"
          style={{ background: "rgba(10,10,14,0.85)", backdropFilter: "blur(12px)" }}>
          <div className="text-[12px] font-medium text-white mb-0.5">{focusBlurb.label}</div>
          <div className="text-[10px] leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>{focusBlurb.blurb}</div>
        </div>
      )}

      {/* preview gesture — a swaying hand ringed by chevrons: swipe, grab, pan up/down */}
      {!engaged && (
        <div className="pointer-events-none absolute bottom-7 inset-x-0 flex flex-col items-center gap-0.5" style={{ color: "rgba(255,255,255,0.38)" }}>
          <ChevronUp className="w-3.5 h-3.5 bb-cue-v" />
          <div className="flex items-center gap-2.5">
            <ChevronLeft className="w-4 h-4 bb-cue-h" />
            <Hand className="w-5 h-5 bb-sway" />
            <ChevronRight className="w-4 h-4 bb-cue-h" />
          </div>
          <ChevronDown className="w-3.5 h-3.5 bb-cue-v" />
        </div>
      )}
    </div>
  );
}

function Ctrl({ onClick, title, children }: { onClick: () => void; title: string; children: ReactNode }) {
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
