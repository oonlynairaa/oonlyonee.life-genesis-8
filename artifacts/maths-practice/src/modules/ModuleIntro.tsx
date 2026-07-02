// ═══════════════════════════════════════════════════════════════════════════
// MODULE: Intro — "One & Lonely", a held-breath letter
// A cinematic, one-line-at-a-time title sequence. Two typographic voices (a
// whisper-thin sans = spoken, a tracked mono = the typed hand); lines rise out
// of a fixed horizon rule; a subliminal purple vignette breathes. Purple is
// spent on exactly two words — "lonely" (the ache) and "chosen" (held to the
// end). It never restarts on its own; reopening the module replays it.
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useEffect, useMemo, memo } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { DefaultCaret } from "@/components/DefaultCaret";
import { getDevMode, onDevModeChange } from "@/lib/devMode";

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

// ── word that warms grey → purple after a delay (used once on "lonely" and "chosen") ──
function PurpleWord({ children, delay, pop }: { children: string; delay: number; pop?: boolean }) {
  return (
    <motion.span
      className="inline-block"
      initial={{ color: "rgba(255,255,255,0.72)", textShadow: "0 0 0px rgba(160,120,255,0)", scale: 1 }}
      animate={{
        color: PURPLE,
        textShadow: ["0 0 0px rgba(160,120,255,0)", "0 0 24px rgba(160,120,255,0.45)", `0 0 ${pop ? 8 : 12}px rgba(160,120,255,${pop ? 0.3 : 0.26})`],
        scale: pop ? [1, 1.06, 1] : 1,
      }}
      transition={{
        color: { delay, duration: 0.7, ease: "easeOut" },
        textShadow: { delay, duration: 0.9, ease: "easeOut" },
        scale: pop ? { delay, type: "spring", stiffness: 260, damping: 30 } : { duration: 0 },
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
      <motion.span className="inline-block w-[2px] h-[1.05em] bg-white/40 ml-1" animate={{ opacity: [1, 0, 1] }} transition={{ duration: 0.95, repeat: Infinity, ease: "steps(1)" }} />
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
//
// The face is two independent glyphs — an EYE (":" or ";") and a MOUTH (")" or "|")
// — so each transition morphs a single character. The smiley first rotates while
// STAYING a smiley, then only the eye winks into a semicolon. Once it un-rotates it
// flattens to ":|", whose colon then rolls over to the fullstop to finish an ellipsis
// ("the chosen one...") while the flat "|" mouth becomes a breathing text caret. The
// caret erases everything, and an RSVP reader fades in — "Alright then. lets begin".
type Face = { eye: string; mouth: string; rot: number };
const FACES: Record<number, Face> = {
  3: { eye: ":", mouth: ")", rot: 0  }, // smiley slides in, upright
  4: { eye: ":", mouth: ")", rot: 90 }, // rotates 90° CW — still a smiley
  5: { eye: ";", mouth: ")", rot: 90 }, // eye : → ; — the wink, still rotated
  6: { eye: ":", mouth: ")", rot: 0  }, // un-winks + un-rotates → smiley again
  7: { eye: ":", mouth: "|", rot: 0  }, // mouth ) → | — flat face (the last face)
};

// finale-phase thresholds (ms from Finale mount). fp 0–2 are the opening typewriter
// (self-driven below); the caret must still be showing when it hands off at fp 3.
const FT = [
  0,     // 0  caret fades in, types "with love <3"
  2600,  // 1  backspaces the heart, types the comma
  3400,  // 2  presses enter, types "the chosen one."
  4500,  // 3  smiley :) slides in (upright)
  5600,  // 4  rotates 90° CW — stays a smiley
  6500,  // 5  wink (still rotated)
  7400,  // 6  un-winks → smiley (still rotated)
  8300,  // 7  un-rotates → upright smiley
  9300,  // 8  flattens → flat face
  10400, // 9  colon joins the fullstop → ellipsis; the caret settles after it
  11900, // 10 the caret erases line 2 (right-to-left)
  12800, // 11 the caret jumps up and erases line 1
  13700, // 12 RSVP fades in — "Alright then. lets begin" (holds on the last)
];

// RSVP reader — one unit at a time, in place. Cumulative start times (ms).
const RSVP_WORDS = ["Alright then", "lets begin"];
const RSVP_AT    = [0, 1400]; // "Alright then" ~1.4s · "lets begin" holds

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

// ── DEV scrub controls (temporary — remove before shipping) ──────────────────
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
  let fp = 0; for (let i = 0; i < FT.length; i++) if (t >= FT[i]) fp = i;
  const typed   = computeTyped(t);
  const del2 = fp === 10 ? Math.min(1, Math.max(0, (t - FT[10]) / 900)) : 0;
  const del1 = fp === 11 ? Math.min(1, Math.max(0, (t - FT[11]) / 780)) : 0;
  const typing  = fp <= 2;                             // the opening belongs to the typewriter
  const line2On = typed.onLine2 || fp >= 3;            // line 2 exists once we've "entered"
  const wipe2   = fp >= 11 ? 1 : (fp === 10 ? del2 : 0); // line 2 clip fraction
  const wipe1   = fp >= 12 ? 1 : (fp === 11 ? del1 : 0);// line 1 clip fraction
  // NOTE: the finale has no DOM caret — the face's own "|" (SVG) warms into the caret.

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      {/* the whole block stays optically centred; each line eases as it grows */}
      <div
        className="flex flex-col items-center gap-2 font-sans font-light tracking-tight leading-[1.12] text-[clamp(1.6rem,4vw,2.9rem)]"
        style={{ pointerEvents: "none" }}
      >
        {/* line 1 — typed → "with love,"; erased last (fp 11), caret backspaces it right-to-left */}
        <WipeLine wipe={wipe1} settle={fp <= 3} caret={fp === 11} caretRide={wipe1}>
          <span className="inline-flex items-baseline whitespace-pre">
            <Cells cells={typed.cells1} />
            {typing && !typed.onLine2 && <TypingCaret fadeIn />}
          </span>
        </WipeLine>

        {/* line 2 — typed → "the chosen one." + the face→ellipsis tail. Erased first (fp 10):
            the SVG face becomes a text "…" and the caret backspaces the whole line away. */}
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

      {/* fp 11 — the RSVP reader fades in and speaks, holding on "lets begin" */}
      <AnimatePresence>{fp >= 12 && <Rsvp key="rsvp" t={t - FT[11]} />}</AnimatePresence>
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

// A single face glyph in a fixed box so a swap crossfades in place (no reflow).
// `wink`: the incoming char drifts down + stretches slightly, so : → ; reads as
// the lower dot drooping into a comma-tail rather than a hard character swap.
function FaceGlyph({ value, wink }: { value: string; wink?: boolean }) {
  return (
    <span className="relative inline-block w-[0.62em] h-[1.1em] align-middle">
      <AnimatePresence initial={false}>
        <motion.span
          key={value}
          className="absolute inset-0 flex items-center justify-center"
          initial={wink ? { opacity: 0, y: -3, scaleY: 0.62 } : { opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, y: 0, scaleY: 1, scale: 1 }}
          exit={wink ? { opacity: 0, y: 3, scaleY: 0.62 } : { opacity: 0, scale: 0.7 }}
          transition={{ duration: 0.32, ease: EASE }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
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
  const wink = fp === 5;
  const rot  = (fp >= 4 && fp <= 6) ? 90 : 0;   // rotate 90° CW for the wink pose, then un-rotate
  const gone = fp >= 9;                          // the colon rolls into the ellipsis; the "|" warms into the caret
  const isCaret = fp >= 9;
  const erasing = fp >= 10;                       // the DOM caret (WipeLine) rides the erase; hide the SVG "|"
  // Constant-width box (viewBox 22) so the line NEVER changes width → no re-center jump at any
  // phase, and almost no trailing space for the erase caret to travel. The smiley ")" (cx≈29)
  // overflows to the right via overflow-visible — fine, it's at the end of the line.
  const vbW = 22;

  const D = (typeof window !== "undefined" && (window as any).__DBG) || {}; // DEV: live tuning
  const MX = D.mx ?? 20;         // mouth / caret x — sits ~one space right of the colon (cx 12)
  const AX = D.ax ?? 3.7;        // collapse: the MIDDLE ellipsis dot (midpoint between period and colon)
  const AY = D.ay ?? 22;         // collapse: dot baseline cy (face is vertically centred on the text)
  const CT = D.ct ?? 6, CB = D.cb ?? 23; // caret top / bottom cy — spans the text's cap-height → baseline
  const DD = D.dd ?? 0.5;        // collapse: delay before the TOP dot drops (waits for the bottom to settle)

  // The two eyes are permanent dots, ALWAYS radius EYE_R (= the period) so every dot matches.
  // Collapse: the TOP dot (eyeA) just drops straight down (still at cx 12) → the RIGHT ellipsis dot;
  // the BOTTOM dot (eyeB) slides left to the midpoint → the MIDDLE ellipsis dot. With the typed
  // period they form period · mid · right — same-size, level, evenly spaced.
  const eyeA = gone ? { cx: 12, cy: AY } : { cx: 12, cy: 11 };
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
  // the svg overflows this 1em box symmetrically (overflow-visible), staying centred. The svg
  // box aspect (1.35:1.266) MATCHES the viewBox (32:30) so there is no letterbox scaling —
  // 1 viewBox unit renders at a consistent size in x and y (dots match the typed period).
  return (
    <motion.span className="inline-flex items-center overflow-visible"
      // pivot the 90° rotation around the FACE's own centre (it's right-biased in the narrow box
      // because the smiley ")" overflows) so it spins IN PLACE on the text line instead of swinging down.
      style={{ height: "1em", transformOrigin: "79% 54%" }}
      initial={{ opacity: 0, x: 9, rotate: 0 }}
      animate={{ opacity: 1, x: 0, rotate: rot }}
      transition={spr}>
      <svg viewBox={`0 0 ${vbW} 30`} preserveAspectRatio="xMinYMid meet" fill="none"
        style={{ width: "0.93em", height: "1.266em", display: "block" }} className="overflow-visible">
        {/* collapse settles with a precise tween (no slow spring tail) so both dots land EXACTLY on
            the baseline. The TOP dot (eyeA) waits `DD` for the BOTTOM dot to reach the middle first. */}
        <motion.ellipse animate={{ cx: eyeA.cx, cy: eyeA.cy, rx: EYE_R, ry: EYE_R }} transition={gone ? { duration: 0.42, ease: [0.22, 1, 0.36, 1], delay: DD } : spr} fill={FACE_WHITE} />
        <motion.path
          animate={wink ? { d: eyeBWink, scaleX: [1, 1, 1, 0.32, 1] } : { d: eyeBRest, scaleX: 1 }}
          transition={wink ? { duration: 0.8, times: [0, 0.25, 0.55, 0.82, 1], ease: "easeInOut" } : (gone ? { duration: 0.42, ease: [0.22, 1, 0.36, 1] } : spr)}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          fill={FACE_WHITE} />
        <motion.path
          animate={{ d: mouth, stroke: isCaret ? PURPLE : FACE_WHITE, opacity: erasing ? 0 : (isCaret ? [0.25, 1, 0.25] : 1) }}
          transition={{ d: spr, stroke: { duration: 0.7 }, opacity: isCaret && !erasing ? { duration: 1.4, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 } }}
          strokeWidth={3.1} strokeLinecap="round" fill="none" />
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

// RSVP reader — one word (or short phrase) at a time, in the same optical centre,
// each fading in smoothly. Derives the index from elapsed time (idempotent), and
// holds on the final "lets begin".
function Rsvp({ t }: { t: number }) {
  let i = 0; for (let j = 0; j < RSVP_AT.length; j++) if (t >= RSVP_AT[j]) i = j;
  return (
    <motion.div className="absolute inset-0 flex items-center justify-center"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease: EASE }}>
      <AnimatePresence mode="wait">
        <motion.div key={i} className="font-sans font-light tracking-tight text-white text-center"
          initial={{ opacity: 0, y: 9, filter: "blur(7px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -9, filter: "blur(7px)" }} transition={{ duration: 0.42, ease: EASE }}
          style={{ fontSize: "clamp(2rem,5vw,3.4rem)" }}>
          {RSVP_WORDS[i]}
        </motion.div>
      </AnimatePresence>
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
  const totalMax = finaleStart + FT[FT.length - 1] + RSVP_AT[RSVP_AT.length - 1] + 3000;

  const [, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);

  // The scrub bar is a dev tool — only shown when Developer mode (Settings) is on.
  const [devMode, setDevModeState] = useState(getDevMode);
  useEffect(() => onDevModeChange(setDevModeState), []);

  // ONE virtual clock drives the whole intro; the scrub bar pauses / seeks it.
  useEffect(() => {
    CLOCK.max = totalMax;
    CLOCK.min = location.hash === "#finale" ? finaleStart : 0;
    CLOCK.t = CLOCK.min;
    CLOCK.playing = true; setPlaying(true);
    (window as unknown as { CLK: typeof CLOCK }).CLK = CLOCK; // DEV: inspect/seek from console
    let raf = 0; let prev = performance.now();
    const loop = () => {
      const now = performance.now();
      if (CLOCK.playing) CLOCK.t = Math.min(CLOCK.max, CLOCK.t + (now - prev));
      prev = now;
      setFrame(f => (f + 1) % 1_000_000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const t = CLOCK.t;
  let step = 0; for (let i = 0; i < STEPS.length; i++) if (t >= at[i]) step = i;
  const atFinale = step >= last;
  const finaleT = t - finaleStart;

  const seek = (v: number) => { CLOCK.t = Math.max(0, Math.min(CLOCK.max, v)); CLOCK.playing = false; setPlaying(false); };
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

      {/* the line stage — one fixed optical centre; lines cross-dissolve here. Stationary
          (the previous [0,6,0] float made the whole stage wobble vertically). */}
      <motion.div
        className="relative z-10 grid place-items-center px-8 text-center"
        style={{ minHeight: "clamp(3.5rem,8vw,6rem)" }}
        animate={{ y: 0 }}
        transition={{ duration: 0 }}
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
      </motion.div>

      {devMode && createPortal(<ScrubBar t={t} playing={playing} min={CLOCK.min} max={CLOCK.max} onSet={seek} onPlay={play} />, document.body)}
    </div>
  );
}
