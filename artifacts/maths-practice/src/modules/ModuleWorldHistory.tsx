import { Globe } from "lucide-react";

export function ModuleWorldHistory() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4 text-center px-6">
      <Globe className="w-12 h-12 text-muted-foreground/30" />
      <h1 className="text-2xl font-bold text-foreground">History</h1>
      <p className="text-muted-foreground max-w-sm text-sm">
        World and country history — coming soon.
      </p>
    </div>
  );
}
