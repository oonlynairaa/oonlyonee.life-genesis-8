// ═══════════════════════════════════════════════════════════════════════════
// MODULE: Intro — "One & Lonely", a held-breath letter
// A cinematic, one-line-at-a-time title sequence. Two typographic voices (a
// whisper-thin sans = spoken, a tracked mono = the typed hand); lines rise out
// of a fixed horizon rule; a subliminal purple vignette breathes. Purple is
// spent on exactly two words — "lonely" (the ache) and "chosen" (held to the
// end). It never restarts on its own; reopening the module replays it.
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

const EASE = [0.16, 1, 0.3, 1] as const;
const OUT  = [0.4, 0, 1, 1] as const;
const PURPLE = "hsl(262 72% 64%)";

type Kind = "heroChar" | "monoType" | "sansItalic" | "sansBig" | "monoBlock" | "finale";
interface Step { text: string; kind: Kind; enter: number; hold: number; }

// step 0 is the cold open (horizon only); 1..8 are the lines.
const STEPS: Step[] = [
  { text: "",                                     kind: "monoBlock",  enter: 1400, hold: 700  },
  { text: "what will you do with oonlyonee.life", kind: "heroChar",   enter: 1200, hold: 2000 },
  { text: "by oonlynairaa",                       kind: "monoType",   enter: 800,  hold: 1100 },
  { text: "the one and lonely",                   kind: "sansItalic", enter: 1000, hold: 2400 },
  { text: "if you don't know…",                   kind: "monoType",   enter: 1000, hold: 1000 },
  { text: "you get to know me",                   kind: "sansBig",    enter: 1100, hold: 2100 },
  { text: "it's a pleasure",                      kind: "monoBlock",  enter: 800,  hold: 1200 },
  { text: "it's a privilege",                     kind: "monoBlock",  enter: 800,  hold: 1400 },
  { text: "with love — the chosen one",           kind: "finale",     enter: 1400, hold: 0    },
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

// ── the sign-off, with the "love" press + held "chosen" heartbeat ──
function Finale() {
  return (
    <div className="font-sans font-light tracking-tight leading-[1.12] text-[clamp(1.6rem,4vw,2.9rem)] flex flex-col items-center gap-2">
      <div className="flex items-baseline justify-center gap-[0.35em]">
        <div className="overflow-hidden">
          <motion.span className="inline-block text-white/95" initial={{ y: "115%", opacity: 0 }} animate={{ y: "0%", opacity: 1 }} transition={{ type: "spring", stiffness: 120, damping: 20 }}>with</motion.span>
        </div>
        <motion.span className="inline-block text-white/95" initial={{ y: -56, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.35, type: "spring", stiffness: 300, damping: 14, mass: 1.4 }}>love</motion.span>
        <motion.span className="inline-block text-white/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55, duration: 0.4 }}>—</motion.span>
      </div>
      <motion.div className="italic flex justify-center gap-[0.3em]" initial="h" animate="v" variants={{ v: { transition: { delayChildren: 0.95, staggerChildren: 0.12 } } }}>
        {["the", "chosen", "one"].map((w, i) => (
          <motion.span key={i} className="inline-block text-white/90" variants={{ h: { opacity: 0, y: 8 }, v: { opacity: 1, y: 0 } }} transition={{ duration: 0.5, ease: EASE }}>
            {w === "chosen" ? <PurpleWord delay={1.7} pop>chosen</PurpleWord> : w}
          </motion.span>
        ))}
      </motion.div>
      <motion.div className="mt-2 h-px w-[7ch] rounded-full" style={{ background: PURPLE }} animate={{ opacity: [0, 0.28, 0] }} transition={{ delay: 3.4, duration: 0.9, repeat: Infinity, repeatDelay: 6 }} />
    </div>
  );
}

function LineContent({ step }: { step: Step }) {
  switch (step.kind) {
    case "heroChar":   return <HeroChars text={step.text} />;
    case "monoType":   return <MonoType text={step.text} />;
    case "sansBig":    return <HeroChars text={step.text} big />;
    case "sansItalic": return (
      <BlockRise stiffness={120} damping={24} className="font-sans font-light italic text-[clamp(1.15rem,2.6vw,1.8rem)] text-white/72">
        the one and <PurpleWord delay={1.15}>lonely</PurpleWord>
      </BlockRise>
    );
    case "finale":     return <Finale />;
    default:           return (
      <BlockRise className="font-mono uppercase text-[clamp(0.7rem,1.15vw,0.9rem)] tracking-[0.32em] text-white/55">{step.text}</BlockRise>
    );
  }
}

export function ModuleIntro() {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const last = STEPS.length - 1;

  // Derive the current step from ELAPSED wall-clock each frame. This is idempotent
  // (the step is a pure function of time) so it can never fast-forward, even if the
  // effect runs twice (StrictMode) or the component remounts.
  useEffect(() => {
    const start = performance.now();
    const at: number[] = [0];
    let acc = 0;
    for (let i = 1; i < STEPS.length; i++) { acc += STEPS[i - 1].enter + STEPS[i - 1].hold; at[i] = acc; }
    let raf = 0;
    const tick = () => {
      const t = performance.now() - start;
      let s = 0;
      for (let i = 0; i < STEPS.length; i++) if (t >= at[i]) s = i;
      setStep(prev => (prev === s ? prev : s));
      if (s < STEPS.length - 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const atFinale = step >= last;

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

      {/* the line stage — one fixed optical centre; lines cross-dissolve here */}
      <motion.div
        className="relative z-10 grid place-items-center px-8 text-center"
        style={{ minHeight: "clamp(3.5rem,8vw,6rem)" }}
        animate={atFinale ? { y: [0, 6, 0] } : { y: 0 }}
        transition={atFinale ? { duration: 9, repeat: Infinity, ease: "easeInOut", delay: 3.5 } : { duration: 0 }}
      >
        <AnimatePresence>
          {step > 0 && (
            <motion.div
              key={step}
              className="col-start-1 row-start-1"
              exit={{ y: -8, opacity: 0, filter: "blur(6px)" }}
              transition={{ duration: 0.55, ease: OUT }}
            >
              <LineContent step={STEPS[step]} />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
