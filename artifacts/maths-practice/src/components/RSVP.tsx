// ─── RSVP (Rapid Serial Visual Presentation) ─────────────────────────────────
// Displays a string of text word-by-word at a configurable WPM rate.
// Used as a stylistic feature for instructions and module descriptions.

import { useState, useEffect } from "react";
import { Play, Pause, RotateCcw } from "lucide-react";

interface RSVPProps {
  text: string;
  wpm?: number;
  autoPlay?: boolean;
  className?: string;
}

export function RSVP({ text, wpm = 220, autoPlay = true, className = "" }: RSVPProps) {
  const words = text.trim().split(/\s+/);
  const ms = Math.round(60_000 / wpm);

  const [index,   setIndex]   = useState(0);
  const [playing, setPlaying] = useState(autoPlay);

  // Each word triggers the next via setTimeout so we can cleanly stop at the end
  useEffect(() => {
    if (!playing || index >= words.length - 1) return;
    const id = setTimeout(() => {
      const next = index + 1;
      setIndex(next);
      if (next >= words.length - 1) setPlaying(false);
    }, ms);
    return () => clearTimeout(id);
  }, [playing, index, ms, words.length]);

  const restart = () => { setIndex(0); setPlaying(true); };
  const isDone  = !playing && index >= words.length - 1;

  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      {/* Word display */}
      <div className="h-8 flex items-center justify-center">
        <span className="text-lg font-mono font-semibold tracking-widest text-foreground/50 select-none">
          {words[index]}
        </span>
      </div>

      {/* Progress bar */}
      <div className="w-full max-w-xs bg-secondary rounded-full h-px">
        <div
          className="bg-primary/50 h-px rounded-full transition-all duration-100"
          style={{ width: `${((index + 1) / words.length) * 100}%` }}
        />
      </div>

      {/* Controls */}
      <div className="flex gap-3 items-center text-muted-foreground">
        <button
          onClick={restart}
          className="hover:text-foreground transition-colors"
          aria-label="Restart"
        >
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
          {index + 1}/{words.length}
        </span>
      </div>
    </div>
  );
}
