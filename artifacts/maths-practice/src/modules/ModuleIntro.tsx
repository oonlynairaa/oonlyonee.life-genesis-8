// ═══════════════════════════════════════════════════════════════════════════
// MODULE: Intro — "One & Lonely", a held-breath letter
// A cinematic, one-line-at-a-time title sequence. Two typographic voices (a
// whisper-thin sans = spoken, a tracked mono = the typed hand); lines rise out
// of a fixed horizon rule; a subliminal purple vignette breathes. Purple is
// spent on exactly two words — "lonely" (the ache) and "chosen" (held to the
// end). It never restarts on its own; reopening the module replays it.
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useEffect, useLayoutEffect, useMemo, useRef, memo } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { DefaultCaret } from "@/components/DefaultCaret";
import { getDevMode, onDevModeChange } from "@/lib/devMode";
import { useCardCentered } from "@/components/CardSlots";

const EASE = [0.16, 1, 0.3, 1] as const;
const OUT  = [0.4, 0, 1, 1] as const;
const PURPLE = "hsl(262 72% 64%)";

type Kind = "heroChar" | "monoType" | "sansItalic" | "sansBig" | "monoBlock" | "finale";
interface Step { text: string; kind: Kind; enter: number; hold: number; }

// step 0 is the cold open (horizon only); 1..8 are the lines.
const STEPS: Step[] = [
  { text: "",                                     kind: "monoBlock",  enter: 1400, hold: 700  },
  { text: "what will you do with oonlyonee.life", kind: "heroChar",   enter: 1200, hold: 2000 },
  { text: "by z",                                  kind: "monoType",   enter: 800,  hold: 1100 },
  { text: "the one and lonely",                   kind: "sansItalic", enter: 1000, hold: 2400 },
  { text: "if you don't know…",                   kind: "monoType",   enter: 1000, hold: 1000 },
  { text: "you get to know me",                   kind: "sansBig",    enter: 1100, hold: 2100 },
  { text: "it's a pleasure",                      kind: "monoBlock",  enter: 800,  hold: 1200 },
  { text: "it's a privilege",                     kind: "monoBlock",  enter: 800,  hold: 1400 },
  { text: "with love — the chosen one.",          kind: "finale",     enter: 1400, hold: 0    },
];

// ── word that warms grey → purple after a delay (used once, on "lonely") ──
function PurpleWord({ children, delay }: { children: string; delay: number }) {
  return (
    <motion.span
      className="inline-block"
      initial={{ color: "rgba(255,255,255,0.72)", textShadow: "0 0 0px rgba(160,120,255,0)" }}
      animate={{
        color: PURPLE,
        textShadow: ["0 0 0px rgba(160,120,255,0)", "0 0 24px rgba(160,120,255,0.45)", "0 0 12px rgba(160,120,255,0.26)"],
      }}
      transition={{
        color: { delay, duration: 0.7, ease: "easeOut" },
        textShadow: { delay, duration: 0.9, ease: "easeOut" },
      }}
    >
      {children}
    </motion.span>
  );
}

// ── per-character mask-rise (hero line) ──
function HeroChars({ text, big }: { text: string; big?: boolean }) {
  return (
    <motion.div
      initial="h" animate="v"
      variants={{ v: { transition: { staggerChildren: 0.028 } } }}
      className={`font-light tracking-tight leading-[1.06] text-white/95 flex flex-wrap justify-center ${
        big ? "text-[clamp(2rem,4.8vw,3.4rem)]" : "text-[clamp(1.6rem,4.2vw,3.1rem)]"}`}
    >
      {[...text].map((c, i) => (
        <span key={i} className="inline-block overflow-hidden" style={{ lineHeight: 1.18 }}>
          <motion.span
            className="inline-block"
            variants={{ h: { y: "115%", opacity: 0, filter: "blur(10px)" }, v: { y: "0%", opacity: 1, filter: "blur(0px)" } }}
            transition={{ y: { type: "spring", stiffness: 120, damping: 20 }, opacity: { duration: 0.85, ease: EASE }, filter: { duration: 0.85, ease: EASE } }}
          >
            {c === " " ? " " : c}
          </motion.span>
        </span>
      ))}
    </motion.div>
  );
}

// ── mono "typed" reveal + trailing caret ──
function MonoType({ text }: { text: string }) {
  return (
    <motion.div
      initial="h" animate="v"
      variants={{ v: { transition: { staggerChildren: 0.026 } } }}
      className="font-mono uppercase text-[clamp(0.7rem,1.15vw,0.9rem)] tracking-[0.32em] text-white/55 flex items-center justify-center"
    >
      {[...text].map((c, i) => (
        <motion.span key={i} className="inline-block" variants={{ h: { opacity: 0, y: 4 }, v: { opacity: 1, y: 0 } }} transition={{ duration: 0.12, ease: "easeOut" }}>
          {c === " " ? " " : c}
        </motion.span>
      ))}
      {/* the app-wide DefaultCaret — the ONLY caret style used anywhere */}
      <DefaultCaret height="1.05em" className="ml-1" />
    </motion.div>
  );
}

