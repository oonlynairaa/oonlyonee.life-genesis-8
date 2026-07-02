// ─── Time Capsule ─────────────────────────────────────────────────────────────
// The time, top-left of the screen, in a floating capsule (same fashion as the
// markup capsule). Two displays, both minimal and unmistakably legible:
//   · digital — hh:mm:ss (units configurable). The day's progress toward
//     midnight shows as a FAINT FILL creeping across the capsule, or — the
//     EXPERIMENTAL style — the fill stays empty and a purple RIM grows around
//     the capsule until, at midnight, it is fully surrounded. CLICKING the
//     time slides out a pill beneath (same width as the clock) holding just
//     the time REMAINING and a crescent moon, plus a capsule on the right —
//     the date alone — standing the combined height of the pair.
//   · bars — one fixed-length track per unit (hh / mm / ss); each bar FILLS
//     toward midnight, the hour, the minute — day / hour / minute elapsed,
//     growing left-to-right, resetting as each rolls over. CLICKING the bars
//     slides out the until-midnight hint (below) and a CALENDAR capsule
//     (today's date, day, and the day's events from the Task List) standing
//     the exact combined height of the pair — or pin them permanently from
//     Settings → Time.
// Configured from Settings → Time.

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Moon } from "lucide-react";
import { getClockSettings, onClockSettingsChange } from "@/lib/clockSettings";
import { loadState as loadTasksState } from "@/modules/ModuleTasks";

const CAPSULE = "bg-background/85 backdrop-blur-2xl border border-white/[0.07] shadow-[0_4px_24px_rgba(0,0,0,0.4)]";

// today's agenda, read from the Task List store — a list's `date` is the day
// it is FOR (day lists, workouts), so today's lists ARE today's events
function CalendarCapsule({ now }: { now: Date }) {
  const [ev, setEv] = useState<{ pending: string[]; had: boolean }>({ pending: [], had: false });
  const dayKey = now.toDateString();
  useEffect(() => {
    const read = () => {
      try {
        const lists = loadTasksState().lists.filter(l => new Date(l.date).toDateString() === dayKey);
        setEv({
          pending: lists.flatMap(l => l.items.filter(i => !i.done).map(i => i.text)),
          had: lists.some(l => l.items.length > 0),
        });
      } catch { setEv({ pending: [], had: false }); }
    };
    read();
    window.addEventListener("petra-tasks-refresh", read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener("petra-tasks-refresh", read);
      window.removeEventListener("storage", read);
    };
  }, [dayKey]);
  const day = now.toLocaleString("en", { weekday: "short" }).toUpperCase();
  const date = `${now.toLocaleString("en", { month: "short" })} ${now.getDate()}`;
  const shown = ev.pending.slice(0, 3);
  return (
    <div className={`rounded-2xl px-3.5 py-2.5 flex flex-col min-w-[9.5rem] overflow-hidden ${CAPSULE}`}>
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-[10px] font-mono tracking-[0.18em] text-primary/90">{day}</span>
        <span className="text-[10px] font-mono tabular-nums text-foreground/85">{date}</span>
      </div>
      <div className="my-1.5 h-px bg-white/[0.07]" />
      {shown.length === 0 ? (
        <span className="text-[10px] font-mono text-muted-foreground/60">
          {ev.had ? "all clear" : "nothing scheduled"}
        </span>
      ) : (
        <div className="flex flex-col gap-1 overflow-hidden">
          {shown.map((t, i) => (
            <div key={i} className="flex items-center gap-1.5 min-w-0">
              <span className="w-1 h-1 rounded-full bg-primary/80 shrink-0" />
              <span className="text-[10px] font-mono text-foreground/80 truncate max-w-[8.5rem]">{t}</span>
            </div>
          ))}
          {ev.pending.length > 3 && (
            <span className="pl-2.5 text-[9px] font-mono text-muted-foreground/60">+{ev.pending.length - 3} more</span>
          )}
        </div>
      )}
    </div>
  );
}

