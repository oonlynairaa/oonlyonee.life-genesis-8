// ─── Anatomy Body Viewer ─────────────────────────────────────────────────────
// Tessellated wireframe front-view human muscular anatomy diagram.
// Front muscles: bright lines. Rear/deep muscles: faded through the figure.

import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { ZoomIn, ZoomOut, RotateCcw, Eye, EyeOff } from "lucide-react";

// ── Helpers ──────────────────────────────────────────────────────────────────

function hLines(
  minX: number, minY: number, maxX: number, maxY: number, spacing: number,
): Array<[number, number, number, number]> {
  const out: Array<[number, number, number, number]> = [];
  for (let y = minY + spacing / 2; y < maxY; y += spacing)
    out.push([minX - 4, y, maxX + 4, y]);
  return out;
}

function dLines(
  minX: number, minY: number, maxX: number, maxY: number, spacing: number,
): Array<[number, number, number, number]> {
  const out: Array<[number, number, number, number]> = [];
  const h = maxY - minY;
  for (let t = spacing / 2; t < (maxX - minX) + h; t += spacing) {
    out.push([minX + t, minY, minX + t - h, maxY]);
  }
  return out;
}

// Mirror a path string about x=120
function mx(d: string): string {
  return d.replace(/-?\d+(?:\.\d+)?(?=,)/g, (n) => (240 - parseFloat(n)).toFixed(1));
}

// ── Muscle path definitions ───────────────────────────────────────────────────
// All paths are left-side; right-side is auto-mirrored about x=120.

const FRONT_STROKE  = "rgba(195,215,255,0.9)";
const HATCH_STROKE  = "rgba(170,198,248,1)";
const REAR_STROKE   = "rgba(155,185,235,0.28)";
const REAR_HATCH    = "rgba(140,175,225,1)";

// Muscle definitions: [clipId, path, minX, minY, maxX, maxY, hSpacing, dSpacing]
type MuscleDef = {
  id: string;
  path: string;
  bbox: [number, number, number, number]; // minX minY maxX maxY
  hSp: number;
  dSp: number;
  sw: number; // stroke width outline
  hsw: number; // stroke width hatch
};

