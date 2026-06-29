import { RSVP } from "@/components/RSVP";
import { ComingSoon } from "@/components/ComingSoon";
import { useHint } from "@/contexts/HintContext";

const DESCRIPTION =
  "World history module — timelines, events and context spanning ancient civilisations to the present day. Learn the full arc of human history, one era at a time.";

export function ModuleWorldHistory() {
  const hintOpen = useHint();
  return (
    <div className="min-h-full flex flex-col">
      {hintOpen ? <RSVP text={DESCRIPTION} /> : <ComingSoon description={DESCRIPTION} />}
    </div>
  );
}
