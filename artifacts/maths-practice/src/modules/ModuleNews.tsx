import { RSVP } from "@/components/RSVP";
import { ComingSoon } from "@/components/ComingSoon";
import { useHint } from "@/contexts/HintContext";

const DESCRIPTION =
  "Patch notes — a changelog of everything that has been added, improved or fixed. Track what is live now and what is coming next across all modules.";

export function ModuleNews() {
  const hintOpen = useHint();
  return (
    <div className="min-h-full flex flex-col">
      {hintOpen ? <RSVP text={DESCRIPTION} /> : <ComingSoon description={DESCRIPTION} />}
    </div>
  );
}