const LEFT_FRONT: MuscleDef[] = [
  // Trapezius upper
  {
    id: "trap-upper-l", sw: 0.9, hsw: 0.35,
    path: "M 108,74 L 74,86 L 72,96 L 106,88 Z",
    bbox: [72, 74, 108, 96], hSp: 5, dSp: 6,
  },
  // Deltoid anterior
  {
    id: "delt-l", sw: 1.0, hsw: 0.38,
    path: "M 70,80 L 52,92 L 44,120 L 58,134 L 76,128 L 82,100 Z",
    bbox: [44, 80, 82, 134], hSp: 5, dSp: 7,
  },
  // Pectoralis major
  {
    id: "pec-l", sw: 1.1, hsw: 0.4,
    path: "M 114,87 Q 92,84 70,97 L 58,122 L 62,150 L 110,152 Z",
    bbox: [58, 84, 114, 152], hSp: 4.5, dSp: 6,
  },
  // Serratus anterior (4 fingers)
  {
    id: "ser1-l", sw: 0.7, hsw: 0.28,
    path: "M 62,144 L 55,154 L 61,162 L 68,152 Z",
    bbox: [55, 144, 68, 162], hSp: 4, dSp: 0,
  },
  {
    id: "ser2-l", sw: 0.7, hsw: 0.28,
    path: "M 60,163 L 53,174 L 59,182 L 66,171 Z",
    bbox: [53, 163, 66, 182], hSp: 4, dSp: 0,
  },
  {
    id: "ser3-l", sw: 0.7, hsw: 0.28,
    path: "M 58,183 L 51,194 L 57,202 L 64,191 Z",
    bbox: [51, 183, 64, 202], hSp: 4, dSp: 0,
  },
  {
    id: "ser4-l", sw: 0.7, hsw: 0.28,
    path: "M 56,203 L 49,214 L 55,222 L 62,211 Z",
    bbox: [49, 203, 62, 222], hSp: 4, dSp: 0,
  },
  // Biceps brachii
  {
    id: "bicep-l", sw: 1.0, hsw: 0.38,
    path: "M 76,128 L 60,134 L 50,192 L 66,196 Z",
    bbox: [50, 128, 76, 196], hSp: 5, dSp: 7,
  },
  // Brachialis (lateral)
  {
    id: "brach-l", sw: 0.8, hsw: 0.3,
    path: "M 58,134 L 44,134 L 36,185 L 50,190 Z",
    bbox: [36, 134, 58, 190], hSp: 5, dSp: 0,
  },
  // Forearm flexors
  {
    id: "forearm-l", sw: 0.9, hsw: 0.35,
    path: "M 50,192 L 66,196 L 62,262 L 44,258 Z",
    bbox: [44, 192, 66, 262], hSp: 5, dSp: 7,
  },
  // External oblique
  {
    id: "obq-l", sw: 0.95, hsw: 0.36,
    path: "M 66,150 L 56,220 L 66,248 L 90,250 L 110,154 Z",
    bbox: [56, 150, 110, 250], hSp: 5, dSp: 6,
  },
  // TFL (tensor fasciae latae)
  {
    id: "tfl-l", sw: 0.8, hsw: 0.3,
    path: "M 74,255 L 87,253 L 91,284 L 78,287 Z",
    bbox: [74, 253, 91, 287], hSp: 5, dSp: 0,
  },
  // Vastus lateralis
  {
    id: "vl-l", sw: 0.9, hsw: 0.35,
    path: "M 72,278 L 86,272 L 88,368 L 72,372 Z",
    bbox: [72, 272, 88, 372], hSp: 5, dSp: 0,
  },
  // Rectus femoris
  {
    id: "rf-l", sw: 0.95, hsw: 0.36,
    path: "M 86,268 L 100,265 L 100,368 L 86,372 Z",
    bbox: [86, 265, 100, 372], hSp: 5, dSp: 6,
  },
  // Vastus medialis (teardrop near knee)
  {
    id: "vm-l", sw: 0.9, hsw: 0.35,
    path: "M 100,272 L 110,278 L 108,374 L 96,378 Z",
    bbox: [96, 272, 110, 378], hSp: 5, dSp: 0,
  },
  // Sartorius
  {
    id: "sart-l", sw: 0.7, hsw: 0.28,
    path: "M 90,258 L 98,258 L 88,374 L 80,374 Z",
    bbox: [80, 258, 98, 374], hSp: 0, dSp: 6,
  },
  // Adductor group (medial thigh)
  {
    id: "add-l", sw: 0.8, hsw: 0.3,
    path: "M 108,268 L 116,272 L 112,372 L 104,378 Z",
    bbox: [104, 268, 116, 378], hSp: 5, dSp: 0,
  },
  // Tibialis anterior
  {
    id: "tib-l", sw: 0.9, hsw: 0.35,
    path: "M 72,386 L 86,386 L 84,456 L 70,454 Z",
    bbox: [70, 386, 86, 456], hSp: 5, dSp: 0,
  },
  // Gastrocnemius medial (barely visible front)
  {
    id: "gast-l", sw: 0.8, hsw: 0.3,
    path: "M 88,382 L 100,382 L 98,436 L 86,434 Z",
    bbox: [86, 382, 100, 436], hSp: 5, dSp: 0,
  },
  // Soleus
  {
    id: "sol-l", sw: 0.7, hsw: 0.28,
    path: "M 70,434 L 90,434 L 88,458 L 68,456 Z",
    bbox: [68, 434, 90, 458], hSp: 0, dSp: 0,
  },
];

