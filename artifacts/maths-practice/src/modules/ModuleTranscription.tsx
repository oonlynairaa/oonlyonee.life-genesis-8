import { Mic, ShieldCheck, Languages, BarChart2 } from "lucide-react";
import { RSVP } from "@/components/RSVP";
import { ComingSoon } from "@/components/ComingSoon";
import { useHint } from "@/contexts/HintContext";

const DESCRIPTION =
  "Always-on voice transcription that maps your most-spoken words and phrases privately — so you can see your real vocabulary, fill its gaps, and eventually speak new languages with the words you already use every day.";

const FEATURES = [
  {
    Icon: Mic,
    title: "Ambient listening",
    body: "Transcribes speech in the background only when you grant microphone access. You can pause or revoke at any time.",
  },
  {
    Icon: BarChart2,
    title: "Phrase frequency map",
    body: "Ranks your most-used words and phrases over time so you can see exactly how you actually speak, not how you think you speak.",
  },
  {
    Icon: Languages,
    title: "Language crossover",
    body: "Once your phrase patterns are known, the module maps them to equivalents in a target language — learning through your own natural speech.",
  },
  {
    Icon: ShieldCheck,
    title: "Privacy first",
    body: "Nothing is sent to a server without explicit consent. All processing starts locally. You own your data and can delete it at any time.",
  },
];

export function ModuleTranscription() {
  const hintOpen = useHint();
  if (hintOpen) return <RSVP text={DESCRIPTION} />;

  return (
    <div className="min-h-full flex flex-col py-10 px-8 gap-8 max-w-2xl mx-auto w-full">

      <ComingSoon description={DESCRIPTION} />

      {/* Feature preview cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {FEATURES.map(({ Icon, title, body }) => (
          <div
            key={title}
            className="flex flex-col gap-3 rounded-2xl border border-border bg-secondary/20 p-4 opacity-40"
          >
            <div className="flex items-center gap-2">
              <Icon className="w-4 h-4 text-primary/40 flex-shrink-0" />
              <span className="text-xs font-semibold font-mono text-foreground/40 uppercase tracking-widest">
                {title}
              </span>
            </div>
            <p className="font-sans text-xs text-muted-foreground/50 leading-relaxed">{body}</p>
          </div>
        ))}
      </div>

      <div className="flex items-start gap-3 bg-primary/5 border border-primary/15 rounded-2xl px-4 py-3 opacity-50">
        <ShieldCheck className="w-4 h-4 text-primary/40 flex-shrink-0 mt-0.5" />
        <p className="font-sans text-xs text-muted-foreground/50 leading-relaxed">
          Microphone access will only be requested when you explicitly enable listening. You can stop, pause, or delete all stored data at any time.
        </p>
      </div>
    </div>
  );
}
