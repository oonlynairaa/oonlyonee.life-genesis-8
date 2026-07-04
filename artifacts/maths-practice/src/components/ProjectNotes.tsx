// ─── Project Notes ────────────────────────────────────────────────────────────
// A personal scratch-pad for the project owner's own comments — a floating icon in
// the bottom-right corner (mirroring the bottom-left Markup tool). Click to open a
// panel and jot reminders; everything is saved locally as you type. Seeded once with
// a standing reminder. Shown with developer mode, alongside the Markup tool.

import { useEffect, useRef, useState } from "react";
import { StickyNote } from "lucide-react";

const CAPSULE = "bg-background/85 backdrop-blur-2xl border border-white/[0.07] shadow-[0_4px_24px_rgba(0,0,0,0.4)]";
const KEY = "petra-project-notes";
const SEED = "Reminder: use icons for everything, and use tooltips to clarify features and elements.\n\n";

export function ProjectNotes() {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState(() => {
    try { const v = localStorage.getItem(KEY); return v === null ? SEED : v; } catch { return SEED; }
  });
  const taRef = useRef<HTMLTextAreaElement>(null);

  // persist on every change (saved locally, no explicit save needed)
  useEffect(() => { try { localStorage.setItem(KEY, notes); } catch { /* ignore */ } }, [notes]);
  // focus the pad when it opens
  useEffect(() => { if (open) taRef.current?.focus(); }, [open]);

  return (
    <div className="fixed bottom-6 right-6 z-[96] flex flex-col items-end gap-2">
      {open && (
        <div className={`w-72 rounded-2xl p-3 ${CAPSULE}`}>
          <div className="flex items-center justify-between mb-2 px-0.5">
            <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Notes</span>
            <span className="text-[10px] font-mono text-muted-foreground/45">saved locally</span>
          </div>
          <textarea
            ref={taRef}
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Your comments…"
            spellCheck={false}
            className="w-full h-44 resize-none bg-secondary/40 rounded-lg p-2.5 text-[11px] leading-relaxed font-mono text-foreground/90 outline-none placeholder-muted-foreground/40 focus:bg-secondary/60 transition-colors"
          />
        </div>
      )}
      <button
        onClick={() => setOpen(o => !o)}
        title="Notes — your comments (saved locally)"
        aria-label="Notes"
        aria-expanded={open}
        className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${CAPSULE} ${
          open ? "text-foreground" : "text-muted-foreground/70 hover:text-foreground"}`}
      >
        <StickyNote className="w-4 h-4" />
      </button>
    </div>
  );
}
