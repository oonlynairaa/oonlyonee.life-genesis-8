// ─── RSVP Component ───────────────────────────────────────────────────────────
//
// When introEnabled:
//   1. Fast typewriter  — full text typed in ~1.4 s
//   2. Reading hold     — text stays on screen; countdown bar depletes over
//                         `introDuration` seconds, then calls onDone()
//   3. Condense exit    — AnimatePresence plays scale+blur exit on the intro
//                         block, then cross-fades into…
//   4. RSVP flash       — classic word-chunk flash at the configured WPM
//
// When introEnabled = false: jumps straight to flash.

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, RotateCcw } from "lucide-react";
import { useRSVP, type PivotAlign } from "@/contexts/RSVPContext";

interface RSVPProps {
  text:       string;
  className?: string;
}

const TYPING_MS = 1400; // fast typewriter completes in this many ms
const TICK_MS   = 16;   // ~60 fps

// ─── Intro phase (typing → reading) ──────────────────────────────────────────

function IntroPhase({
  text,
  readDuration,
  onDone,
  autoAdvance,
}: {
  text:         string;
  readDuration: number;   // seconds
  onDone:       () => void;
  autoAdvance:  boolean;  // when false, the passage just stays (no countdown / no flash)
}) {
  const [sub,       setSub]       = useState<"typing" | "reading">("typing");
  const [charIndex, setCharIndex] = useState(0);
  const [cursor,    setCursor]    = useState(true);
  const [readMs,    setReadMs]    = useState(0);

  const readTotalMs = readDuration * 1000;

  // ── Typing ──
  useEffect(() => {
    if (sub !== "typing") return;
    const charsPerTick = text.length / (TYPING_MS / TICK_MS);
    const id = setInterval(() => {
      setCharIndex((i) => {
        const next = i + charsPerTick;
        if (next >= text.length) {
          clearInterval(id);
          setCharIndex(text.length);
          setSub("reading");
          return text.length;
        }
        return next;
      });
    }, TICK_MS);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sub, text]);

  // ── Cursor blink during typing ──
  useEffect(() => {
    if (sub !== "typing") return;
    const id = setInterval(() => setCursor((c) => !c), 500);
    return () => clearInterval(id);
  }, [sub]);

  // ── Countdown during reading (only when a flash follows) ──
  useEffect(() => {
    if (sub !== "reading" || !autoAdvance) return;
    const id = setInterval(() => {
      setReadMs((ms) => {
        const next = ms + TICK_MS;
        if (next >= readTotalMs) {
          clearInterval(id);
          setTimeout(onDone, 0); // defer to avoid setState-in-render warning
          return readTotalMs;
        }
        return next;
      });
    }, TICK_MS);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sub, readTotalMs]);

  const visibleText  = text.slice(0, Math.floor(charIndex));
  const readProgress = readMs / readTotalMs;
  const secondsLeft  = Math.ceil((readTotalMs - readMs) / 1000);

  return (
    <div className="flex flex-col gap-3">
      {/* Typed text */}
      <p className="text-sm text-foreground/60 leading-relaxed font-mono whitespace-pre-wrap break-words">
        {visibleText}
        {sub === "typing" && (
          <span
            className={`
              inline-block w-[2px] h-[0.9em] bg-primary/60 ml-[1px] align-middle
              transition-opacity duration-75
              ${cursor ? "opacity-100" : "opacity-0"}
            `}
          />
        )}
      </p>

      {/* Countdown bar — only when a flash follows the passage */}
      <AnimatePresence>
        {sub === "reading" && autoAdvance && (
          <motion.div
            key="bar"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col gap-1"
          >
            <div className="w-full bg-secondary rounded-full h-px overflow-hidden">
              <div
                className="bg-primary/50 h-px rounded-full"
                style={{
                  width:      `${(1 - readProgress) * 100}%`,
                  transition: `width ${TICK_MS}ms linear`,
                }}
              />
            </div>
            <span className="text-[10px] font-mono tabular-nums text-muted-foreground/35 self-end">
              {secondsLeft}s
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Pivot word ──────────────────────────────────────────────────────────────
// Renders a chunk with one stationary, primary-coloured pivot character so the
// word does not visually shift between flashes. Punctuation is rendered fainter
// and is excluded from the pivot/size calculation.

const isLetter = (ch: string) => /[\p{L}\p{N}]/u.test(ch);

function renderPart(arr: string[], keyOffset: number) {
  return arr.map((c, i) =>
    isLetter(c)
      ? <span key={keyOffset + i}>{c}</span>
      : <span key={keyOffset + i} className="text-foreground/25">{c}</span>
  );
}

function PivotWord({ word, align }: { word: string; align: PivotAlign }) {
  const chars = Array.from(word);
  // Letter indices only — punctuation never contributes to the pivot/size math.
  const letterIdx = chars.map((c, i) => (isLetter(c) ? i : -1)).filter((i) => i >= 0);

  if (letterIdx.length === 0) {
    return <span className="text-foreground/25 font-mono text-lg font-semibold tracking-widest">{word}</span>;
  }

  const pivotPos =
    align === "left"
      ? letterIdx[0]                                      // first letter
      : letterIdx[Math.floor((letterIdx.length - 1) / 2)]; // middle-most letter

  const before = chars.slice(0, pivotPos);
  const pivot  = chars[pivotPos];
  const after  = chars.slice(pivotPos + 1);

  const base = "font-mono text-lg font-semibold tracking-widest text-foreground/55 select-none whitespace-pre";

  if (align === "left") {
    // First (coloured) letter anchored at a fixed left position; word flows right.
    return (
      <div className="w-full flex justify-start pl-[18%]">
        <span className={base}>
          {renderPart(before, 0)}
          <span className="text-primary">{pivot}</span>
          {renderPart(after, 1000)}
        </span>
      </div>
    );
  }

  // Centre: classic ORP — the pivot stays pinned to the exact centre, the two
  // sides balance around it, so the coloured character never moves.
  return (
    <div className={`w-full flex items-baseline justify-center ${base}`}>
      <span className="flex-1 text-right">{renderPart(before, 0)}</span>
      <span className="text-primary px-px">{pivot}</span>
      <span className="flex-1 text-left">{renderPart(after, 1000)}</span>
    </div>
  );
}

// ─── Flash phase ──────────────────────────────────────────────────────────────

function FlashPhase({ text }: { text: string }) {
  const { wpm, chunkSize, pivotAlign } = useRSVP();

  const allWords = text.trim().split(/\s+/);
  const chunks: string[] = [];
  for (let i = 0; i < allWords.length; i += chunkSize) {
    chunks.push(allWords.slice(i, i + chunkSize).join(" "));
  }
  const ms = Math.round((60_000 / wpm) * chunkSize);

  const [index,   setIndex]   = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => { setIndex(0); setPlaying(true); }, [text, wpm, chunkSize]);

  useEffect(() => {
    if (!playing || index >= chunks.length - 1) return;
    const id = setTimeout(() => {
      const next = index + 1;
      setIndex(next);
      if (next >= chunks.length - 1) setPlaying(false);
    }, ms);
    return () => clearTimeout(id);
  }, [playing, index, ms, chunks.length]);

  const isDone  = !playing && index >= chunks.length - 1;
  const restart = () => { setIndex(0); setPlaying(true); };

  return (
    <div className="flex flex-col items-center gap-2 w-full">
      <div className="h-8 w-full max-w-md flex items-center">
        <PivotWord word={chunks[index] ?? ""} align={pivotAlign} />
      </div>

      <div className="w-full max-w-xs bg-secondary rounded-full h-px">
        <div
          className="bg-primary/50 h-px rounded-full transition-all duration-100"
          style={{ width: `${((index + 1) / chunks.length) * 100}%` }}
        />
      </div>

      <div className="flex gap-3 items-center text-muted-foreground">
        <button onClick={restart} className="hover:text-foreground transition-colors" aria-label="Restart">
          <RotateCcw className="w-3 h-3" />
        </button>
        <button
          onClick={() => isDone ? restart() : setPlaying((p) => !p)}
          className="hover:text-foreground transition-colors"
          aria-label={playing ? "Pause" : "Play"}
        >
          {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
        </button>
        <span className="text-[10px] font-mono tabular-nums">
          {index + 1}/{chunks.length}
        </span>
      </div>
    </div>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────

export function RSVP({ text, className }: RSVPProps) {
  const { enabled, introEnabled, flashEnabled, introDuration } = useRSVP();

  // intro on  → show the passage first (then flash, only if flash is on)
  // intro off → flash only (the context guarantees flash is on in that case)
  const [stage, setStage] = useState<"intro" | "flash">(
    introEnabled ? "intro" : "flash"
  );

  useEffect(() => {
    setStage(introEnabled ? "intro" : "flash");
  }, [text, introEnabled, flashEnabled, introDuration]);

  if (!enabled) return null;

  return (
    <div className={className}>
      <AnimatePresence mode="wait">

        {stage === "intro" && (
          <motion.div
            key="intro"
            // condense exit: text shrinks to a point and blurs away
            exit={{
              scale:  0.1,
              opacity: 0,
              filter: "blur(12px)",
              y: 8,
            }}
            transition={{ duration: 0.5, ease: "easeIn" }}
          >
            <IntroPhase
              text={text}
              readDuration={introDuration}
              autoAdvance={flashEnabled}
              onDone={() => setStage("flash")}
            />
          </motion.div>
        )}

        {stage === "flash" && (
          <motion.div
            key="flash"
            // expand-in from the condensed point
            initial={{ opacity: 0, scale: 1.6, filter: "blur(6px)" }}
            animate={{ opacity: 1, scale: 1,   filter: "blur(0px)" }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            <FlashPhase text={text} />
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
