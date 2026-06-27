import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Hash, BrainCircuit, Lightbulb } from "lucide-react";

// ─── Module Registry ──────────────────────────────────────────────────────────
// All three modules are eagerly imported for testing.
// In production, ModuleB and ModuleC should be swapped for React.lazy() imports
// so they are only fetched when the user selects them.

import { MathsPractice } from "@/modules/Maths";
import { ModuleB }       from "@/modules/ModuleB";
import { ModuleC }       from "@/modules/ModuleC";

type ModuleId = "maths" | "memory" | "logic";

const MODULES: {
  id: ModuleId;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  Component: React.ComponentType;
}[] = [
  { id: "maths",  label: "Maths",  Icon: Hash,        Component: MathsPractice },
  { id: "memory", label: "Memory", Icon: BrainCircuit, Component: ModuleB },
  { id: "logic",  label: "Logic",  Icon: Lightbulb,    Component: ModuleC },
];

// ─── App Shell ────────────────────────────────────────────────────────────────

const queryClient = new QueryClient();

export default function App() {
  const [activeId, setActiveId] = useState<ModuleId>("maths");
  const active = MODULES.find((m) => m.id === activeId)!;

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="flex h-[100dvh] bg-background overflow-hidden">

          {/* ── Sidebar ── */}
          <nav
            className="w-[72px] flex-shrink-0 flex flex-col items-center pt-6 pb-4 gap-1 border-r border-border bg-secondary/20"
            aria-label="Module navigation"
          >
            {MODULES.map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => setActiveId(id)}
                data-testid={`nav-${id}`}
                title={label}
                className={`
                  w-12 h-14 rounded-xl flex flex-col items-center justify-center gap-1
                  transition-all duration-200 text-center
                  ${activeId === id
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }
                `}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[9px] font-semibold tracking-wide leading-none">
                  {label}
                </span>
              </button>
            ))}
          </nav>

          {/* ── Active module ── */}
          <main className="flex-1 overflow-y-auto">
            <active.Component />
          </main>

        </div>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
