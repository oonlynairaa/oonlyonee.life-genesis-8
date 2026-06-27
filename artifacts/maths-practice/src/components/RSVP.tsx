// ─── RSVP (Rapid Serial Visual Presentation) ─────────────────────────────────
// Displays text chunk-by-chunk at the WPM and chunk size set in RSVPContext.
// Used as a stylistic feature for instructions and module descriptions.

import { useState, useEffect } from "react";
import { Play, Pause, RotateCcw } from "lucide-react";
import { useRSVP } from "@/contexts/RSVPContext";

interface RSVPProps {
  text:      string;
  autoPlay?: boolean;
  className?: string;
}

export function RSVP({ text, autoPlay = true, className = "" }: RSVPProps) {
  const { enabled, wpm, chunkSize } = useRSVP();

  // Split into chunks of `chunkSize` words
  const allWords = text.trim().split(/\s+/);
  const chunks: string[] = [];
  for (let i = 0; i < allWords.length; i += chunkSize) {
    chunks.push(allWords.slice(i, i + chunkSize).join(" "));
  }

  // ms per chunk: keep WPM consistent regardless of chunk size
  const ms = Math.round((60_000 / wpm) * chunkSize);

  const [index,   setIndex]   = useState(0);
  const [playing, setPlaying] = useState(autoPlay);

  // Reset when text, wpm or chunkSize changes
  useEffect(() => { setIndex(0); setPlaying(autoPlay); }, [text, wpm, chunkSize, autoPlay]);

  useEffect(() => {
    if (!enabled || !playing || index >= chunks.length - 1) return;
    const id = setTimeout(() => {
      const next = index + 1;
      setIndex(next);
      if (next >= chunks.length - 1) setPlaying(false);
    }, ms);
    return () => clearTimeout(id);
  }, [enabled, playing, index, ms, chunks.length]);

  if (!enabled) return null;

  const restart = () => { setIndex(0); setPlaying(true); };
  const isDone  = !playing && index >= chunks.length - 1;

  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      {/* Chunk display */}
      <div className="h-8 flex items-center justify-center">
        <span className="text-lg font-mono font-semibold tracking-widest text-foreground/50 select-none">
          {chunks[index]}
        </span>
      </div>

      {/* Progress bar */}
      <div className="w-full max-w-xs bg-secondary rounded-full h-px">
        <div
          className="bg-primary/50 h-px rounded-full transition-all duration-100"
          style={{ width: `${((index + 1) / chunks.length) * 100}%` }}
        />
      </div>

      {/* Controls */}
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
