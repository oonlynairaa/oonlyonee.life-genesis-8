import { RSVP } from "@/components/RSVP";
import { useHint } from "@/contexts/HintContext";

const DESCRIPTION =
  "Patch notes — a changelog of everything that has been added, improved or fixed. Track what is live now and what is coming next across all modules.";

export function ModuleNews() {
  const hintOpen = useHint();
  return (
    <div className="min-h-full flex flex-col items-center justify-center py-16 px-6">
      {hintOpen && <RSVP text={DESCRIPTION} />}
    </div>
  );
}
