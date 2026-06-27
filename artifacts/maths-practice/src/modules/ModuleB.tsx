// ═══════════════════════════════════════════════════════════════════════════
// MODULE: Memory  (placeholder — not yet implemented)
// Preloaded for testing; will be lazy-loaded in production.
// ═══════════════════════════════════════════════════════════════════════════

import { RSVP } from "@/components/RSVP";

const DESCRIPTION =
  "Train your working memory. Sequences, patterns, and recall exercises designed to sharpen short-term retention.";

export function ModuleB() {
  return (
    <div className="min-h-full flex flex-col items-center justify-center py-16 px-6 gap-8">
      <div className="flex flex-col items-center gap-2">
        <h2 className="text-3xl font-bold font-mono text-foreground/20 tracking-tight">Memory</h2>
        <span className="text-xs font-mono text-muted-foreground/40 uppercase tracking-widest">Coming soon</span>
      </div>
      <RSVP text={DESCRIPTION} wpm={200} className="w-full max-w-xs opacity-40" />
    </div>
  );
}
