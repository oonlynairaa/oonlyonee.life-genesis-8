import { RSVP } from "@/components/RSVP";

const DESCRIPTION =
  "Explore the world through maps, capitals, flags, and physical features. Build a mental atlas one region at a time.";

export function ModuleGeo() {
  return (
    <div className="min-h-full flex flex-col items-center justify-center py-16 px-6 gap-8">
      <div className="flex flex-col items-center gap-2">
        <h2 className="text-3xl font-bold font-mono text-foreground/20 tracking-tight">Geography</h2>
        <span className="text-xs font-mono text-muted-foreground/40 uppercase tracking-widest">Coming soon</span>
      </div>
      <RSVP text={DESCRIPTION} className="w-full max-w-xs opacity-40" />
    </div>
  );
}
