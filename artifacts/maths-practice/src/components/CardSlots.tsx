// ─── Card slots ───────────────────────────────────────────────────────────────
// The module card holds ONLY the content. Chrome (subcategory/mode selectors,
// tabs, add buttons, preview rails) floats OUTSIDE the card as standalone
// capsules via these slots: top-right (above the card), bottom-left (below it),
// left/right (beside it, from the top). Modules render into a slot with
// <CardSlot slot="...">.
// ─────────────────────────────────────────────────────────────────────────────

import {
  createContext, useContext, useRef, useState, useEffect,
  type ReactNode, type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";

type SlotName = "top-right" | "bottom-left" | "bottom-right" | "left" | "right" | "mid-left" | "mid-right";
interface Slots {
  tr: RefObject<HTMLDivElement | null>;
  bl: RefObject<HTMLDivElement | null>;
  br: RefObject<HTMLDivElement | null>;
  left: RefObject<HTMLDivElement | null>;
  right: RefObject<HTMLDivElement | null>;
  ml: RefObject<HTMLDivElement | null>;
  mr: RefObject<HTMLDivElement | null>;
  ready: boolean;
}
const Ctx = createContext<Slots | null>(null);

// ── Card engagement ───────────────────────────────────────────────────────────
// Whether this card is the ACTIVE, clicked-into card (true) or a floating
// preview / parked neighbour (false). Modules read it to switch between an
// ambient preview animation and their interactive state.
const EngagedCtx = createContext(true);
export const CardEngagedProvider = EngagedCtx.Provider;
export const useCardEngaged = () => useContext(EngagedCtx);
// Whether this card is the CENTRE card (active preview or engaged) as opposed
// to a parked prev/next neighbour. Modules use it to pause ambient animation
// while parked — a neighbour shows only a sliver, so animating it is waste.
const CenteredCtx = createContext(true);
export const CardCenteredProvider = CenteredCtx.Provider;
export const useCardCentered = () => useContext(CenteredCtx);

export function CardSlotsRoot({ fill, expanded, children }: { fill?: boolean; expanded?: boolean; children: ReactNode }) {
  const tr = useRef<HTMLDivElement>(null);
  const bl = useRef<HTMLDivElement>(null);
  const br = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const ml = useRef<HTMLDivElement>(null);
  const mr = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  // Floating chrome belongs to the CENTRE card only: on a parked sliver the
  // capsules hide (and go inert). When the card lands they SLIDE OUT from
  // underneath it while fading in — each slot tucks toward the card edge it
  // hangs off while hidden.
  const centered = useContext(CenteredCtx);
  const slotVis = (tuck: string) =>
    `transition-[opacity,transform] duration-500 ease-out ${centered ? "opacity-100" : `opacity-0 pointer-events-none ${tuck}`}`;

  return (
    <Ctx.Provider value={{ tr, bl, br, left, right, ml, mr, ready }}>
      {/* Outer wrapper — NOT clipped, so chrome can float outside the card. */}
      <div className={`relative w-full ${expanded ? "max-w-7xl" : "max-w-5xl"} h-full max-h-[820px]`}>
        {/* The card itself: only fill modules clip (they reach the corners). */}
        <div className={`absolute inset-0 flex flex-col bg-background/80 backdrop-blur-2xl border border-white/[0.08] rounded-3xl shadow-[0_24px_80px_rgba(0,0,0,0.6)] ${fill ? "overflow-hidden" : ""}`}>
          {children}
        </div>
        {/* floating slots (relative to the card edges) — `inert` keeps hidden
            sliver chrome out of the keyboard tab order too */}
        <div ref={tr}   inert={!centered} className={`absolute bottom-full right-0 mb-3 z-30 flex items-center gap-2 ${slotVis("translate-y-3")}`} />
        <div ref={bl}   inert={!centered} className={`absolute top-full left-0 mt-3 z-30 flex items-center gap-2 ${slotVis("-translate-y-3")}`} />
        <div ref={br}   inert={!centered} className={`absolute top-full right-0 mt-3 z-30 flex items-center gap-2 ${slotVis("-translate-y-3")}`} />
        <div ref={left}  inert={!centered} className={`absolute right-full top-0 mr-3 z-30 flex h-full flex-col items-end justify-start pt-1 gap-2 ${slotVis("translate-x-3")}`} />
        <div ref={right} inert={!centered} className={`absolute left-full  top-0 ml-3 z-30 flex h-full flex-col items-start justify-start pt-1 gap-2 ${slotVis("-translate-x-3")}`} />
        {/* midsection capsules — vertically centred on the card's outer edges */}
        <div ref={ml}   inert={!centered} className={`absolute right-full top-1/2 -translate-y-1/2 mr-3 z-30 flex flex-col items-end gap-2 ${slotVis("translate-x-3")}`} />
        <div ref={mr}   inert={!centered} className={`absolute left-full  top-1/2 -translate-y-1/2 ml-3 z-30 flex flex-col items-start gap-2 ${slotVis("-translate-x-3")}`} />
      </div>
    </Ctx.Provider>
  );
}

// entrance vector per slot — capsules emerge FROM UNDERNEATH the card, so
// each slides outward from the card edge it hangs off (and fades in). The
// wrapper mirrors its slot's flex layout so multi-capsule slots keep their
// stacking and alignment.
const SLOT_ENTER: Record<SlotName, { x?: number; y?: number; wrap: string }> = {
  "left":         { x: 16,  wrap: "flex flex-col items-end gap-2" },
  "mid-left":     { x: 16,  wrap: "flex flex-col items-end gap-2" },
  "right":        { x: -16, wrap: "flex flex-col items-start gap-2" },
  "mid-right":    { x: -16, wrap: "flex flex-col items-start gap-2" },
  "top-right":    { y: 16,  wrap: "flex items-center gap-2" },
  "bottom-left":  { y: -16, wrap: "flex items-center gap-2" },
  "bottom-right": { y: -16, wrap: "flex items-center gap-2" },
};

export function CardSlot({ slot, children }: { slot: SlotName; children: ReactNode }) {
  const ctx = useContext(Ctx);
  if (!ctx?.ready) return null;
  const target =
    slot === "top-right"    ? ctx.tr.current :
    slot === "bottom-left"  ? ctx.bl.current :
    slot === "bottom-right" ? ctx.br.current :
    slot === "mid-left"     ? ctx.ml.current :
    slot === "mid-right"    ? ctx.mr.current :
    slot === "right"        ? ctx.right.current :
    ctx.left.current;
  const e = SLOT_ENTER[slot];
  return target ? createPortal(
    <motion.div
      className={e.wrap}
      initial={{ opacity: 0, x: e.x ?? 0, y: e.y ?? 0 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut", delay: 0.25 }}
    >
      {children}
    </motion.div>,
    target
  ) : null;
}
