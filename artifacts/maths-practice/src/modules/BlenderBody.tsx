// ─── Blender Body ─────────────────────────────────────────────────────────────
// A stationary anatomical exhibit observed by a true ORBIT CAMERA. The model
// NEVER moves — every interaction moves only the camera, which orbits a soft,
// dynamic pivot (a "pivot volume" that migrates to whatever region you inspect).
// Premium DCC/CAD feel: unlimited yaw, pitch clamped so it can never flip, weighty
// momentum/inertia on release, dolly zoom (moving through world space at a constant
// focal length — never an FOV change). Selecting a muscle smoothly relocates the
// pivot + dollies in while PRESERVING the current viewing angle. Four camera modes
// tweak the constraints (Orbit default · Free · Turn · Level).
// Full floating-capsule chrome (sex/category, camera-mode selector, muscle rail,
// Labels, workout builder → Task List, view controls + live heading, info, cue).
import { useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { ZoomIn, ZoomOut, RotateCcw, RotateCw, Crosshair, Hand, ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from "lucide-react";
import { CardSlot, useCardCentered, useCardEngaged } from "@/components/CardSlots";
import { MUSCLES, MUSCLE_ICONS, type MuscleId } from "@/modules/anatomyData";
import { loadState as loadTasksState } from "@/modules/ModuleTasks";
import { getDevMode, onDevModeChange } from "@/lib/devMode";

const CAPSULE = "bg-background/85 backdrop-blur-2xl border border-white/[0.07] shadow-[0_4px_24px_rgba(0,0,0,0.4)]";
const MODELS: Record<"male" | "female", string> = { male: "body_male.glb", female: "body_female.glb" };
const url = (f: string) => `${import.meta.env.BASE_URL}models/${f}`;

// ── Dev Mode: tessellation REFINEMENT system ─────────────────────────────────
type TessDir = { id: string; label: string; blurb: string };
const TESS_FAMILIES: { family: string; dirs: TessDir[] }[] = [
  {
    family: "Engineered Panels",
    dirs: [
      { id: "1_biomech_armour",   label: "Biomech Armour",  blurb: "Interlocking medium plates" },
      { id: "2_apple_industrial", label: "Apple Industrial", blurb: "Soft, seamless unibody panels" },
      { id: "3_supercar_panels",  label: "Supercar",         blurb: "Flowing lengthwise panels" },
      { id: "4_medical_exo",      label: "Medical Exo",      blurb: "Finer segmented functional plates" },
      { id: "5_cybernetic_shell", label: "Cybernetic",       blurb: "Crisp geometric facets" },
    ],
  },
];
const dirUrl = (id: string) => url(`directions/${id}.glb`);

const CATEGORIES = [{ id: "muscular", label: "Muscular" }] as const;
type CategoryId = (typeof CATEGORIES)[number]["id"];

type CamMode = "bounded" | "arcball" | "turntable" | "autolevel";
const CAM_MODES: { id: CamMode; label: string; title: string }[] = [
  { id: "bounded",   label: "Orbit", title: "Orbit — the camera circles the exhibit; unlimited yaw, tilt clamped so it never flips" },
  { id: "arcball",   label: "Free",  title: "Free orbit — the widest tilt range, still clamped away from the poles" },
  { id: "turntable", label: "Turn",  title: "Turntable — the camera circles horizontally only, staying level" },
  { id: "autolevel", label: "Level", title: "Auto-level orbit — tilt eases back to eye-level when you let go" },
];

const ABBR: Record<MuscleId, string> = {
  neck: "NEC", shoulders: "SHO", chest: "CHE", back: "BAC", abs: "ABS",
  obliques: "OBL", biceps: "BIC", triceps: "TRI", forearms: "FOR",
  glutes: "GLU", quads: "QUA", hamstrings: "HAM", calves: "CAL",
};

// legacy SVG head/feet band (viewBox units) → a muscle's label anchor maps to a
// height fraction of the model so selecting one migrates the pivot to that region
const LY_TOP = 130, LY_BOT = 866;

// motion constants
const TAU = Math.PI * 2;
const IDLE_SPEED = TAU / 26;    // rad/s — a slow museum orbit while previewing
const DECAY = 0.94;             // per-frame (60fps) momentum decay
const MOM_STOP = 0.00025;       // rad/frame — momentum cutoff
const ROT_SPEED = 0.009;        // rad/px of drag (camera orbit)
const VEL_CAPTURE = 0.6;        // release momentum = last frame's angle * this
const NUDGE = 0.09;             // spin-button impulse (rad/frame)
const PIVOT_RATE = 6.5;         // how fast the soft pivot migrates (1/s) — smooth, never a jump
const ZOOM_RATE = 14;           // dolly smoothing (1/s)
const AUTOLEVEL_K = 0.06;       // auto-level ease toward eye-level per frame
const PITCH_MAX = 1.45;         // ~83° — clamp so the orbit never flips over the pole (no gimbal lock)
const PITCH_MAX_FREE = 1.54;    // ~88° for the "Free" mode
const FRONT_YAW = Math.PI;      // CAMERA azimuth offset (not a model transform): écorché faces −Z at identity, so yaw 0 = camera at the front

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const pitchLimit = (mode: CamMode) => (mode === "arcball" ? PITCH_MAX_FREE : PITCH_MAX);
const clampPitch = (p: number, mode: CamMode) => { const m = pitchLimit(mode); return Math.max(-m, Math.min(m, p)); };
const nearestFront = (yaw: number) => Math.round(yaw / TAU) * TAU;   // closest camera-front azimuth

type Base = { h: number; radius0: number };
type Home = { yaw: number; pitch: number; radius: number; pivot: THREE.Vector3 };
type Glide = { yaw0: number; yaw1: number; pitch0: number; pitch1: number; t0: number; dur: number };
type SceneState = {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera;
  model: THREE.Group | null;    // the FIXED anatomical exhibit — never moved by the user
  raf: number; run: boolean;
  base: Base | null;
  pivot: THREE.Vector3; pivotTarget: THREE.Vector3;   // soft dynamic orbit centre (migrates smoothly)
  yaw: number; pitch: number; yawVel: number; pitchVel: number;   // CAMERA orbit angles + momentum
  radius: number; radiusTarget: number;               // camera distance from the pivot (dolly)
  home: Home;                                          // default composition (centre of mass, front)
  mode: CamMode; idle: boolean; dragging: boolean;
  glide: Glide | null; labels: boolean;
};

const clampR = (v: number, base: Base | null) => { const mn = base ? base.h * 0.28 : 0.5, mx = base ? base.h * 3.5 : 20; return Math.max(mn, Math.min(mx, v)); };

// recenter / engage → ease the camera angles to a target (pivot + radius migrate on their own)
function glideCam(st: SceneState, yaw1: number, pitch1: number, dur: number) {
  st.glide = { yaw0: st.yaw, yaw1, pitch0: st.pitch, pitch1, t0: performance.now(), dur };
  st.idle = false; st.yawVel = 0; st.pitchVel = 0;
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
  const [mode, setMode] = useState<CamMode>("bounded");
  const [workout, setWorkout] = useState(false);
  const [workoutSet, setWorkoutSet] = useState<Set<MuscleId>>(new Set());
  const [pickingDay, setPickingDay] = useState(false);
  const [sentMsg, setSentMsg] = useState<string | null>(null);
  const [devMode, setDevModeState] = useState(getDevMode);
  useEffect(() => onDevModeChange(setDevModeState), []);
  const [variant, setVariant] = useState<string>("base");

  const centered = useCardCentered();
  const engaged = useCardEngaged();
  const focus = hovered ?? selected;
  const muted = !engaged;
  const chrome = engaged ? "" : "pointer-events-none";

  // ── set up renderer / scene / orbit camera + the loop (once) ─────────────────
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
    const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100);   // FIXED focal length — zoom is dolly, never FOV

    const st: SceneState = {
      renderer, scene, camera, model: null, raf: 0, run: true, base: null,
      pivot: new THREE.Vector3(), pivotTarget: new THREE.Vector3(),
      yaw: 0, pitch: 0.06, yawVel: 0, pitchVel: 0, radius: 3, radiusTarget: 3,
      home: { yaw: 0, pitch: 0.06, radius: 3, pivot: new THREE.Vector3() },
      mode: "bounded", idle: true, dragging: false, glide: null, labels: false,
    };
    three.current = st;
    // Invariant probe for the non-negotiable rule "the model is NEVER manipulated". Call
    // window.__bodyInvariant() in the console before/after any rotate/zoom/pan/select — the model
    // matrix MUST be byte-identical (identity) every time; only the camera position changes.
    (window as unknown as { __bodyInvariant?: () => unknown }).__bodyInvariant = () => ({
      modelMatrix: st.model ? st.model.matrixWorld.elements.map(n => Math.round(n * 1e4) / 1e4) : null,
      modelIsIdentity: st.model ? st.model.matrixWorld.elements.every((n, i) => Math.abs(n - (i % 5 === 0 ? 1 : 0)) < 1e-6) : null,
      cameraPos: [camera.position.x, camera.position.y, camera.position.z].map(n => Math.round(n * 1e3) / 1e3),
    });

    const resize = () => {
      const w = mount.clientWidth || 1, h = mount.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(mount);

    // camera orbits the pivot on a sphere: unlimited yaw, clamped pitch (never flips).
    // The MODEL is never transformed — it sits at identity in world space. The default
    // "front" view is achieved by OFFSETTING THE CAMERA azimuth by FRONT_YAW (so yaw 0 =
    // looking at the écorché's front), not by rotating the model.
    const compose = () => {
      const cosP = Math.cos(st.pitch), sinP = Math.sin(st.pitch), p = st.pivot;
      const az = st.yaw + FRONT_YAW;                       // camera azimuth (model stays identity)
      camera.position.set(
        p.x + st.radius * cosP * Math.sin(az),
        p.y + st.radius * sinP,
        p.z + st.radius * cosP * Math.cos(az),
      );
      camera.up.set(0, 1, 0);
      camera.lookAt(p.x, p.y, p.z);
    };

    // ── input — the camera orbits; the model never moves ─────────────────────
    const ptrs = new Map<number, [number, number]>();
    let last: { x: number; y: number } | null = null;
    let pinchD: number | null = null;
    let lastTap = 0;

    const doReset = () => { setSelected(null); setHovered(null); if (st.base) { st.pivotTarget.copy(st.home.pivot); st.radiusTarget = st.home.radius; glideCam(st, nearestFront(st.yaw), st.home.pitch, 700); } };

    const onDown = (e: PointerEvent) => {
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      const now = performance.now();
      if (ptrs.size === 1 && now - lastTap < 280) { lastTap = now; doReset(); return; }   // double-tap → recenter
      lastTap = now;
      try { dom.setPointerCapture(e.pointerId); } catch { /* gone */ }
      st.glide = null; st.idle = false; st.yawVel = 0; st.pitchVel = 0;   // grab an in-flight camera
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()]; pinchD = Math.hypot(a[0] - b[0], a[1] - b[1]); last = null; st.dragging = true;
      } else {
        st.dragging = true; last = { x: e.clientX, y: e.clientY };
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size >= 2 && pinchD) {                              // pinch → dolly
        const [a, b] = [...ptrs.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (d > 0) { st.radiusTarget = clampR(st.radiusTarget * (pinchD / d), st.base); pinchD = d; }
        return;
      }
      if (!last || !st.model) return;
      const dx = e.clientX - last.x, dy = e.clientY - last.y; last = { x: e.clientX, y: e.clientY };
      st.glide = null;
      const dyaw = -dx * ROT_SPEED;                                // drag right → the exhibit's near face swings right (camera orbits)
      st.yaw += dyaw; st.yawVel = dyaw * VEL_CAPTURE;
      if (st.mode !== "turntable") {                              // tilt (clamped) — Turn locks it
        const np = clampPitch(st.pitch - dy * ROT_SPEED, st.mode);
        st.pitchVel = (np - st.pitch) * VEL_CAPTURE;
        st.pitch = np;
      }
    };
    const onUp = (e: PointerEvent) => {
      ptrs.delete(e.pointerId);
      if (ptrs.size < 2) pinchD = null;
      if (ptrs.size === 0) { last = null; st.dragging = false; }   // release → momentum glide (loop)
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      st.radiusTarget = clampR(st.radiusTarget * Math.exp(e.deltaY * 0.0012), st.base);   // dolly toward/away from the pivot
    };
    dom.addEventListener("pointerdown", onDown);
    dom.addEventListener("pointermove", onMove);
    dom.addEventListener("pointerup", onUp);
    dom.addEventListener("pointercancel", onUp);
    dom.addEventListener("wheel", onWheel, { passive: false });

    // ── labels project fixed world points on the stationary model ────────────
    const projV = new THREE.Vector3();
    const updateLabels = () => {
      const b = st.base; if (!b) return;
      const w = mount.clientWidth, h = mount.clientHeight;
      for (const m of MUSCLES) {
        const el = labelRefs.current[m.id];
        if (!el) continue;
        if (m.ly == null) { el.style.display = "none"; continue; }
        const t = clamp01((m.ly - LY_TOP) / (LY_BOT - LY_TOP));
        projV.set(0, b.h * (0.5 - t), 0).project(camera);          // a fixed point on the model's spine
        if (projV.z > 1) { el.style.display = "none"; continue; }
        el.style.display = "";
        el.style.transform = `translate(${((projV.x * 0.5 + 0.5) * w).toFixed(1)}px, ${((-projV.y * 0.5 + 0.5) * h).toFixed(1)}px)`;
      }
    };

    // ── the loop ─────────────────────────────────────────────────────────────
    let last2 = performance.now();
    const loop = () => {
      st.raf = requestAnimationFrame(loop);
      const now = performance.now();
      if (!st.run) { last2 = now; return; }
      const dt = Math.min(0.05, (now - last2) / 1000); last2 = now;
      // the soft pivot + dolly migrate smoothly toward their targets, EVERY frame
      st.pivot.lerp(st.pivotTarget, 1 - Math.exp(-PIVOT_RATE * dt));
      st.radius += (st.radiusTarget - st.radius) * (1 - Math.exp(-ZOOM_RATE * dt));
      // camera angles: recenter/engage glide · idle museum-orbit · release momentum
      if (st.glide) {
        const g = st.glide, t = Math.min(1, (now - g.t0) / g.dur), e = 1 - (1 - t) ** 4;   // easeOutQuart
        st.yaw = g.yaw0 + (g.yaw1 - g.yaw0) * e;
        st.pitch = g.pitch0 + (g.pitch1 - g.pitch0) * e;
        if (t >= 1) { st.glide = null; st.yaw = nearestFront(st.yaw) === st.yaw ? 0 : st.yaw; }
      } else if (st.idle) {
        st.yaw += IDLE_SPEED * dt;
      } else if (!st.dragging && (st.yawVel || st.pitchVel)) {
        const f = Math.pow(DECAY, dt * 60);
        st.yawVel *= f; st.pitchVel *= f;
        if (Math.abs(st.yawVel) < MOM_STOP) st.yawVel = 0;
        if (Math.abs(st.pitchVel) < MOM_STOP) st.pitchVel = 0;
        if (st.yawVel) st.yaw += st.yawVel;
        if (st.pitchVel) { const np = clampPitch(st.pitch + st.pitchVel, st.mode); if (np === st.pitch) st.pitchVel = 0; st.pitch = np; }
      }
      if (st.mode === "autolevel" && !st.dragging && !st.glide && Math.abs(st.pitch) > 1e-4) st.pitch += -st.pitch * AUTOLEVEL_K;
      compose();
      renderer.render(scene, camera);
      if (degRef.current) degRef.current.textContent = `${Math.round(((st.yaw * 180 / Math.PI) % 360 + 360) % 360)}°`;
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

  // ── (re)load the model when sex/variant changes ────────────────────────────
  useEffect(() => {
    const st = three.current;
    if (!st) return;
    setLoading(true);
    const loader = new GLTFLoader();
    let cancelled = false;
    const modelUrl = variant === "base" ? url(MODELS[sex]) : dirUrl(variant);
    loader.load(modelUrl, (gltf) => {
      if (cancelled) return;
      if (st.model) st.scene.remove(st.model);
      const raw = gltf.scene;
      const wire = new THREE.MeshBasicMaterial({ color: 0xd6d2ff, wireframe: true, transparent: true, opacity: 0.85 });
      raw.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.material = wire; });
      const box = new THREE.Box3().setFromObject(raw);
      const cc = box.getCenter(new THREE.Vector3());
      raw.position.set(-cc.x, -cc.y, -cc.z);              // centre the geometry on the origin — set ONCE at load, never again
      const exhibit = new THREE.Group();
      // The exhibit stays at IDENTITY (no rotation, no translation) for the whole lifetime of the app —
      // the model is a sculpture bolted to the floor. The front-facing default view is the CAMERA's job
      // (compose() offsets the azimuth by FRONT_YAW). Nothing here or anywhere else ever transforms it.
      exhibit.add(raw);
      st.scene.add(exhibit);
      st.model = exhibit;
      const h = box.max.y - box.min.y;
      const r0 = h * 1.28;
      st.base = { h, radius0: r0 };
      // default pivot ≈ centre of mass: lower sternum / upper abdomen, centred L-R
      const com = new THREE.Vector3(0, h * 0.10, 0);
      st.home = { yaw: 0, pitch: 0.06, radius: r0, pivot: com.clone() };
      st.pivot.copy(com); st.pivotTarget.copy(com);
      st.yaw = 0; st.pitch = 0.06; st.yawVel = 0; st.pitchVel = 0;
      st.radius = r0; st.radiusTarget = r0; st.glide = null;
      setLoading(false);
    }, undefined, () => setLoading(false));
    return () => { cancelled = true; };
  }, [sex, variant]);

  // ── engagement: parked → still at front · preview → slow orbit · engaged → settle ──
  useEffect(() => {
    const st = three.current; if (!st) return;
    st.run = centered;
    const home = () => {
      if (!st.base) return;
      st.glide = null; st.yawVel = 0; st.pitchVel = 0;
      st.yaw = st.home.yaw; st.pitch = st.home.pitch; st.radius = st.home.radius; st.radiusTarget = st.home.radius;
      st.pivot.copy(st.home.pivot); st.pivotTarget.copy(st.home.pivot);
    };
    if (!centered) {
      st.idle = false; home();
    } else if (engaged) {
      st.idle = false;
      if (mountedRef.current && st.base) {
        st.pivotTarget.copy(st.home.pivot); st.radiusTarget = st.home.radius;
        glideCam(st, st.yaw + (((0 - st.yaw) % TAU) + TAU) % TAU + TAU, st.home.pitch, 1500);   // orbit to front with a flourish turn
      } else home();
    } else {
      st.idle = true; home();
    }
    mountedRef.current = true;
  }, [centered, engaged]);

  useEffect(() => { if (three.current) three.current.labels = labels; }, [labels]);

  // camera mode — just changes the constraints; re-clamp the current tilt
  useEffect(() => {
    const st = three.current; if (!st) return;
    st.mode = mode;
    st.pitch = clampPitch(st.pitch, mode);
    if (mode === "turntable") st.pitchVel = 0;
  }, [mode]);

  // a selection MIGRATES the soft pivot to that region + dollies in — angle preserved
  useEffect(() => {
    const st = three.current;
    if (!st || !st.base) return;
    const m = selected ? MUSCLES.find(x => x.id === selected) : null;
    if (m && m.ly != null) {
      const t = clamp01((m.ly - LY_TOP) / (LY_BOT - LY_TOP));
      st.pivotTarget.set(0, st.base.h * (0.5 - t), 0);   // migrate the orbit centre to that anatomical height
      st.radiusTarget = st.base.h * 0.6;                 // dolly in to observe the region
    } else {
      st.pivotTarget.copy(st.home.pivot);
      st.radiusTarget = st.home.radius;
    }
  }, [selected]);

  // ── view controls ──────────────────────────────────────────────────────────
  const zoom = (f: number) => { const st = three.current; if (!st) return; st.radiusTarget = clampR(st.radiusTarget / f, st.base); };
  const nudgeSpin = (dir: 1 | -1) => { const st = three.current; if (!st) return; st.glide = null; st.idle = false; st.yawVel = dir * NUDGE; };
  const resetAll = () => { setSelected(null); setHovered(null); const st = three.current; if (st?.base) { st.pivotTarget.copy(st.home.pivot); st.radiusTarget = st.home.radius; glideCam(st, nearestFront(st.yaw), st.home.pitch, 700); } };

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

      {/* stage — the wireframe exhibit fills the card */}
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
        {/* camera-mode selector — Orbit (default) · Free · Turn · Level */}
        <div inert={muted} className={`flex gap-1 rounded-full p-1 ${CAPSULE} ${chrome}`}>
          {CAM_MODES.map(cm => (
            <button key={cm.id} onClick={() => setMode(cm.id)} title={cm.title}
              className={`px-2.5 py-1.5 rounded-full text-[11px] font-mono font-semibold transition-all duration-200 ${
                mode === cm.id ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30" : "text-muted-foreground/70 hover:text-foreground"}`}>
              {cm.label}
            </button>
          ))}
        </div>
        {/* DEV: tessellation refinement */}
        {devMode && (
          <div inert={muted} className={`flex flex-col gap-1.5 rounded-2xl p-2 max-w-[248px] ${CAPSULE} ${chrome}`}>
            <div className="px-1 text-[9px] font-mono uppercase tracking-[0.15em] text-muted-foreground/55">Tess · {TESS_FAMILIES[0].family}</div>
            <div className="flex flex-wrap gap-1">
              <button onClick={() => setVariant("base")} title="Current canonical mesh"
                className={`px-2 py-1 rounded-full text-[10px] font-mono font-semibold transition-colors ${
                  variant === "base" ? "bg-primary text-primary-foreground" : "text-muted-foreground/70 hover:text-foreground"}`}>Base</button>
              {TESS_FAMILIES[0].dirs.map(d => (
                <button key={d.id} onClick={() => setVariant(d.id)} title={d.blurb}
                  className={`px-2 py-1 rounded-full text-[10px] font-mono font-semibold transition-colors ${
                    variant === d.id ? "bg-primary text-primary-foreground" : "text-muted-foreground/70 hover:text-foreground"}`}>{d.label}</button>
              ))}
            </div>
          </div>
        )}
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
            <Ctrl onClick={() => nudgeSpin(-1)} title="Orbit left"><RotateCcw className="w-4 h-4" /></Ctrl>
            <Ctrl onClick={() => nudgeSpin(1)}  title="Orbit right"><RotateCw  className="w-4 h-4" /></Ctrl>
          </div>
          <span ref={degRef}
            className={`absolute left-full top-0 ml-2 h-8 px-2.5 flex items-center rounded-full text-[10px] font-mono tabular-nums pointer-events-none ${CAPSULE}`}
            style={{ color: "rgba(255,255,255,0.55)" }}>0°</span>
        </div>
      </CardSlot>

      {/* Info panel — while a muscle is highlighted */}
      {focusBlurb && (
        <div className="absolute left-5 bottom-10 z-10 max-w-[250px] rounded-2xl border border-white/[0.08] px-4 py-3 pointer-events-none"
          style={{ background: "rgba(10,10,14,0.85)", backdropFilter: "blur(12px)" }}>
          <div className="text-[12px] font-medium text-white mb-0.5">{focusBlurb.label}</div>
          <div className="text-[10px] leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>{focusBlurb.blurb}</div>
        </div>
      )}

      {/* preview gesture — a swaying hand ringed by chevrons: orbit the camera any direction */}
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