// ── whole-line mask-rise ──
function BlockRise({ children, className, stiffness = 140, damping = 22 }: { children: React.ReactNode; className: string; stiffness?: number; damping?: number }) {
  return (
    <div className="overflow-hidden">
      <motion.div
        className={className}
        initial={{ y: "115%", opacity: 0, filter: "blur(9px)" }}
        animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
        transition={{ y: { type: "spring", stiffness, damping }, opacity: { duration: 0.75, ease: EASE }, filter: { duration: 0.95, ease: EASE } }}
      >
        {children}
      </motion.div>
    </div>
  );
}

// ── the sign-off → winking smiley → it collapses into an ellipsis + a caret → RSVP ──
// The face is ONE continuous SVG (`MorphFace` below); these are its phase thresholds
// (ms from Finale mount). fp 0–2 are the opening typewriter (self-driven below).
const FT = [
  0,     // 0  caret fades in, types "with love <3"
  2600,  // 1  backspaces the heart, types the comma
  3400,  // 2  presses enter, types "the chosen one."
  5300,  // 3  after a full beat, ": |" is typed as ONE group — then the "|" curves into the bracket
  6900,  // 4  rotates 90° CW — stays a smiley
  7800,  // 5  wink (still rotated)
  8700,  // 6  un-winks → smiley (still rotated)
  9600,  // 7  un-rotates → upright smiley
  10600, // 8  flattens → flat face
  11700, // 9  colon joins the fullstop → ellipsis; the caret settles after it
  13200, // 10 the caret erases line 2 (right-to-left)
  14100, // 11 the caret jumps up and erases line 1
  15000, // 12 the caret shortens to a dot → extends outwards into the RSVP underline → words
];

// RSVP reader — ONE word at a time above a fixed underline. Times are ms from fp 12.
const RSVP_WORDS = ["Alright", "then.", "lets", "begin"];
const R_DOT    = 300;   // the erased line's caret shortens to a dot, IN PLACE
const R_CENTER = 850;   // the dot glides to the centre of the horizontal plane
const R_LINE   = 1400;  // …and extends outwards into the underline
const R_DROP   = 2100;  // the underline moves down, making room for the words
const R_WORDS  = 2650;  // first word appears (group reads as one centred unit)
const R_PER    = 1100;  // gentle per-word cadence (holds on the last)

// ── the opening is a single typewriter ──────────────────────────────────────
// A caret fades in, types line 1, backspaces the heart, types the comma, presses
// "enter", and types line 2. Each op plays off an elapsed clock (idempotent). Each
// character carries its own colour so "chosen" and the heart come out purple.
type Cell = { ch: string; purple: boolean };
type TypeOp =
  | { k: "wait"; ms: number }
  | { k: "type"; s: string; per: number; purple?: boolean; l2?: boolean }
  | { k: "back"; n: number; per: number }
  | { k: "enter" };
const OPS: TypeOp[] = [
  { k: "wait", ms: 640 },                                   // the caret fades in slowly
  { k: "type", s: "with love", per: 76 },
  { k: "type", s: " <3", per: 135, purple: true },          // a space, then the heart
  { k: "wait", ms: 340 },
  { k: "back", n: 3, per: 96 },                             // backspace " <3"
  { k: "wait", ms: 150 },
  { k: "type", s: ",", per: 120 },                          // the comma
  { k: "wait", ms: 460 },                                   // a beat, then…
  { k: "enter" },                                           // …enter to line 2
  { k: "wait", ms: 200 },
  { k: "type", s: "the ",   per: 66, l2: true },
  { k: "type", s: "chosen", per: 66, l2: true, purple: true },
  { k: "type", s: " one.",  per: 66, l2: true },
];

function computeTyped(t: number) {
  const c1: Cell[] = [], c2: Cell[] = [];
  let onLine2 = false, time = 0;
  for (const op of OPS) {
    if (op.k === "wait") {
      if (t < time + op.ms) return { cells1: c1, cells2: c2, onLine2, done: false };
      time += op.ms;
    } else if (op.k === "enter") {
      onLine2 = true;
    } else if (op.k === "type") {
      for (const ch of [...op.s]) {
        if (t < time + op.per) return { cells1: c1, cells2: c2, onLine2, done: false };
        time += op.per;
        (op.l2 ? c2 : c1).push({ ch, purple: !!op.purple });
      }
    } else { // back — always on line 1 here
      for (let i = 0; i < op.n; i++) {
        if (t < time + op.per) return { cells1: c1, cells2: c2, onLine2, done: false };
        time += op.per;
        c1.pop();
      }
    }
  }
  return { cells1: c1, cells2: c2, onLine2, done: true };
}

