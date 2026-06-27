import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { MathsPractice } from "@/modules/Maths";

// ─── App Shell ────────────────────────────────────────────────────────────────
// Wires up global providers and mounts the active module.
// To add more modules, import them here and add routes/tabs as needed.

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <MathsPractice />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
