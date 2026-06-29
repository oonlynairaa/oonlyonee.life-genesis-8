import { RSVP } from "@/components/RSVP";
import { ComingSoon } from "@/components/ComingSoon";
import { useHint } from "@/contexts/HintContext";

const DESCRIPTION =
  "Politics module — systems of government, parties, elections, and policy analysis. Build critical thinking about how decisions get made and who makes them.";

export function ModulePolitics() {
  const hintOpen = useHint();
  return (
    <div className="min-h-full flex flex-col">
      {hintOpen ? <RSVP text={DESCRIPTION} /> : <ComingSoon description={DESCRIPTION} />}
    </div>
  );
}