// ── DEV scrub controls — shown only when Developer mode (Settings) is on ─────
const CLOCK = { t: 0, playing: true, max: 40000, min: 0 };
function ScrubBar({ t, playing, min, max, onSet, onPlay }: { t: number; playing: boolean; min: number; max: number; onSet: (v: number) => void; onPlay: (p: boolean) => void }) {
  const btn = "px-2 py-1 rounded hover:bg-white/10 transition-colors";
  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2 rounded-xl bg-black/80 backdrop-blur px-3 py-2 text-white text-[11px] font-mono border border-white/15">
      <button className={btn} onClick={() => onSet(min)}>reset</button>
      <button className={btn} onClick={() => onSet(t - 250)}>−0.25</button>
      <button className={btn} onClick={() => onSet(t - 50)}>−0.05</button>
      <button className="px-3 py-1 rounded bg-white/20 hover:bg-white/30 min-w-[56px]" onClick={() => onPlay(!playing)}>{playing ? "pause" : "play"}</button>
      <button className={btn} onClick={() => onSet(t + 50)}>+0.05</button>
      <button className={btn} onClick={() => onSet(t + 250)}>+0.25</button>
      <input type="range" min={min} max={max} step={10} value={Math.round(t)} onChange={(e) => onSet(Number(e.target.value))} className="w-[280px] accent-purple-500" />
      <span className="w-[54px] tabular-nums text-right">{((t - min) / 1000).toFixed(2)}s</span>
    </div>
  );
}

// The finale is a pure function of `t` (ms since the finale started), so the scrub bar
// can freeze/rewind any moment. The typewriter and erase are continuous; face phases step.
function Finale({ t }: { t: number }) {
  // the RSVP needs the exact spot the backspacing caret ends at (line 1's
  // LEFT edge) to choreograph its caret→dot→underline handoff
  const line1Ref = useRef<HTMLSpanElement>(null);
  let fp = 0; for (let i = 0; i < FT.length; i++) if (t >= FT[i]) fp = i;
  const typed   = computeTyped(t);
  const del2 = fp === 10 ? Math.min(1, Math.max(0, (t - FT[10]) / 900)) : 0;
  const del1 = fp === 11 ? Math.min(1, Math.max(0, (t - FT[11]) / 780)) : 0;
  const typing  = fp <= 2;                             // the opening belongs to the typewriter
  const line2On = typed.onLine2 || fp >= 3;            // line 2 exists once we've "entered"
  const wipe2   = fp >= 11 ? 1 : (fp === 10 ? del2 : 0); // line 2 clip fraction
  const wipe1   = fp >= 12 ? 1 : (fp === 11 ? del1 : 0); // line 1 clip fraction
  // Carets: the face's own SVG "|" warms into the settled caret (fp 9); during the erase
  // (fp 10–11) a WipeLine caret rides the clip edge and visibly backspaces each line.

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      {/* the whole block stays optically centred; each line eases as it grows */}
      <div
        className="flex flex-col items-center gap-2 font-sans font-light tracking-tight leading-[1.12] text-[clamp(1.6rem,4vw,2.9rem)]"
        style={{ pointerEvents: "none" }}
      >
        {/* line 1 — typed → "with love,"; erased last (fp 11), caret backspaces it right-to-left */}
        <span ref={line1Ref} className="inline-block">
        <WipeLine wipe={wipe1} settle={fp <= 3} caret={fp === 11} caretRide={wipe1}>
          <span className="inline-flex items-baseline whitespace-pre">
            <Cells cells={typed.cells1} />
            {typing && !typed.onLine2 && <TypingCaret fadeIn />}
          </span>
        </WipeLine>
        </span>

        {/* line 2 — typed → "the chosen one." + the face→ellipsis tail; erased first (fp 10),
            caret backspaces it right-to-left */}
        {line2On && (
          <WipeLine wipe={wipe2} settle={fp <= 3} caret={fp === 10} caretRide={wipe2}>
            <span className="inline-flex items-center whitespace-pre">
              <Cells cells={typed.cells2} />
              {typing && typed.onLine2 && <TypingCaret />}
              <Tail fp={fp} />
            </span>
          </WipeLine>
        )}
      </div>

      {/* fp 12 — the leftover caret becomes the RSVP's underline; words play above it */}
      <AnimatePresence>{fp >= 12 && <Rsvp key="rsvp" t={t - FT[12]} originRef={line1Ref} />}</AnimatePresence>
    </div>
  );
}

