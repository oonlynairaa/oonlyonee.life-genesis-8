import { RSVP } from "@/components/RSVP";
import { useHint } from "@/contexts/HintContext";

const DESCRIPTION =
  "Logic training module — deductive puzzles, pattern recognition, and inference chains that sharpen your reasoning and help you think more clearly under pressure.";

export function ModuleC() {
  const hintOpen = useHint();
  return (
    <div className="min-h-full flex flex-col items-center justify-center py-16 px-6">
      {hintOpen && <RSVP text={DESCRIPTION} />}
    </div>
  );
}