export function TimeCapsule() {
  const [cfg, setCfg] = useState(getClockSettings);
  useEffect(() => onClockSettingsChange(setCfg), []);
  const [calOpen, setCalOpen] = useState(false);    // bars mode: calendar + hint slid out
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(iv);
  }, []);
  if (!cfg.show) return null;

  const h = now.getHours(), m = now.getMinutes(), s = now.getSeconds();
  const dayFrac = (h * 3600 + m * 60 + s) / 86400;
  const pad = (n: number) => String(n).padStart(2, "0");

  // how long until midnight, when everything resets — a persistent hint pill
  // in bars mode, a hover tooltip in digital mode
  const rem = 86400 - (h * 3600 + m * 60 + s);
  const remH = Math.floor(rem / 3600), remM = Math.floor((rem % 3600) / 60);
  const untilMidnight =
    remH > 0 ? `${remH}h ${remM}m until midnight` :
    remM > 0 ? `${remM}m until midnight` : "midnight — resetting";

  if (cfg.mode === "bars") {
    // a CLOCK, not a countdown: each row shows the CURRENT time (hh / mm / ss)
    // beside a fixed track that FILLS toward midnight / the hour / the minute
    const rows = [
      cfg.h && { key: "h", value: pad(h), frac: dayFrac },
      cfg.m && { key: "m", value: pad(m), frac: (m * 60 + s) / 3600 },
      cfg.s && { key: "s", value: pad(s), frac: s / 60 },
    ].filter(Boolean) as { key: string; value: string; frac: number }[];
    // the hint + calendar stay tucked away until the bars are CLICKED (or
    // pinned out permanently from Settings)
    const show = calOpen || cfg.pinned;
    return (
      <div className="max-md:hidden fixed top-5 left-5 z-40 flex items-stretch gap-2" aria-label="Time">
        {/* left column — bars + hint; the calendar stands their combined height */}
        <div className="flex flex-col gap-2">
          <button type="button" onClick={() => setCalOpen(o => !o)} aria-expanded={show}
            className={`rounded-2xl px-3.5 py-2.5 flex flex-1 flex-col justify-center gap-1.5 text-left ${CAPSULE}`}>
            {rows.map(r => (
              <div key={r.key} className="flex items-center gap-2">
                <span className="w-5 text-[10px] font-mono tabular-nums text-foreground/85">{r.value}</span>
                <div className="relative w-20 h-[3px] rounded-full bg-white/[0.08] overflow-hidden">
                  <div className="absolute top-0 bottom-0 left-0 rounded-full bg-primary/75"
                    style={{ width: `${Math.min(1, Math.max(0, r.frac)) * 100}%` }} />
                </div>
              </div>
            ))}
          </button>
          <AnimatePresence>
            {show && (
              <motion.div key="hint"
                initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className={`rounded-full px-2.5 py-1 text-[10px] font-mono text-muted-foreground whitespace-nowrap ${CAPSULE}`}>
                {untilMidnight}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <AnimatePresence>
          {show && (
            <motion.div key="cal" className="flex"
              initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.18, ease: "easeOut" }}>
              <CalendarCapsule now={now} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  const parts = [cfg.h && pad(h), cfg.m && pad(m), cfg.s && pad(s)].filter(v => v !== false) as string[];
  const show = calOpen || cfg.pinned;
  const day = now.toLocaleString("en", { weekday: "short" }).toUpperCase();
  const date = `${now.toLocaleString("en", { month: "short" })} ${now.getDate()}`;
  return (
    <div className="max-md:hidden fixed top-5 left-5 z-40 flex items-stretch gap-2" aria-label="Time">
      {/* left column — the clock pill defines the width; the midnight pill
          beneath stretches to match it exactly */}
      <div className="flex flex-col gap-2">
        <button type="button" onClick={() => setCalOpen(o => !o)} aria-expanded={show}
          className={`relative overflow-hidden rounded-full h-9 px-4 flex items-center ${CAPSULE}`}>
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
        </button>
        <AnimatePresence>
          {show && (
            <motion.div key="hint"
              initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className={`rounded-full px-3.5 py-1 flex items-center justify-between gap-2 text-[10px] font-mono text-muted-foreground ${CAPSULE}`}>
              <span className="tabular-nums">{remH > 0 ? `${remH}h ${remM}m` : `${remM}m`}</span>
              <Moon className="w-3 h-3 text-primary/80" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {/* the date alone, standing the combined height of clock + midnight pill */}
      <AnimatePresence>
        {show && (
          <motion.div key="date" className="flex"
            initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.18, ease: "easeOut" }}>
            <div className={`rounded-2xl px-3.5 flex flex-col items-center justify-center gap-0.5 ${CAPSULE}`}>
              <span className="text-[9px] font-mono tracking-[0.18em] text-primary/90">{day}</span>
              <span className="text-[10px] font-mono tabular-nums text-foreground/85">{date}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