// A run of typed characters, each carrying its own colour. The period is plain text (in line
// with the rest of the type); the SVG face dots are sized/levelled to match it, not vice-versa.
function Cells({ cells }: { cells: Cell[] }) {
  return (
    <>
      {cells.map((c, i) => (
        <span key={i} className={c.purple ? "text-primary" : "text-white/95"}>{c.ch}</span>
      ))}
    </>
  );
}

// The typewriter caret. On its very first appearance it fades in slowly; after that
// (e.g. once it has "entered" to line 2) it just shows and breathes.
function TypingCaret({ fadeIn }: { fadeIn?: boolean }) {
  // sit the caret on the text line (translate-y nudge) so it isn't slightly elevated
  const caret = <DefaultCaret height="0.92em" className="ml-[0.06em] translate-y-[0.08em]" />;
  if (fadeIn) {
    return (
      <motion.span className="inline-flex items-baseline" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.62, ease: EASE }}>
        {caret}
      </motion.span>
    );
  }
  return <span className="inline-flex items-baseline">{caret}</span>;
}

// A line that clips away right-to-left (`wipe` 0→1) — an authentic backspace erase
// that preserves the styled text. An optional caret rides exactly at the clip edge:
// both the clip inset and the caret's left offset are the same fraction of the line's
// full width, so they stay locked together with no measurement.
function WipeLine({ wipe, caret, caretRide = 0, settle, children }: { wipe: number; caret?: boolean; caretRide?: number; settle?: boolean; children: React.ReactNode }) {
  return (
    <motion.span
      layout={settle ? "position" : false}
      transition={{ layout: { type: "spring", stiffness: 550, damping: 46 } }}
      className="relative inline-block"
    >
      <span className="inline-block" style={{ clipPath: wipe > 0 ? `inset(-0.35em ${wipe * 100}% -0.35em -0.12em)` : undefined }}>
        {children}
      </span>
      {caret && (
        // the caret rides the clip boundary (caretRide = wipe) so it visibly backspaces the
        // line right-to-left, deleting as it goes — not an invisible clip wipe.
        <span className="absolute top-1/2 pointer-events-none" style={{ left: `${(1 - caretRide) * 100}%`, transform: "translate(-0.04em, calc(-50% - 0.1em))" }}>
          <DefaultCaret height="0.72em" />
        </span>
      )}
    </motion.span>
  );
}

// ── the face is ONE continuous SVG object — never swapped ────────────────────
// smiley → rotate → wink (colon→semicolon: the lower dot morphs into a comma) → un-wink →
// un-rotate → neutral (the bracket straightens to "|") → the colon collapses into the
// ellipsis while the SAME "|" WARMS (white→purple) into the breathing caret. No separate
// caret element ever appears. Eyes are sized to match the typed period.
const FACE_WHITE = "rgba(255,255,255,0.86)";
const EYE_R = 1.4;                                 // = the typed period's true ink radius (~3px) — ALL
                                                   // dots (eyes, colon, ellipsis) are this one size
// collapse tween — precise (no slow spring tail) so the dots land EXACTLY on the baseline
const COLLAPSE = { duration: 0.42, ease: [0.22, 1, 0.36, 1] as const };
// the ":" pop — one keystroke, BOTH dots at the same instant (shared constant,
// linear snap: typed characters appear, they don't fade)
const COLON_POP = { delay: 0.16, duration: 0.05, ease: "linear" as const };
// a filled circle as a 4-cubic path, so it can morph into a comma with matching commands
function dotPath(cx: number, cy: number, r: number) {
  const k = r * 0.5523;
  return `M ${cx - r} ${cy} C ${cx - r} ${cy - k} ${cx - k} ${cy - r} ${cx} ${cy - r}`
    + ` C ${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy}`
    + ` C ${cx + r} ${cy + k} ${cx + k} ${cy + r} ${cx} ${cy + r}`
    + ` C ${cx - k} ${cy + r} ${cx - r} ${cy + k} ${cx - r} ${cy} Z`;
}
// the same round head, but the bottom of the circle squeezes down into a short hooked
// tail — a proper comma (keeps dotPath's M + 4·C structure so the morph is 1:1).
function commaPath(cx: number, cy: number, r: number) {
  const k = r * 0.5523;
  return `M ${cx - r} ${cy} C ${cx - r} ${cy - k} ${cx - k} ${cy - r} ${cx} ${cy - r}`      // top-left → top
    + ` C ${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy}`                            // top → right
    + ` C ${cx + r} ${cy + k * 1.5} ${cx + r * 0.35} ${cy + r * 1.9} ${cx - r * 0.65} ${cy + r * 2.7}` // right rounds down → tail point (down-left)
    + ` C ${cx - r * 0.4} ${cy + r * 1.7} ${cx - r} ${cy + k} ${cx - r} ${cy} Z`;             // inner edge back up, close
}

