// ─── World Globe ──────────────────────────────────────────────────────────────
// A rotating tessellated WIREFRAME icosphere — the World module's 3D identity.
// ARCBALL / direct manipulation: dragging grabs the globe and turns it about the
// axis perpendicular to the drag (any direction, no gimbal), with momentum on
// release; a gentle auto-spin when idle. Wheel/pinch zoom; pauses when parked.
import { useEffect, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { ZoomIn, ZoomOut, Crosshair } from "lucide-react";
import { CardSlot, useCardCentered, useCardEngaged } from "@/components/CardSlots";

const CAPSULE = "bg-background/85 backdrop-blur-2xl border border-white/[0.07] shadow-[0_4px_24px_rgba(0,0,0,0.4)]";
const R = 1;
const AUTO_SPIN = 0.0032;   // rad/frame idle spin (about Y)
const DECAY = 0.94;         // arcball-momentum decay
const ROT_SPEED = 0.006;    // rad per px of drag
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const clampDist = (v: number) => Math.max(R * 1.7, Math.min(R * 8, v));

type SceneState = {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera;
  globe: THREE.Mesh; raf: number; run: boolean;
  momAxis: THREE.Vector3; momAngle: number; dragging: boolean; dist: number;
};

export function WorldGlobe() {
  const mountRef = useRef<HTMLDivElement>(null);
  const three = useRef<SceneState | null>(null);
  const centered = useCardCentered();
  const engaged = useCardEngaged();
  const muted = !engaged;
  const chrome = engaged ? "" : "pointer-events-none";

  useEffect(() => {
    const mount = mountRef.current; if (!mount) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);
    const dom = renderer.domElement;
    dom.style.width = "100%"; dom.style.height = "100%"; dom.style.display = "block";
    dom.style.touchAction = "none"; dom.style.cursor = "grab";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
    const geo = new THREE.IcosahedronGeometry(R, 3);   // detail 3 → tessellated (1280 tris)
    const wire = new THREE.MeshBasicMaterial({ color: 0x9fd0ff, wireframe: true, transparent: true, opacity: 0.85 });
    const globe = new THREE.Mesh(geo, wire);
    scene.add(globe);

    const st: SceneState = { renderer, scene, camera, globe, raf: 0, run: true, momAxis: new THREE.Vector3(0, 1, 0), momAngle: 0, dragging: false, dist: R * 3.2 };
    three.current = st;

    const resize = () => { const w = mount.clientWidth || 1, h = mount.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(mount);

    const q = new THREE.Quaternion();
    const axis = new THREE.Vector3();
    const ptrs = new Map<number, [number, number]>();
    let last: { x: number; y: number } | null = null;
    let pinchD: number | null = null;
    const onDown = (e: PointerEvent) => {
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      try { dom.setPointerCapture(e.pointerId); } catch { /* gone */ }
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinchD = Math.hypot(a[0] - b[0], a[1] - b[1]); last = null; }
      else { st.dragging = true; st.momAngle = 0; last = { x: e.clientX, y: e.clientY }; }
    };
    const onMove = (e: PointerEvent) => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size >= 2 && pinchD) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > 0) { st.dist = clampDist(st.dist * (pinchD / d)); pinchD = d; } return; }
      if (!last) return;
      const dx = e.clientX - last.x, dy = e.clientY - last.y; last = { x: e.clientX, y: e.clientY };
      const angle = Math.hypot(dx, dy) * ROT_SPEED;
      if (angle > 1e-5) {
        axis.set(dy, dx, 0).normalize();          // screen-perpendicular axis → surface follows the cursor
        q.setFromAxisAngle(axis, angle);
        globe.quaternion.premultiply(q);
        st.momAxis.copy(axis); st.momAngle = angle;
      }
    };
    const onUp = (e: PointerEvent) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinchD = null; if (ptrs.size === 0) { last = null; st.dragging = false; } };
    const onWheel = (e: WheelEvent) => { e.preventDefault(); st.dist = clampDist(st.dist * Math.exp(e.deltaY * 0.0012)); };
    dom.addEventListener("pointerdown", onDown); dom.addEventListener("pointermove", onMove);
    dom.addEventListener("pointerup", onUp); dom.addEventListener("pointercancel", onUp);
    dom.addEventListener("wheel", onWheel, { passive: false });

    const loop = () => {
      st.raf = requestAnimationFrame(loop);
      if (!st.run) return;
      if (!st.dragging) {
        if (st.momAngle > 0.0002) {
          q.setFromAxisAngle(st.momAxis, st.momAngle); globe.quaternion.premultiply(q);   // release momentum
          st.momAngle *= DECAY;
        } else {
          q.setFromAxisAngle(Y_AXIS, AUTO_SPIN); globe.quaternion.premultiply(q);          // idle auto-spin
        }
      }
      camera.position.set(0, 0, st.dist); camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(st.raf); ro.disconnect();
      dom.removeEventListener("pointerdown", onDown); dom.removeEventListener("pointermove", onMove);
      dom.removeEventListener("pointerup", onUp); dom.removeEventListener("pointercancel", onUp);
      dom.removeEventListener("wheel", onWheel);
      geo.dispose(); wire.dispose(); renderer.dispose(); dom.remove(); three.current = null;
    };
  }, []);

  useEffect(() => { if (three.current) three.current.run = centered; }, [centered]);

  const zoom = (f: number) => { const st = three.current; if (!st) return; st.dist = clampDist(st.dist / f); };
  const recenter = () => { const st = three.current; if (!st) return; st.momAngle = 0; st.globe.quaternion.identity(); st.dist = R * 3.2; };

  return (
    <div className="relative h-full w-full select-none">
      <div ref={mountRef} className="absolute inset-0" style={{ touchAction: "none" }} />
      <CardSlot slot="right">
        <div className={`flex flex-col items-center rounded-full overflow-hidden ${CAPSULE} ${chrome}`} inert={muted}>
          <Ctrl onClick={recenter} title="Recenter"><Crosshair className="w-4 h-4" /></Ctrl>
          <Ctrl onClick={() => zoom(1.2)}  title="Zoom in"><ZoomIn  className="w-4 h-4" /></Ctrl>
          <Ctrl onClick={() => zoom(0.84)} title="Zoom out"><ZoomOut className="w-4 h-4" /></Ctrl>
        </div>
      </CardSlot>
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
