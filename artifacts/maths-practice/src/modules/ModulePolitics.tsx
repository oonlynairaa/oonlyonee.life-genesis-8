import { RSVP } from "@/components/RSVP";
import { useHint } from "@/contexts/HintContext";

const DESCRIPTION =
  "Politics module — systems of government, parties, elections, and policy analysis. Build critical thinking about how decisions get made and who makes them.";

export function ModulePolitics() {
  const hintOpen = useHint();
  return (
    <div className="min-h-full flex flex-col items-center justify-center py-16 px-6">
      {hintOpen && <RSVP text={DESCRIPTION} />}
    </div>
  );
}
