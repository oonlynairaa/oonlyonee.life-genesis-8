import { RSVP } from "@/components/RSVP";
import { useHint } from "@/contexts/HintContext";

const DESCRIPTION =
  "Memory training module — sequences, patterns, and progressive recall exercises designed to extend your working memory capacity over time.";

export function ModuleB() {
  const hintOpen = useHint();
  return (
    <div className="min-h-full flex flex-col items-center justify-center py-16 px-6">
      {hintOpen && <RSVP text={DESCRIPTION} />}
    </div>
  );
}
