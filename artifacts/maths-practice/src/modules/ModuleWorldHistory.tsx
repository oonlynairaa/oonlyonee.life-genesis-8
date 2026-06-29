import { Globe } from "lucide-react";
import { RSVP } from "@/components/RSVP";
import { useHint } from "@/contexts/HintContext";

const DESCRIPTION =
  "World history module — timelines, events and context spanning ancient civilisations to the present day. Learn the full arc of human history, one era at a time.";

export function ModuleWorldHistory() {
  const hintOpen = useHint();
  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4 text-center px-6">
      <Globe className="w-12 h-12 text-muted-foreground/20" />
      {hintOpen && <RSVP text={DESCRIPTION} />}
    </div>
  );
}