// memo'd on `fp`: the parent re-renders every animation frame, but the face only needs to
// re-render when the phase changes — otherwise Framer keyframe animations (the wink blink,
// the caret's breathing) would restart every frame and never actually play.
const MorphFace = memo(function MorphFace({ fp }: { fp: number }) {
  const spr  = { type: "spring" as const, stiffness: 150, damping: 20 };
  // fp 3 ENTRANCE — after the beat, ": |" is typed as ONE group: both colon
  // dots land together, the caret bar pops in right after them (in place, like
  // the next keystroke), holds, then CURVES into the ")" bracket, warming
  // purple → white. Nothing spawns pre-assembled.
  const entrance = fp === 3;
  const wink = fp === 5;
  const rot  = (fp >= 4 && fp <= 6) ? 90 : 0;   // rotate 90° CW for the wink pose, then un-rotate
  const gone = fp >= 9;                          // the colon rolls into the ellipsis; the "|" warms into the caret
  const isCaret = fp >= 9;
  const erasing = fp >= 10;                       // the DOM caret (WipeLine) rides the erase; hide the SVG "|"

  // Tuned geometry (viewBox units, measured against the rendered type — see context-004.md):
  const MX = 20;         // mouth / caret x — ~one space right of the colon (cx 12)
  const AX = 3.7;        // collapse: the MIDDLE ellipsis dot (midpoint between period and colon)
  const AY = 22;         // collapse: dot baseline cy (level with the typed period's ink)
  const CT = 6, CB = 23; // caret top / bottom cy — spans the text's cap-height → baseline
  const DD = 0.5;        // collapse: delay before the TOP dot drops (waits for the bottom to settle)

  // The two eyes are permanent dots, ALWAYS radius EYE_R (= the period) so every dot matches.
  // Collapse: the BOTTOM dot (eyeB) slides left to the midpoint FIRST → the MIDDLE ellipsis dot;
  // then the TOP dot (eyeA) drops straight down (still at cx 12) → the RIGHT ellipsis dot. With
  // the typed period they form period · mid · right — same-size, level, evenly spaced.
  const eyeAY = gone ? AY : 11;
  // eyeB rest = a dot. The WINK (see keyframes below): the dot extends into a comma and HOLDS
  // briefly (so you read it as a comma / semicolon), then the comma flattens = the blink, then
  // it re-opens to a dot. dot → comma → (hold) → flat comma → dot.
  const eyeBRest = dotPath(gone ? AX : 12, gone ? AY : 21, EYE_R);
  const _dot = dotPath(12, 21, EYE_R), _comma = commaPath(12, 21, EYE_R);
  const eyeBWink = [_dot, _comma, _comma, _comma, _dot];

  // mouth: smiley ")" → straightens to a "|" in place (neutral) → the SAME "|" stays put
  // and warms white→purple, breathing, as the caret (the "straight line left behind").
  const mouth = fp >= 8 ? `M ${MX} ${CT} Q ${MX} ${(CT + CB) / 2} ${MX} ${CB}` : `M ${MX} 8 Q ${MX + 9} 16 ${MX} 24`;

  // inline-flex + items-center + a box no taller than the text keeps the face vertically
  // centred on the line WITHOUT increasing line height (so "the chosen one." never drops);
  // the svg overflows this 1em box symmetrically (overflow-visible), staying centred.
  // CONSTANT-width box: the svg aspect (0.93 : 1.266) matches the viewBox (22 : 30), so there
  // is no letterbox scaling (1 viewBox unit renders the same in x and y — dots match the typed
  // period), and the line never changes width → no re-center jump at any phase. The smiley ")"
  // (cx≈29) simply overflows to the right — fine, it's at the end of the line.
  // the entrance's caret bar — same M+Q command shape as the smile, so the
  // "|" can slide from the colon's spot to MX and then CURVE into ")"
  const bar = (x: number) => `M ${x} 8 Q ${x} 16 ${x} 24`;
  const smile = `M ${MX} 8 Q ${MX + 9} 16 ${MX} 24`;

  return (
    <motion.span className="inline-flex items-center overflow-visible"
      // pivot the 90° rotation around the FACE's own centre (it's right-biased in the narrow box
      // because the smiley ")" overflows) so it spins IN PLACE on the text line instead of swinging down.
      style={{ height: "1em", transformOrigin: "79% 54%" }}
      initial={{ opacity: 1, x: 0, rotate: 0 }}
      animate={{ opacity: 1, x: 0, rotate: rot }}
      transition={spr}>
      <svg viewBox="0 0 22 30" preserveAspectRatio="xMinYMid meet" fill="none"
        style={{ width: "0.93em", height: "1.266em", display: "block" }} className="overflow-visible">
        {/* collapse settles with a precise tween (no slow spring tail) so both dots land EXACTLY on
            the baseline. The TOP dot (eyeA) waits `DD` for the BOTTOM dot to reach the middle first. */}
        {/* ONE shared transition for both colon dots — the ":" is a single typed
            character, so both dots snap in at the exact same instant */}
        <motion.ellipse
          initial={entrance ? { opacity: 0 } : false}
          animate={{ cx: 12, cy: eyeAY, rx: EYE_R, ry: EYE_R, opacity: 1 }}
          transition={gone ? { ...COLLAPSE, delay: DD } : entrance ? { ...spr, opacity: COLON_POP } : spr}
          fill={FACE_WHITE} />
        <motion.path
          initial={entrance ? { opacity: 0 } : false}
          animate={wink ? { d: eyeBWink, scaleX: [1, 1, 1, 0.32, 1], opacity: 1 } : { d: eyeBRest, scaleX: 1, opacity: 1 }}
          transition={wink ? { duration: 0.8, times: [0, 0.25, 0.55, 0.82, 1], ease: "easeInOut" } : (gone ? COLLAPSE : entrance ? { ...spr, opacity: COLON_POP } : spr)}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          fill={FACE_WHITE} />
        {entrance ? (
          // the caret: typed IN PLACE right after the colon (one keystroke
          // later), holds vertical for a beat, then bends into the bracket
          // while warming purple → white
          <motion.path
            // a REAL initial (matching the first keyframes) — `initial={false}`
            // would block the mount animation and paint the final keyframe
            initial={{ d: bar(MX), stroke: PURPLE, opacity: 0 }}
            animate={{
              d: [bar(MX), bar(MX), smile],
              stroke: [PURPLE, PURPLE, FACE_WHITE],
              opacity: [0, 0, 1],
            }}
            transition={{
              d: { duration: 1.4, times: [0, 0.54, 1], ease: "easeInOut" },
              stroke: { duration: 1.4, times: [0, 0.54, 1] },
              opacity: { duration: 0.42, times: [0, 0.68, 1] },
            }}
            strokeWidth={3.1} strokeLinecap="round" fill="none" />
        ) : (
          <motion.path
            animate={{ d: mouth, stroke: isCaret ? PURPLE : FACE_WHITE, opacity: erasing ? 0 : (isCaret ? [0.25, 1, 0.25] : 1) }}
            transition={{ d: spr, stroke: { duration: 0.7 }, opacity: isCaret && !erasing ? { duration: 1.4, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 } }}
            strokeWidth={3.1} strokeLinecap="round" fill="none" />
        )}
      </svg>
    </motion.span>
  );
});

