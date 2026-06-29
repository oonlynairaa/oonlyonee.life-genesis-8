import { RSVP } from "@/components/RSVP";
import { ComingSoon } from "@/components/ComingSoon";
import { useHint } from "@/contexts/HintContext";

const DESCRIPTION =
  "Memory training module — sequences, patterns, and progressive recall exercises designed to extend your working memory capacity over time.";

export function ModuleB() {
  const hintOpen = useHint();
  return (
    <div className="min-h-full flex flex-col">
      {hintOpen ? <RSVP text={DESCRIPTION} /> : <ComingSoon description={DESCRIPTION} />}
    </div>
  );
}
