// ─── RSVP Component ───────────────────────────────────────────────────────────
//
// Phase 1 — Typewriter:
//   Full text types out character-by-character over `introDuration` seconds.
//   A bar timer counts down. When it hits zero, transitions to Phase 2.
//
// Phase 2 — Flash:
//   Classic RSVP word-chunk-by-chunk display at the configured WPM.
//
// Both phases are skippable via settings.

import { useState, useEffect } from "react";
import { Play, Pause, RotateCcw } from "lucide-react";
import { useRSVP } from "@/contexts/RSVPContext";

interface RSVPProps {
  text:      string;
  autoPlay?: boolean;
  className?: string;
}

const TICK_MS = 50; // interval resolution

// ─── Phase 1: Typewriter ──────────────────────────────────────────────────────

function TypingPhase({
  text,
  duration,
  onDone,
  className,
}: {
  text: string;
  duration: number;
  onDone: () => void;
  className?: string;
}) {
  const [elapsed,   setElapsed]   = useState(0);   // ms
  const [charIndex, setCharIndex] = useState(0);
  const [cursor,    setCursor]    = useState(true);

  const totalMs = duration * 1000;

  // Main typing + countdown interval
  useEffect(() => {
    const id = setInterval(() => {
      setElapsed((e) => {
        const next = Math.min(e + TICK_MS, totalMs);
        const progress = next / totalMs;
        setCharIndex(Math.floor(progress * text.length));
        if (next >= totalMs) {
          clearInterval(id);
          setTimeout(onDone, 300); // brief pause before switching
        }
        return next;
      });
    }, TICK_MS);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, totalMs]);

  // Cursor blink
  useEffect(() => {
    const id = setInterval(() => setCursor((c) => !c), 500);
    return () => clearInterval(id);
  }, []);

  const progress    = elapsed / totalMs;
  const visibleText = text.slice(0, charIndex);
  const secondsLeft = Math.ceil((totalMs - elapsed) / 1000);

  return (
    <div className={`flex flex-col gap-3 ${className ?? ""}`}>
      {/* Typed text */}
      <p className="text-sm text-foreground/55 leading-relaxed font-mono whitespace-pre-wrap break-words">
        {visibleText}
        <span
          className={`
            inline-block w-[2px] h-[0.9em] bg-primary/60 ml-[1px] align-middle
            transition-opacity duration-75
            ${cursor ? "opacity-100" : "opacity-0"}
          `}
        />
      </p>

      {/* Countdown bar */}
      <div className="w-full bg-secondary rounded-full h-px overflow-hidden">
        <div
          className="bg-primary/50 h-px rounded-full"
          style={{
            width:      `${(1 - progress) * 100}%`,
            transition: `width ${TICK_MS}ms linear`,
          }}
        />
      </div>

      {/* Timer label */}
      <span className="text-[10px] font-mono tabular-nums text-muted-foreground/35 self-end">
        {secondsLeft}s
      </span>
    </div>
  );
}

// ─── Phase 2: Flash ───────────────────────────────────────────────────────────

function FlashPhase({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const { wpm, chunkSize } = useRSVP();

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
    <div className={`flex flex-col items-center gap-2 ${className ?? ""}`}>
      <div className="h-8 flex items-center justify-center">
        <span className="text-lg font-mono font-semibold tracking-widest text-foreground/50 select-none">
          {chunks[index]}
        </span>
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

// ─── Exported component ───────────────────────────────────────────────────────

export function RSVP({ text, className }: RSVPProps) {
  const { enabled, introEnabled, introDuration } = useRSVP();

  const [phase, setPhase] = useState<"typing" | "flash">(
    introEnabled ? "typing" : "flash"
  );

  // Reset whenever key config changes
  useEffect(() => {
    setPhase(introEnabled ? "typing" : "flash");
  }, [text, introEnabled, introDuration]);

  if (!enabled) return null;

  if (phase === "typing" && introEnabled) {
    return (
      <TypingPhase
        text={text}
        duration={introDuration}
        onDone={() => setPhase("flash")}
        className={className}
      />
    );
  }

  return <FlashPhase text={text} className={className} />;
}