// Everything after the typed "the chosen one." is the single morphing face (fp ≥ 3).
function Tail({ fp }: { fp: number }) {
  if (fp < 3) return null;
  return (
    <span className="relative inline-flex items-center">
      <span className="inline-block w-[0.1em]" />
      <MorphFace fp={fp} />
    </span>
  );
}

// RSVP reader — the caret the backspace left behind (line 1's left edge)
// shortens to a DOT in that exact spot, glides to the centre of the horizontal
// plane, extends OUTWARDS into a fixed-width underline (sized to the longest
// word — it never changes length), then moves DOWN to make room for the words,
// so the words + underline read as one visually centred group. Words play ONE
// at a time, anchored LEFT, each led by one illuminated character to pivot on.
// Blur/rise easings keep each word gentle rather than flashing. Pure function
// of `t` (idempotent — the dev scrubber can freeze/rewind any moment).
function Rsvp({ t, originRef }: {
  t: number;
  originRef: React.RefObject<HTMLSpanElement | null>;
}) {
  // measure against our OWN inset-0 root (same rect as the stage) — an
  // ancestor's ref would not be attached yet when this layout effect runs
  const rootRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLDivElement>(null);   // the underline's resting slot
  const [geom, setGeom] = useState<{ ox: number; oy: number; by: number; bw: number; fs: number } | null>(null);
  // px targets go stale when the vw-clamped type reflows — re-measure on resize
  useLayoutEffect(() => {
    const measure = () => {
      const root = rootRef.current, origin = originRef.current, base = baseRef.current;
      if (!root || !base) return;
      const s = root.getBoundingClientRect();
      const cx = s.left + s.width / 2, cy = s.top + s.height / 2;
      const o = origin?.getBoundingClientRect();
      const b = base.getBoundingClientRect();
      const fs = origin ? parseFloat(getComputedStyle(origin).fontSize) : 40;
      setGeom({
        ox: o ? o.left - cx : 0,                     // the backspaced caret's exact end (line 1 left edge)
        // WipeLine renders its caret 0.1em above the line's midpoint — match it
        oy: o ? o.top + o.height / 2 - cy - fs * 0.1 : 0,
        by: b.top + b.height / 2 - cy,               // the underline's final, group-centred position
        bw: b.width,
        fs,
      });
    };
    measure();
    let raf = 0;
    const onResize = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(measure); };
    window.addEventListener("resize", onResize);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", onResize); };
  }, [originRef]);

  const wordsOn = t >= R_WORDS;
  const i = Math.min(RSVP_WORDS.length - 1, Math.max(0, Math.floor((t - R_WORDS) / R_PER)));
  const word = RSVP_WORDS[i];

  // the bar's target per phase — all px, all relative to the stage centre
  const bar = !geom ? null : (() => {
    const caret = { width: geom.fs * 0.11, height: geom.fs * 0.72 };
    const dot   = { width: geom.fs * 0.14, height: geom.fs * 0.14 };
    if (t < R_DOT)    return { x: geom.ox, y: geom.oy, ...caret };   // where the backspace ended
    if (t < R_CENTER) return { x: geom.ox, y: geom.oy, ...dot };     // shorten to a dot, in place
    if (t < R_LINE)   return { x: 0, y: 0, ...dot };                 // glide to the plane's centre
    if (t < R_DROP)   return { x: 0, y: 0, width: geom.bw, height: 2.5 };  // extend outwards
    return { x: 0, y: geom.by, width: geom.bw, height: 2.5 };        // settle under the words
  })();

  return (
    // visible from the very first frame — the bar must take over from the
    // erased line's caret IN PLACE, with no fade-out/fade-in blink (words
    // carry their own entrances; only the exit fades)
    <motion.div ref={rootRef} className="absolute inset-0 flex items-center justify-center"
      initial={{ opacity: 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease: EASE }}>
      {/* layout skeleton — words + the underline's slot, centred as ONE group */}
      <div className="flex flex-col items-stretch font-sans font-light tracking-tight"
        style={{ fontSize: "clamp(2rem,5vw,3.4rem)" }}>
        {/* word row — every word is stacked invisibly, so the row (and the
            underline under it) always spans the LONGEST word */}
        <div className="grid text-left leading-[1.15]">
          {RSVP_WORDS.map(w => (
            <span key={w} className="col-start-1 row-start-1 invisible whitespace-pre" aria-hidden>{w}</span>
          ))}
          <AnimatePresence mode="wait">
            {wordsOn && (
              <motion.span key={i} className="col-start-1 row-start-1 whitespace-pre text-white/95"
                initial={{ opacity: 0, y: 10, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -8, filter: "blur(6px)", transition: { duration: 0.26, ease: OUT } }}
                transition={{ duration: 0.5, ease: EASE }}>
                {/* the ANCHOR — one illuminated character to pivot on */}
                <span className="text-primary" style={{ textShadow: "0 0 18px rgba(160,120,255,0.5)" }}>{word[0]}</span>
                {word.slice(1)}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        {/* the underline's resting slot (invisible — the live bar lands here) */}
        <div className="flex items-center justify-center" style={{ height: "0.9em" }}>
          <div ref={baseRef} className="w-full" style={{ height: 2.5 }} />
        </div>
      </div>
      {/* the live bar — caret ▸ dot (in place) ▸ glide to centre ▸ underline ▸ drop */}
      {bar && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <motion.div
            className="rounded-full bg-primary"
            initial={{ x: bar.x, y: bar.y, width: bar.width, height: bar.height, opacity: 1 }}
            animate={{ ...bar, opacity: t >= R_LINE ? 0.85 : 1 }}
            transition={{ type: "spring", stiffness: 190, damping: 26 }}
            style={{ boxShadow: "0 0 14px rgba(160,120,255,0.35)" }}
          />
        </div>
      )}
    </motion.div>
  );
}