const LEFT_REAR: MuscleDef[] = [
  // Trapezius lower
  {
    id: "trap-low-l", sw: 0.5, hsw: 0.2,
    path: "M 80,84 L 120,66 L 108,74 L 106,88 L 90,200 L 118,200 L 120,66",
    bbox: [80, 66, 120, 200], hSp: 8, dSp: 0,
  },
  // Latissimus dorsi
  {
    id: "lat-l", sw: 0.55, hsw: 0.22,
    path: "M 52,130 L 60,235 L 84,248 L 88,215 L 74,185 Z",
    bbox: [52, 130, 88, 248], hSp: 7, dSp: 8,
  },
  // Infraspinatus / teres major
  {
    id: "infra-l", sw: 0.5, hsw: 0.18,
    path: "M 52,108 L 70,106 L 74,126 L 60,130 Z",
    bbox: [52, 106, 74, 130], hSp: 5, dSp: 0,
  },
  // Gluteus maximus
  {
    id: "glut-l", sw: 0.5, hsw: 0.2,
    path: "M 64,250 L 88,250 L 94,292 L 68,294 Z",
    bbox: [64, 250, 94, 294], hSp: 7, dSp: 8,
  },
  // Hamstrings (biceps femoris)
  {
    id: "ham-l", sw: 0.5, hsw: 0.2,
    path: "M 68,260 L 82,258 L 84,370 L 68,372 Z",
    bbox: [68, 258, 84, 372], hSp: 7, dSp: 0,
  },
  // Gastrocnemius (rear, full)
  {
    id: "gast-rear-l", sw: 0.48, hsw: 0.18,
    path: "M 72,378 L 90,378 L 92,434 L 70,434 Z",
    bbox: [70, 378, 92, 434], hSp: 7, dSp: 0,
  },
];

// ── Muscle rendering helper ───────────────────────────────────────────────────

function renderMuscle(
  m: MuscleDef,
  pathStr: string,
  isRear: boolean,
  showHatch: boolean,
): React.ReactElement {
  const stroke  = isRear ? REAR_STROKE  : FRONT_STROKE;
  const hStroke = isRear ? REAR_HATCH   : HATCH_STROKE;
  const hOp = isRear ? 0.18 : 0.28;
  const dOp = isRear ? 0.12 : 0.20;
  const [mx0, my0, mx1, my1] = m.bbox;
  const hl  = m.hSp > 0 ? hLines(mx0, my0, mx1, my1, m.hSp) : [];
  const dl  = m.dSp > 0 ? dLines(mx0, my0, mx1, my1, m.dSp) : [];

  return (
    <g key={m.id}>
      <defs>
        <clipPath id={m.id}>
          <path d={pathStr} />
        </clipPath>
      </defs>
      {showHatch && hl.length > 0 && (
        <g clipPath={`url(#${m.id})`} stroke={hStroke} strokeWidth={m.hsw} fill="none" opacity={hOp}>
          {hl.map(([x1, y1, x2, y2], i) => <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />)}
        </g>
      )}
      {showHatch && dl.length > 0 && (
        <g clipPath={`url(#${m.id})`} stroke={hStroke} strokeWidth={m.hsw * 0.8} fill="none" opacity={dOp}>
          {dl.map(([x1, y1, x2, y2], i) => <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />)}
        </g>
      )}
      <path d={pathStr} fill="none" stroke={stroke} strokeWidth={m.sw} strokeLinejoin="round" />
    </g>
  );
}

// ── Rectus abdominis (special — has internal band structure) ──────────────────

