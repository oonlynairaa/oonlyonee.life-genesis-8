// ─── Blender Body ─────────────────────────────────────────────────────────────
// Loads the Blender-authored master anatomical asset (.glb) and renders it as
// the OonlyOnee hollow wireframe on the dark card, driven by an ARCBALL /
// direct-object-manipulation controller — you grab the body and turn it:
//   • dragging spins the model about the axis PERPENDICULAR to the drag, by the
//     drag length — so the grabbed surface follows the cursor in ANY direction
//     (free tumble, no gimbal, no fixed axis)
//   • on release the spin keeps its axis and decelerates on the same curve
//     (angle *= 0.975/frame) — a long, smooth glide
//   • idle preview = a slow continuous turntable tour about the vertical + a bob
//   • engaging the card settles the body to the front on an easeOutQuart flourish
//   • the spin buttons give a ~quarter-turn push about the vertical; a muscle
//     frames that body region (front-on, zoomed) on the same glide.
// The model sits in a holder pivot centred on its own mass-centre, so it rotates
// in place. Full floating-capsule chrome (sex/category, muscle rail, Labels,
// workout builder → Task List, view controls + live heading, info, gesture cue).
import { useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { ZoomIn, ZoomOut, RotateCcw, RotateCw, Crosshair, Hand, ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from "lucide-react";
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

// motion constants — the arcball keeps the SVG turntable's release feel
const TAU = Math.PI * 2;
const IDLE_SPEED = TAU / 14;    // rad/s — one vertical tour every ~14s
const BOB_HZ = 0.18;            // idle bob cycles/s
const DECAY = 0.975;            // per-frame spin decay — higher = slower, smoother glide
const MOM_STOP = 0.0004;        // rad/frame — momentum cutoff
const ROT_SPEED = 0.011;        // rad/px of drag (~0.63°/px)
const VEL_CAPTURE = 0.55;       // release momentum = last frame's angle * this
const NUDGE = 0.085;            // spin-button impulse (~quarter turn), rad/frame
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const FRONT_YAW = Math.PI;      // the écorché .glb faces the fixed +Z camera after a π yaw

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

type Base = { h: number; radius0: number };
type Glide = { q0: THREE.Quaternion; q1: THREE.Quaternion; r0: number; r1: number; f0: number; f1: number; bob0: number; spin: number; t0: number; dur: number };
type SceneState = {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera;
  holder: THREE.Group | null;   // arcball-rotated pivot (centred on the body's mass-centre)
  model: THREE.Group | null;    // loaded gltf scene (kept for material swap / disposal)
  raf: number; run: boolean;
  base: Base | null;
  radius: number; focusY: number; bob: number;          // camera distance + look-target height + idle bob
  momAxis: THREE.Vector3; momAngle: number;              // arcball release momentum (axis + rad/frame)
  idle: boolean; dragging: boolean;
  glide: Glide | null;
  labels: boolean;
};

const clampR = (v: number, base: Base | null) => { const mn = base ? base.h * 0.45 : 0.5, mx = base ? base.h * 3.5 : 20; return Math.max(mn, Math.min(mx, v)); };
const FRONT_Q = new THREE.Quaternion().setFromAxisAngle(Y_AXIS, FRONT_YAW);   // "facing the camera" orientation

function glideTo(st: SceneState, q1: THREE.Quaternion, r1: number, f1: number, dur: number, spin = 0) {
  st.glide = {
    q0: st.holder ? st.holder.quaternion.clone() : new THREE.Quaternion(),
    q1: q1.clone(), r0: st.radius, r1, f0: st.focusY, f1, bob0: st.bob, spin,
    t0: performance.now(), dur,
  };
  st.idle = false; st.momAngle = 0;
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
  const [workout, setWorkout] = useState(false);
  const [workoutSet, setWorkoutSet] = useState<Set<MuscleId>>(new Set());
  const [pickingDay, setPickingDay] = useState(false);
  const [sentMsg, setSentMsg] = useState<string | null>(null);

  const centered = useCardCentered();
  const engaged = useCardEngaged();
  const focus = hovered ?? selected;
  const muted = !engaged;
  const chrome = engaged ? "" : "pointer-events-none";

  // ── set up renderer / scene / camera + the arcball loop (once) ───────────────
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
    const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100);

    const st: SceneState = {
      renderer, scene, camera, holder: null, model: null, raf: 0, run: true,
      base: null, radius: 3, focusY: 0, bob: 0,
      momAxis: new THREE.Vector3(0, 1, 0), momAngle: 0,
      idle: true, dragging: false, glide: null, labels: false,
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
      const fy = st.focusY + st.bob;                 // camera looks here; model rotates in place
      camera.position.set(0, fy, st.radius);
      camera.up.set(0, 1, 0);
      camera.lookAt(0, fy, 0);
    };

    // ── arcball input (direct object manipulation) ───────────────────────────
    const dQuat = new THREE.Quaternion();
    const axis = new THREE.Vector3();
    const ptrs = new Map<number, [number, number]>();
    let last: { x: number; y: number } | null = null;
    let pinchD: number | null = null;
    let lastTap = 0;

    const doReset = () => { setSelected(null); setHovered(null); glideTo(st, FRONT_Q, st.base ? st.base.radius0 : st.radius, 0, 700); };

    const onDown = (e: PointerEvent) => {
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      const now = performance.now();
      if (ptrs.size === 1 && now - lastTap < 280) { lastTap = now; doReset(); return; }   // double-tap → recenter
      lastTap = now;
      try { dom.setPointerCapture(e.pointerId); } catch { /* gone */ }
      st.glide = null; st.idle = false; st.momAngle = 0; st.bob = 0;   // grab a moving body
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()]; pinchD = Math.hypot(a[0] - b[0], a[1] - b[1]); last = null; st.dragging = true;
      } else {
        st.dragging = true; last = { x: e.clientX, y: e.clientY };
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
      if (!last || !st.holder) return;
      const dx = e.clientX - last.x, dy = e.clientY - last.y; last = { x: e.clientX, y: e.clientY };
      const angle = Math.hypot(dx, dy) * ROT_SPEED;
      if (angle > 1e-6) {
        axis.set(dy, dx, 0).normalize();                          // screen-perpendicular → grabbed point follows cursor
        dQuat.setFromAxisAngle(axis, angle);
        st.holder.quaternion.premultiply(dQuat);
        st.momAxis.copy(axis); st.momAngle = angle * VEL_CAPTURE;  // seed release momentum
      }
    };
    const onUp = (e: PointerEvent) => {
      ptrs.delete(e.pointerId);
      if (ptrs.size < 2) pinchD = null;
      if (ptrs.size === 0) { last = null; st.dragging = false; }   // release → momentum glide (loop)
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

    // ── labels projection (anchors ride the body as it tumbles) ──────────────
    const projV = new THREE.Vector3();
    const updateLabels = () => {
      const b = st.base, holder = st.holder; if (!b || !holder) return;
      const w = mount.clientWidth, h = mount.clientHeight;
      for (const m of MUSCLES) {
        const el = labelRefs.current[m.id];
        if (!el) continue;
        if (m.ly == null) { el.style.display = "none"; continue; }
        const t = clamp01((m.ly - LY_TOP) / (LY_BOT - LY_TOP));
        projV.set(0, b.h * (0.5 - t), 0).applyQuaternion(holder.quaternion).project(camera);   // point on the spine, rotated
        if (projV.z > 1) { el.style.display = "none"; continue; }
        el.style.display = "";
        el.style.transform = `translate(${((projV.x * 0.5 + 0.5) * w).toFixed(1)}px, ${((-projV.y * 0.5 + 0.5) * h).toFixed(1)}px)`;
      }
    };

    // ── the loop ─────────────────────────────────────────────────────────────
    const relQ = new THREE.Quaternion(), euler = new THREE.Euler();
    const stepQ = new THREE.Quaternion();
    let last2 = performance.now(), phase = 0;
    const loop = () => {
      st.raf = requestAnimationFrame(loop);
      const now = performance.now();
      if (!st.run) { last2 = now; return; }                        // parked → paused
      const dt = Math.min(0.05, (now - last2) / 1000); last2 = now;
      const holder = st.holder;
      const bobAmp = st.base ? st.base.h * 0.008 : 0.014;
      if (holder) {
        if (st.glide) {                                            // settle / focus / recenter flourish
          const g = st.glide;
          const t = Math.min(1, (now - g.t0) / g.dur), e = 1 - (1 - t) ** 4;   // easeOutQuart
          holder.quaternion.copy(g.q0).slerp(g.q1, e);
          if (g.spin) holder.quaternion.premultiply(stepQ.setFromAxisAngle(Y_AXIS, g.spin * TAU * e));   // flourish turns unwind onto the target
          st.radius = g.r0 + (g.r1 - g.r0) * e;
          st.focusY = g.f0 + (g.f1 - g.f0) * e;
          st.bob = g.bob0 * (1 - e);
          if (t >= 1) st.glide = null;
        } else if (st.idle) {                                      // preview tour + bob
          holder.quaternion.premultiply(stepQ.setFromAxisAngle(Y_AXIS, IDLE_SPEED * dt));
          phase += dt; st.bob = Math.sin(phase * BOB_HZ * TAU) * bobAmp;
        } else if (!st.dragging && st.momAngle > 0) {              // release momentum glide
          st.momAngle *= DECAY;
          if (st.momAngle < MOM_STOP) st.momAngle = 0;
          else holder.quaternion.premultiply(stepQ.setFromAxisAngle(st.momAxis, st.momAngle));
        }
      }
      compose();
      renderer.render(scene, camera);
      if (degRef.current && holder) {
        relQ.copy(FRONT_Q).invert().premultiply(holder.quaternion);   // heading relative to front
        euler.setFromQuaternion(relQ, "YXZ");
        degRef.current.textContent = `${Math.round(((euler.y * 180 / Math.PI) % 360 + 360) % 360)}°`;
      }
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
      if (st.holder) st.scene.remove(st.holder);
      const model = gltf.scene;
      const wire = new THREE.MeshBasicMaterial({ color: 0xd6d2ff, wireframe: true, transparent: true, opacity: 0.85 });
      model.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.material = wire; });
      const box = new THREE.Box3().setFromObject(model);
      const cc = box.getCenter(new THREE.Vector3());
      model.position.set(-cc.x, -cc.y, -cc.z);        // centre the mass on the holder's origin → rotates in place
      const holder = new THREE.Group();
      holder.quaternion.copy(FRONT_Q);                // start facing the camera
      holder.add(model);
      st.scene.add(holder);
      st.holder = holder; st.model = model;
      const h = box.max.y - box.min.y;
      st.base = { h, radius0: h * 1.15 };
      st.radius = h * 1.15; st.focusY = 0; st.bob = 0; st.momAngle = 0; st.glide = null;
      setLoading(false);
    }, undefined, () => setLoading(false));
    return () => { cancelled = true; };
  }, [sex]);

  // ── engagement state machine ───────────────────────────────────────────────
  //   parked → frozen at the front · preview → idle tour · engaged → settle+hold
  useEffect(() => {
    const st = three.current; if (!st) return;
    st.run = centered;
    const front = () => { if (st.holder) st.holder.quaternion.copy(FRONT_Q); st.glide = null; st.momAngle = 0; st.focusY = 0; st.bob = 0; if (st.base) st.radius = st.base.radius0; };
    if (!centered) {
      st.idle = false; front();
    } else if (engaged) {
      st.idle = false;
      if (mountedRef.current && st.holder) glideTo(st, FRONT_Q, st.base ? st.base.radius0 : st.radius, 0, 1600, 2);   // present with a 2-turn flourish
      else front();
    } else {
      st.idle = true; front();
    }
    mountedRef.current = true;
  }, [centered, engaged]);

  useEffect(() => { if (three.current) three.current.labels = labels; }, [labels]);

  // a selection frames that body region front-on; clearing it reframes the whole body
  useEffect(() => {
    const st = three.current;
    if (!st || !st.base) return;
    const m = selected ? MUSCLES.find(x => x.id === selected) : null;
    if (m && m.ly != null) {
      const t = clamp01((m.ly - LY_TOP) / (LY_BOT - LY_TOP));
      const focusY1 = st.base.h * (0.5 - t);          // frame the region at screen centre
      glideTo(st, FRONT_Q, st.base.h * 0.72, focusY1, 700);
    } else {
      glideTo(st, FRONT_Q, st.base.radius0, 0, 700);
    }
  }, [selected]);

  // ── view controls ──────────────────────────────────────────────────────────
  const zoom = (f: number) => { const st = three.current; if (!st) return; st.glide = null; st.radius = clampR(st.radius / f, st.base); };
  const nudgeSpin = (dir: 1 | -1) => { const st = three.current; if (!st) return; st.glide = null; st.idle = false; st.bob = 0; st.momAxis.set(0, dir, 0); st.momAngle = NUDGE; };
  const resetAll = () => { setSelected(null); setHovered(null); const st = three.current; if (st?.base) glideTo(st, FRONT_Q, st.base.radius0, 0, 700); };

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
      </CardSlot>

      {/* Info panel — while a muscle is highlighted */}
      {focusBlurb && (
        <div className="absolute left-5 bottom-10 z-10 max-w-[250px] rounded-2xl border border-white/[0.08] px-4 py-3 pointer-events-none"
          style={{ background: "rgba(10,10,14,0.85)", backdropFilter: "blur(12px)" }}>
          <div className="text-[12px] font-medium text-white mb-0.5">{focusBlurb.label}</div>
          <div className="text-[10px] leading-relaxed" style={{ color: "rgba(255,255,255,0.55)" }}>{focusBlurb.blurb}</div>
        </div>
      )}

      {/* preview gesture — a swaying hand ringed by chevrons: grab and turn any direction */}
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