function LineContent({ step, t }: { step: Step; t: number }) {
  switch (step.kind) {
    case "heroChar":   return <HeroChars text={step.text} />;
    case "monoType":   return <MonoType text={step.text} />;
    case "sansBig":    return <HeroChars text={step.text} big />;
    case "sansItalic": return (
      <BlockRise stiffness={120} damping={24} className="font-sans font-light italic text-[clamp(1.15rem,2.6vw,1.8rem)] text-white/72">
        the one and <PurpleWord delay={1.15}>lonely</PurpleWord>
      </BlockRise>
    );
    case "finale":     return <Finale t={t} />;
    default:           return (
      <BlockRise className="font-mono uppercase text-[clamp(0.7rem,1.15vw,0.9rem)] tracking-[0.32em] text-white/55">{step.text}</BlockRise>
    );
  }
}

export function ModuleIntro() {
  const reduce = useReducedMotion();
  const last = STEPS.length - 1;
  const at = useMemo(() => {
    const a: number[] = [0]; let acc = 0;
    for (let i = 1; i < STEPS.length; i++) { acc += STEPS[i - 1].enter + STEPS[i - 1].hold; a[i] = acc; }
    return a;
  }, []);
  const finaleStart = at[last];
  const totalMax = finaleStart + FT[FT.length - 1] + R_WORDS + R_PER * (RSVP_WORDS.length - 1) + 3000;

  const [, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);

  // The scrub bar is a dev tool — only shown when Developer mode (Settings) is on.
  const [devMode, setDevModeState] = useState(getDevMode);
  useEffect(() => onDevModeChange(setDevModeState), []);

  // When the intro plays out to its end (as the CENTRED card), it hands off:
  // the app fades this card into the Body module as if they were one module.
  const centered = useCardCentered();
  const centeredRef = useRef(centered); centeredRef.current = centered;
  const completedRef = useRef(false);

  // ONE virtual clock drives the whole intro; the scrub bar pauses / seeks it.
  useEffect(() => {
    CLOCK.max = totalMax;
    CLOCK.min = location.hash === "#finale" ? finaleStart : 0;
    CLOCK.t = CLOCK.min;
    CLOCK.playing = true; setPlaying(true);
    completedRef.current = false;
    (window as unknown as { CLK: typeof CLOCK }).CLK = CLOCK; // DEV: inspect/seek from console
    let raf = 0; let prev = performance.now();
    const loop = () => {
      const now = performance.now();
      const before = CLOCK.t;
      // the intro only PLAYS while it is the centred card — parked or
      // neighbouring, its clock holds where it is until you're on the page
      if (CLOCK.playing && centeredRef.current) CLOCK.t = Math.min(CLOCK.max, CLOCK.t + (now - prev));
      prev = now;
      // the handoff fires ONLY on the frame the clock CROSSES max while the
      // intro is the centred card — a finish that happens off-screen latches
      // silently (no delayed ejection when the user later revisits the intro)
      if (!completedRef.current && CLOCK.playing && before < CLOCK.max && CLOCK.t >= CLOCK.max) {
        completedRef.current = true;
        CLOCK.playing = false; setPlaying(false);
        if (centeredRef.current) window.dispatchEvent(new CustomEvent("petra-intro-complete"));
      }
      // only re-render while the clock actually MOVES — a finished or paused
      // intro (it stays mounted as a neighbour card) costs nothing per frame
      if (CLOCK.t !== before) setFrame(f => (f + 1) % 1_000_000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const t = CLOCK.t;
  let step = 0; for (let i = 0; i < STEPS.length; i++) if (t >= at[i]) step = i;
  const atFinale = step >= last;
  const finaleT = t - finaleStart;

  // seeks must force a frame — the loop no longer re-renders while paused
  const seek = (v: number) => { CLOCK.t = Math.max(0, Math.min(CLOCK.max, v)); CLOCK.playing = false; setPlaying(false); setFrame(f => (f + 1) % 1_000_000); };
  const play = (p: boolean) => { CLOCK.playing = p; setPlaying(p); };

  // Reduced motion: simple honoured-timing crossfade, static purple, no bloom.
  if (reduce) {
    return (
      <div className="relative w-full h-full overflow-hidden flex items-center justify-center text-center px-8" style={{ background: "#08080c" }}>
        <AnimatePresence mode="wait">
          {step > 0 && (
            <motion.div key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
              className={STEPS[step].kind === "monoType" || STEPS[step].kind === "monoBlock"
                ? "font-mono uppercase text-sm tracking-[0.32em] text-white/60"
                : "font-sans font-light text-3xl text-white/95"}>
              {STEPS[step].text}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden flex items-center justify-center" style={{ background: "#08080c" }}>
      {/* subliminal breathing purple vignette */}
      <motion.div
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(58% 46% at 50% 50%, hsl(262 70% 55% / 0.05), transparent 72%)" }}
        animate={{ opacity: [0.55, 1, 0.55], scale: [1, 1.045, 1] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* the horizon rule every line rises from (dims under the finale) */}
      <motion.div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-px w-[min(72%,640px)] origin-center"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1, backgroundColor: atFinale ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.08)" }}
        transition={{ scaleX: { duration: 1.4, ease: EASE }, backgroundColor: { duration: 0.8 } }}
      />

      {/* the line stage — one fixed optical centre; lines cross-dissolve here. Deliberately
          STATIONARY: an earlier repeating y-float made the whole stage wobble vertically. */}
      <div
        className="relative z-10 grid place-items-center px-8 text-center"
        style={{ minHeight: "clamp(3.5rem,8vw,6rem)" }}
      >
        <AnimatePresence>
          {step > 0 && (
            <motion.div
              key={step}
              className="col-start-1 row-start-1"
              exit={{ y: -8, opacity: 0, filter: "blur(6px)" }}
              transition={{ duration: 0.55, ease: OUT }}
            >
              <LineContent step={STEPS[step]} t={finaleT} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {devMode && createPortal(<ScrubBar t={t} playing={playing} min={CLOCK.min} max={CLOCK.max} onSet={seek} onPlay={play} />, document.body)}
    </div>
  );
}
