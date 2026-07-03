// ─── Blender Body ─────────────────────────────────────────────────────────────
// Replaces the legacy procedural SVG anatomy: loads the Blender-authored master
// anatomical asset (.glb) and renders it as the OonlyOnee hollow wireframe on
// the dark card. Keeps the full floating-capsule chrome the SVG module carried —
// sex / category selectors, the muscle-group rail, Labels, the workout builder
// (still writes into the Task List), the view controls + degrees readout, the
// info panel and the preview gesture cue — now wired to the three.js camera
// (spin / zoom / recenter drive the orbit; a muscle focuses the camera on that
// body region). The .glb lives in public/models, exported from blender/body model.
import { useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { ZoomIn, ZoomOut, RotateCcw, RotateCw, Crosshair, Hand, ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from "lucide-react";
import { CardSlot, useCardCentered, useCardEngaged } from "@/components/CardSlots";
import { MUSCLES, MUSCLE_ICONS, type MuscleId } from "@/modules/anatomyData";
import { loadState as loadTasksState } from "@/modules/ModuleTasks";

const CAPSULE = "bg-background/85 backdrop-blur-2xl border border-white/[0.07] shadow-[0_4px_24px_rgba(0,0,0,0.4)]";
const MODELS: Record<"male" | "female", string> = { male: "body_male.glb", female: "body_female.glb" };
const url = (f: string) => `${import.meta.env.BASE_URL}models/${f}`;

// anatomy systems — muscular today; skeletal, organs… slot in here later
const CATEGORIES = [{ id: "muscular", label: "Muscular" }] as const;
type CategoryId = (typeof CATEGORIES)[number]["id"];

// legacy SVG head/feet band (viewBox units) — maps a muscle's label anchor to a
// height fraction of the model so selecting one presents that body region
const LY_TOP = 130, LY_BOT = 866;

type SceneState = {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera;
  controls: OrbitControls; model: THREE.Group | null; raf: number; run: boolean;
  move: { target: THREE.Vector3; pos: THREE.Vector3 } | null;   // programmatic camera glide
  spinVel: number;                                              // decaying manual spin
  frame: { h: number; target: THREE.Vector3; pos: THREE.Vector3 } | null;
  labels: boolean;
};

export function BlenderBody() {
  const mountRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const degRef = useRef<HTMLSpanElement>(null);
  const three = useRef<SceneState | null>(null);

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
  const focus = hovered ?? selected;                 // highlight follows hover, falls back to selection
  const muted = !engaged;
  const chrome = engaged ? "" : "pointer-events-none";

  // ── set up renderer / scene / camera / controls / loop (once) ──────────────
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
    camera.position.set(0, 0.95, 4.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.95, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.4;
    controls.minDistance = 1.2;
    controls.maxDistance = 9;

    const state: SceneState = {
      renderer, scene, camera, controls, model: null, raf: 0, run: true,
      move: null, spinVel: 0, frame: null, labels: false,
    };
    three.current = state;

    const resize = () => {
      const w = mount.clientWidth || 1, h = mount.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(mount);

    const projV = new THREE.Vector3();
    const updateLabels = () => {
      const fr = state.frame; if (!fr) return;
      const w = mount.clientWidth, h = mount.clientHeight;
      for (const m of MUSCLES) {
        const el = labelRefs.current[m.id];
        if (!el) continue;
        if (m.ly == null) { el.style.display = "none"; continue; }
        const t = Math.min(1, Math.max(0, (m.ly - LY_TOP) / (LY_BOT - LY_TOP)));
        projV.set(0, fr.h * (1 - t), 0).project(camera);
        if (projV.z > 1) { el.style.display = "none"; continue; }         // behind the camera
        const x = (projV.x * 0.5 + 0.5) * w, y = (-projV.y * 0.5 + 0.5) * h;
        el.style.display = "";
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      }
    };

    const off = new THREE.Vector3();
    const loop = () => {
      state.raf = requestAnimationFrame(loop);
      if (!state.run) return;                        // paused when parked off-screen
      const c = state.controls, cam = state.camera;
      if (state.move) {                              // glide to a recenter / muscle focus
        c.target.lerp(state.move.target, 0.12);
        cam.position.lerp(state.move.pos, 0.12);
        if (cam.position.distanceTo(state.move.pos) < 0.003) state.move = null;
      } else if (state.spinVel) {                     // decaying manual spin nudge
        off.copy(cam.position).sub(c.target);
        const a = state.spinVel;
        const nx = off.x * Math.cos(a) - off.z * Math.sin(a);
        const nz = off.x * Math.sin(a) + off.z * Math.cos(a);
        off.x = nx; off.z = nz;
        cam.position.copy(c.target).add(off);
        state.spinVel *= 0.9;
        if (Math.abs(state.spinVel) < 0.0003) state.spinVel = 0;
      }
      c.update();
      state.renderer.render(state.scene, cam);
      if (degRef.current) {
        const deg = c.getAzimuthalAngle() * 180 / Math.PI;
        degRef.current.textContent = `${Math.round((deg % 360 + 360) % 360)}°`;
      }
      if (state.labels) updateLabels();
    };
    loop();

    return () => {
      cancelAnimationFrame(state.raf);
      ro.disconnect();
      controls.dispose();
      scene.traverse(o => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach(x => x.dispose()); else mat?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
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
      if (st.model) { st.scene.remove(st.model); }
      const model = gltf.scene;
      const wire = new THREE.MeshBasicMaterial({
        color: 0xd6d2ff, wireframe: true, transparent: true, opacity: 0.85,
      });
      model.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) m.material = wire;
      });
      const box = new THREE.Box3().setFromObject(model);
      const cc = box.getCenter(new THREE.Vector3());
      model.position.x -= cc.x; model.position.z -= cc.z; model.position.y -= box.min.y;
      st.scene.add(model);
      st.model = model;
      const h = box.max.y - box.min.y;
      const target = new THREE.Vector3(0, h * 0.5, 0);
      const pos = new THREE.Vector3(0, h * 0.5, h * 1.15);
      st.controls.target.copy(target);
      st.camera.position.copy(pos);
      st.controls.minDistance = h * 0.5;
      st.controls.maxDistance = h * 5;
      st.controls.update();
      st.frame = { h, target, pos };
      st.move = null; st.spinVel = 0;
      setLoading(false);
    }, undefined, () => setLoading(false));
    return () => { cancelled = true; };
  }, [sex]);

  // pause the render loop while parked, stop the idle spin once grabbed
  useEffect(() => {
    if (three.current) three.current.run = centered;
    if (three.current) three.current.controls.autoRotate = !engaged;
  }, [centered, engaged]);

  // keep the loop's label flag in sync
  useEffect(() => { if (three.current) three.current.labels = labels; }, [labels]);

  // a selection presents that body region; clearing it reframes the whole body
  useEffect(() => {
    const st = three.current;
    if (!st || !st.frame) return;
    const m = selected ? MUSCLES.find(x => x.id === selected) : null;
    if (m && m.ly != null) {
      const t = Math.min(1, Math.max(0, (m.ly - LY_TOP) / (LY_BOT - LY_TOP)));
      const y = st.frame.h * (1 - t);
      st.move = { target: new THREE.Vector3(0, y, 0), pos: new THREE.Vector3(0, y, st.frame.h * 0.85) };
    } else {
      st.move = { target: st.frame.target.clone(), pos: st.frame.pos.clone() };
    }
    st.spinVel = 0;
  }, [selected]);

  // ── camera controls ────────────────────────────────────────────────────────
  const zoom = (factor: number) => {
    const st = three.current; if (!st) return;
    st.move = null;
    const v = st.camera.position.clone().sub(st.controls.target);
    let len = v.length() / factor;                                   // factor > 1 → closer
    len = Math.max(st.controls.minDistance, Math.min(st.controls.maxDistance, len));
    v.setLength(len);
    st.camera.position.copy(st.controls.target).add(v);
    st.controls.update();
  };
  const nudgeSpin = (dir: number) => {
    const st = three.current; if (!st) return;
    st.move = null;
    st.spinVel = Math.max(-0.13, Math.min(0.13, st.spinVel + dir * 0.05));
  };
  const resetAll = () => {
    setSelected(null); setHovered(null);
    const st = three.current;
    if (st?.frame) { st.move = { target: st.frame.target.clone(), pos: st.frame.pos.clone() }; st.spinVel = 0; }
  };

  // ── selectors ───────────────────────────────────────────────────────────────
  const pickSex = (s: "male" | "female") => {
    if (s === sex) return;
    setSex(s); setSelected(null); setHovered(null);
  };
  const pickCategory = (id: CategoryId) => { setCategory(id); setSelected(null); setHovered(null); };

  // ── workout builder ──────────────────────────────────────────────────────────
  // a muscle click toggles workout membership, or selects/focuses it otherwise
  const tapMuscle = (m: MuscleId) => {
    if (workout) {
      setWorkoutSet(prev => { const next = new Set(prev); next.has(m) ? next.delete(m) : next.add(m); return next; });
    } else {
      setSelected(s => (s === m ? null : m));
    }
  };
  const sentTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(sentTimer.current), []);
  // finalize: write a dated list into the Task List store through its OWN loader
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