function RectsAbdominis({ showHatch }: { showHatch: boolean }) {
  const bands = [172, 192, 214, 236];
  const x0 = 106, x1 = 134, y0 = 152, y1 = 248;
  const hl = showHatch ? hLines(x0, y0, x1, y1, 4.5) : [];
  return (
    <g>
      <defs>
        <clipPath id="abs">
          <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} />
        </clipPath>
      </defs>
      {showHatch && (
        <g clipPath="url(#abs)" stroke={HATCH_STROKE} strokeWidth={0.35} fill="none" opacity={0.25}>
          {hl.map(([ax1, ay1, ax2, ay2], i) => <line key={i} x1={ax1} y1={ay1} x2={ax2} y2={ay2} />)}
        </g>
      )}
      {/* outer outline */}
      <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill="none" stroke={FRONT_STROKE} strokeWidth={1.0} />
      {/* linea alba (vertical midline) */}
      <line x1={120} y1={y0} x2={120} y2={y1} stroke={FRONT_STROKE} strokeWidth={0.6} />
      {/* transverse bands */}
      {bands.map(y => (
        <line key={y} x1={x0} y1={y} x2={x1} y2={y} stroke={FRONT_STROKE} strokeWidth={0.7} />
      ))}
    </g>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface ViewState {
  scale: number;
  tx: number;
  ty: number;
}

const INIT_VIEW: ViewState = { scale: 1, tx: 0, ty: 0 };

export function AnatomyBody() {
  const [view,        setView]        = useState<ViewState>(INIT_VIEW);
  const [showFront,   setShowFront]   = useState(true);
  const [showRear,    setShowRear]    = useState(true);
  const [showHatch,   setShowHatch]   = useState(true);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);

  // Wheel → zoom
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      setView(v => ({
        ...v,
        scale: Math.max(0.5, Math.min(4, v.scale * factor)),
      }));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const onPointerDown = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    svgRef.current?.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty };
  }, [view.tx, view.ty]);

  const onPointerMove = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    setView(v => ({ ...v, tx: dragRef.current!.tx + dx, ty: dragRef.current!.ty + dy }));
  }, []);

  const onPointerUp = useCallback(() => { dragRef.current = null; }, []);

  const zoom = (delta: number) =>
    setView(v => ({ ...v, scale: Math.max(0.5, Math.min(4, v.scale * delta)) }));

  // Pre-mirror all right-side paths
  const leftFront  = useMemo(() => LEFT_FRONT.map(m => ({ m, path: m.path })), []);
  const rightFront = useMemo(() => LEFT_FRONT.map(m => ({
    m: { ...m, id: m.id.replace("-l", "-r"), bbox: [240 - m.bbox[2], m.bbox[1], 240 - m.bbox[0], m.bbox[3]] as [number,number,number,number] },
    path: mx(m.path),
  })), []);
  const leftRear   = useMemo(() => LEFT_REAR.map(m => ({ m, path: m.path })), []);
  const rightRear  = useMemo(() => LEFT_REAR.map(m => ({
    m: { ...m, id: m.id.replace("-l", "-r"), bbox: [240 - m.bbox[2], m.bbox[1], 240 - m.bbox[0], m.bbox[3]] as [number,number,number,number] },
    path: mx(m.path),
  })), []);

  const transform = `translate(${view.tx}, ${view.ty}) scale(${view.scale})`;
  const origin    = `${120 + view.tx}px ${250 + view.ty}px`;

  return (
    <div className="flex flex-col h-full bg-background select-none">
      {/* Controls bar */}
      <div className="flex items-center justify-between px-6 pt-4 pb-2 gap-3 flex-shrink-0">
        <div className="flex items-center gap-1">
          <ToggleBtn
            active={showFront}
            onClick={() => setShowFront(v => !v)}
            label="Front"
          />
          <ToggleBtn
            active={showRear}
            onClick={() => setShowRear(v => !v)}
            label="Depth"
          />
          <ToggleBtn
            active={showHatch}
            onClick={() => setShowHatch(v => !v)}
            label="Mesh"
          />
        </div>
        <div className="flex items-center gap-1">
          <IconBtn onClick={() => zoom(1.2)} title="Zoom in">
            <ZoomIn className="w-3.5 h-3.5" />
          </IconBtn>
          <IconBtn onClick={() => zoom(0.8)} title="Zoom out">
            <ZoomOut className="w-3.5 h-3.5" />
          </IconBtn>
          <IconBtn onClick={() => setView(INIT_VIEW)} title="Reset view">
            <RotateCcw className="w-3.5 h-3.5" />
          </IconBtn>
        </div>
      </div>

      {/* Diagram */}
      <div className="flex-1 flex items-center justify-center min-h-0 overflow-hidden">
        <svg
          ref={svgRef}
          viewBox="0 0 240 500"
          width="100%"
          height="100%"
          style={{ maxHeight: "100%", cursor: dragRef.current ? "grabbing" : "grab", touchAction: "none", userSelect: "none" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <g transform={transform} style={{ transformOrigin: origin }}>

            {/* ── Rear / depth layer (faded, drawn first so front covers) ── */}
            {showRear && (
              <g opacity={1}>
                {/* Spine line */}
                <line x1={120} y1={78} x2={120} y2={248} stroke={REAR_STROKE} strokeWidth={0.6} />
                {/* Rib cage arc outline */}
                <path d="M 66,100 Q 80,85 120,82 Q 160,85 174,100 L 172,155 Q 140,168 120,168 Q 100,168 68,155 Z"
                  fill="none" stroke={REAR_STROKE} strokeWidth={0.55} />
                {/* Rib lines */}
                {[112, 124, 136, 148, 160].map((y, i) => (
                  <g key={y}>
                    <path d={`M 68,${y} Q 94,${y - 6} 120,${y - 4}`} fill="none" stroke={REAR_STROKE} strokeWidth={0.4} />
                    <path d={`M 172,${y} Q 146,${y - 6} 120,${y - 4}`} fill="none" stroke={REAR_STROKE} strokeWidth={0.4} />
                  </g>
                ))}
                {/* Sacrum / pelvis inner */}
                <path d="M 88,245 Q 104,240 120,240 Q 136,240 152,245 L 154,262 Q 136,270 120,270 Q 104,270 86,262 Z"
                  fill="none" stroke={REAR_STROKE} strokeWidth={0.5} />
                {leftRear.map(({ m, path }) => renderMuscle(m, path, true, showHatch))}
                {rightRear.map(({ m, path }) => renderMuscle(m, path, true, showHatch))}
              </g>
            )}

            {/* ── Front layer ── */}
            {showFront && (
              <g>
                {/* Head outline */}
                <ellipse cx={120} cy={30} rx={23} ry={27}
                  fill="none" stroke={FRONT_STROKE} strokeWidth={1.1} />
                {/* Face structural lines */}
                <line x1={120} y1={6} x2={120} y2={56} stroke={FRONT_STROKE} strokeWidth={0.4} opacity={0.35} />
                <ellipse cx={120} cy={32} rx={14} ry={10} fill="none" stroke={FRONT_STROKE} strokeWidth={0.35} opacity={0.3} />

                {/* Neck */}
                <path d="M 112,57 L 110,78" fill="none" stroke={FRONT_STROKE} strokeWidth={0.8} />
                <path d="M 128,57 L 130,78" fill="none" stroke={FRONT_STROKE} strokeWidth={0.8} />
                <path d="M 110,78 Q 120,75 130,78" fill="none" stroke={FRONT_STROKE} strokeWidth={0.6} />
                {/* SCM diagonal lines */}
                <line x1={112} y1={57} x2={104} y2={78} stroke={FRONT_STROKE} strokeWidth={0.5} opacity={0.6} />
                <line x1={128} y1={57} x2={136} y2={78} stroke={FRONT_STROKE} strokeWidth={0.5} opacity={0.6} />

                {/* Clavicles */}
                <path d="M 108,78 Q 86,82 68,90" fill="none" stroke={FRONT_STROKE} strokeWidth={0.85} />
                <path d="M 132,78 Q 154,82 172,90" fill="none" stroke={FRONT_STROKE} strokeWidth={0.85} />

                {/* Sternum */}
                <line x1={120} y1={80} x2={120} y2={152} stroke={FRONT_STROKE} strokeWidth={0.75} />

                {/* Front muscles left + right */}
                {leftFront.map(({ m, path }) => renderMuscle(m, path, false, showHatch))}
                {rightFront.map(({ m, path }) => renderMuscle(m, path, false, showHatch))}

                {/* Rectus abdominis (center) */}
                <RectsAbdominis showHatch={showHatch} />

                {/* Inguinal ligaments */}
                <path d="M 88,250 L 108,248" fill="none" stroke={FRONT_STROKE} strokeWidth={0.7} />
                <path d="M 152,250 L 132,248" fill="none" stroke={FRONT_STROKE} strokeWidth={0.7} />

                {/* Patellae */}
                <ellipse cx={88} cy={376} rx={11} ry={8}
                  fill="none" stroke={FRONT_STROKE} strokeWidth={0.85} />
                <ellipse cx={152} cy={376} rx={11} ry={8}
                  fill="none" stroke={FRONT_STROKE} strokeWidth={0.85} />

                {/* Knee cross-hatch */}
                {showHatch && (
                  <>
                    <line x1={80} y1={370} x2={96} y2={382} stroke={HATCH_STROKE} strokeWidth={0.3} opacity={0.25} />
                    <line x1={80} y1={376} x2={96} y2={376} stroke={HATCH_STROKE} strokeWidth={0.3} opacity={0.25} />
                    <line x1={144} y1={370} x2={160} y2={382} stroke={HATCH_STROKE} strokeWidth={0.3} opacity={0.25} />
                    <line x1={144} y1={376} x2={160} y2={376} stroke={HATCH_STROKE} strokeWidth={0.3} opacity={0.25} />
                  </>
                )}

                {/* Feet */}
                <path d="M 58,458 L 88,458 L 92,468 L 52,466 Z"
                  fill="none" stroke={FRONT_STROKE} strokeWidth={0.85} />
                <path d="M 182,458 L 152,458 L 148,468 L 188,466 Z"
                  fill="none" stroke={FRONT_STROKE} strokeWidth={0.85} />

                {/* Ankle outlines */}
                <path d="M 68,452 Q 80,456 92,454" fill="none" stroke={FRONT_STROKE} strokeWidth={0.6} />
                <path d="M 172,452 Q 160,456 148,454" fill="none" stroke={FRONT_STROKE} strokeWidth={0.6} />

                {/* Body silhouette outline (subtle, ties figure together) */}
                <path
                  d="M 108,57 Q 80,80 56,90 L 44,120 L 36,185 L 32,258 L 44,258 Q 60,270 62,250 L 66,250 Q 60,290 64,295 L 68,378 L 68,456 M 132,57 Q 160,80 184,90 L 196,120 L 204,185 L 208,258 L 196,258 Q 180,270 178,250 L 174,250 Q 180,290 176,295 L 172,378 L 172,456"
                  fill="none" stroke={FRONT_STROKE} strokeWidth={0.45} opacity={0.4}
                />
              </g>
            )}

          </g>
        </svg>
      </div>

      {/* Footer hint */}
      <div className="text-center pb-3 flex-shrink-0">
        <span className="text-[9px] font-mono text-muted-foreground/30 tracking-wider">
          DRAG TO PAN · SCROLL TO ZOOM · FRONT-VIEW MUSCULATURE
        </span>
      </div>
    </div>
  );
}

// ── Small control buttons ─────────────────────────────────────────────────────

function IconBtn({ onClick, title, children }: {
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="w-7 h-7 flex items-center justify-center rounded-lg text-muted-foreground/50 hover:text-foreground hover:bg-white/[0.06] transition-all duration-150"
    >
      {children}
    </button>
  );
}

function ToggleBtn({ active, onClick, label }: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-mono transition-all duration-150 ${
        active
          ? "bg-white/[0.07] text-foreground/80"
          : "text-muted-foreground/30 hover:text-muted-foreground/50"
      }`}
    >
      {active ? <Eye className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}
      {label}
    </button>
  );
}
