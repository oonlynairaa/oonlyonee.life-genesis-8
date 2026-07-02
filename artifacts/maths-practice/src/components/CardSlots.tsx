// ─── Card slots ───────────────────────────────────────────────────────────────
// The module card holds ONLY the content. Chrome (subcategory/mode selectors,
// tabs, add buttons, preview rails) floats OUTSIDE the card as standalone
// capsules via these slots: top-right (above the card), bottom-left (below it),
// and left (beside it). Modules render into a slot with <CardSlot slot="...">.
// ─────────────────────────────────────────────────────────────────────────────

import {
  createContext, useContext, useRef, useState, useEffect,
  type ReactNode, type RefObject,
} from "react";
import { createPortal } from "react-dom";

type SlotName = "top-right" | "bottom-left" | "left" | "mid-left" | "mid-right";
interface Slots {
  tr: RefObject<HTMLDivElement | null>;
  bl: RefObject<HTMLDivElement | null>;
  left: RefObject<HTMLDivElement | null>;
  ml: RefObject<HTMLDivElement | null>;
  mr: RefObject<HTMLDivElement | null>;
  ready: boolean;
}
const Ctx = createContext<Slots | null>(null);

export function CardSlotsRoot({ fill, expanded, children }: { fill?: boolean; expanded?: boolean; children: ReactNode }) {
  const tr = useRef<HTMLDivElement>(null);
  const bl = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const ml = useRef<HTMLDivElement>(null);
  const mr = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  return (
    <Ctx.Provider value={{ tr, bl, left, ml, mr, ready }}>
      {/* Outer wrapper — NOT clipped, so chrome can float outside the card. */}
      <div className={`relative w-full ${expanded ? "max-w-7xl" : "max-w-5xl"} h-full max-h-[820px]`}>
        {/* The card itself: only fill modules clip (they reach the corners). */}
        <div className={`absolute inset-0 flex flex-col bg-background/80 backdrop-blur-2xl border border-white/[0.08] rounded-3xl shadow-[0_24px_80px_rgba(0,0,0,0.6)] ${fill ? "overflow-hidden" : ""}`}>
          {children}
        </div>
        {/* floating slots (relative to the card edges) */}
        <div ref={tr}   className="absolute bottom-full right-0 mb-3 z-30 flex items-center gap-2" />
        <div ref={bl}   className="absolute top-full left-0 mt-3 z-30 flex items-center gap-2" />
        <div ref={left} className="absolute right-full top-0 mr-3 z-30 flex h-full flex-col items-end justify-start pt-1 gap-2" />
        {/* midsection capsules — vertically centred on the card's outer edges */}
        <div ref={ml}   className="absolute right-full top-1/2 -translate-y-1/2 mr-3 z-30 flex flex-col items-end gap-2" />
        <div ref={mr}   className="absolute left-full  top-1/2 -translate-y-1/2 ml-3 z-30 flex flex-col items-start gap-2" />
      </div>
    </Ctx.Provider>
  );
}

export function CardSlot({ slot, children }: { slot: SlotName; children: ReactNode }) {
  const ctx = useContext(Ctx);
  if (!ctx?.ready) return null;
  const target =
    slot === "top-right"   ? ctx.tr.current :
    slot === "bottom-left" ? ctx.bl.current :
    slot === "mid-left"    ? ctx.ml.current :
    slot === "mid-right"   ? ctx.mr.current :
    ctx.left.current;
  return target ? createPortal(children, target) : null;
}
