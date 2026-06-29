import { RSVP } from "@/components/RSVP";
import { ComingSoon } from "@/components/ComingSoon";
import { useHint } from "@/contexts/HintContext";

const DESCRIPTION =
  "Logic training module — deductive puzzles, pattern recognition, and inference chains that sharpen your reasoning and help you think more clearly under pressure.";

export function ModuleC() {
  const hintOpen = useHint();
  return (
    <div className="min-h-full flex flex-col">
      {hintOpen ? <RSVP text={DESCRIPTION} /> : <ComingSoon description={DESCRIPTION} />}
    </div>
  );
}
