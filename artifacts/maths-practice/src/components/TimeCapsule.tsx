// ─── Time Capsule ─────────────────────────────────────────────────────────────
// The time, top-left of the screen, in a floating capsule (same fashion as the
// markup capsule). Two displays, both minimal and unmistakably legible:
//   · digital — hh:mm:ss (units configurable). The day's progress toward
//     midnight shows as a FAINT FILL creeping across the capsule, or — the
//     EXPERIMENTAL style — the fill stays empty and a purple RIM grows around
//     the capsule until, at midnight, it is fully surrounded.
//   · bars — one fixed-length track per unit (hh / mm / ss); each bar holds
//     the time REMAINING (day / hour / minute), shrinking INWARDS toward its
//     centre as midnight, the hour, the minute approach. Resets past midnight.
// Configured from Settings → Time.

import { useEffect, useState } from "react";
import { getClockSettings, onClockSettingsChange } from "@/lib/clockSettings";

const CAPSULE = "bg-background/85 backdrop-blur-2xl border border-white/[0.07] shadow-[0_4px_24px_rgba(0,0,0,0.4)]";

export function TimeCapsule() {
  const [cfg, setCfg] = useState(getClockSettings);
  useEffect(() => onClockSettingsChange(setCfg), []);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(iv);
  }, []);
  if (!cfg.show) return null;

  const h = now.getHours(), m = now.getMinutes(), s = now.getSeconds();
  const dayFrac = (h * 3600 + m * 60 + s) / 86400;
  const pad = (n: number) => String(n).padStart(2, "0");

  if (cfg.mode === "bars") {
    // a CLOCK, not a countdown: each row shows the CURRENT time (hh / mm / ss)
    // beside a fixed track whose fill reduces right-to-left toward midnight
    // (day remaining / hour remaining / minute remaining)
    const rows = [
      cfg.h && { key: "h", value: pad(h), frac: 1 - dayFrac },
      cfg.m && { key: "m", value: pad(m), frac: 1 - (m * 60 + s) / 3600 },
      cfg.s && { key: "s", value: pad(s), frac: 1 - s / 60 },
    ].filter(Boolean) as { key: string; value: string; frac: number }[];
    return (
      <div className={`pointer-events-none max-md:hidden fixed top-5 left-5 z-40 rounded-2xl px-3.5 py-2.5 flex flex-col gap-1.5 ${CAPSULE}`} aria-label="Time">
        {rows.map(r => (
          <div key={r.key} className="flex items-center gap-2">
            <span className="w-5 text-[10px] font-mono tabular-nums text-foreground/85">{r.value}</span>
            <div className="relative w-20 h-[3px] rounded-full bg-white/[0.08] overflow-hidden">
              <div className="absolute top-0 bottom-0 left-0 rounded-full bg-primary/75"
                style={{ width: `${Math.max(0, r.frac) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const parts = [cfg.h && pad(h), cfg.m && pad(m), cfg.s && pad(s)].filter(v => v !== false) as string[];
  return (
    <div className={`pointer-events-none max-md:hidden fixed top-5 left-5 z-40 overflow-hidden rounded-full h-9 px-4 flex items-center ${CAPSULE}`} aria-label="Time">
      {cfg.progress === "fill" ? (
        // the day, quietly filling toward midnight
        <div className="absolute inset-y-0 left-0 bg-primary/[0.13]" style={{ width: `${dayFrac * 100}%` }} />
      ) : (
        // EXPERIMENTAL — the rim alone grows until the capsule is surrounded
        <svg className="absolute inset-0 h-full w-full" aria-hidden>
          {dayFrac > 0 && (
            <rect x="1.5%" y="8%" width="97%" height="84%" rx="14"
              pathLength={100} strokeDasharray={`${dayFrac * 100} 100`}
              stroke="hsl(262 80% 64% / 0.75)" strokeWidth={1.6} fill="none" strokeLinecap="round" />
          )}
        </svg>
      )}
      <span className="relative font-mono text-xs tabular-nums tracking-[0.12em] text-foreground/90">
        {parts.join(":")}
      </span>
    </div>
  );
}
