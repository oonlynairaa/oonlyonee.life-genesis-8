// ─── World ────────────────────────────────────────────────────────────────────
// One module that IS the world: a rotating tessellated globe plus subcategory
// tabs that swap in what used to be separate modules — Navigate (geography),
// News, Politics, Language (voice/transcription) and World History. Exactly ONE
// view is mounted at a time (the globe when on the Globe tab, otherwise a single
// sub-module), so nothing overlaps and heavy views never co-render.
// Future: selecting a country on the globe will filter the sub-views.
import { useState } from "react";
import { Globe, Compass, ScrollText, Landmark, Mic, Clock } from "lucide-react";
import { WorldGlobe } from "@/modules/WorldGlobe";
import { CompactCapsule } from "@/components/CompactCapsule";
import { ModuleGeo } from "@/modules/ModuleGeo";
import { ModuleNews } from "@/modules/ModuleNews";
import { ModulePolitics } from "@/modules/ModulePolitics";
import { ModuleTranscription } from "@/modules/ModuleTranscription";
import { ModuleWorldHistory } from "@/modules/ModuleWorldHistory";
import { CardSlot } from "@/components/CardSlots";

const CAPSULE = "bg-background/85 backdrop-blur-2xl border border-white/[0.07] shadow-[0_4px_24px_rgba(0,0,0,0.4)]";

type WorldTab = "globe" | "navigate" | "news" | "politics" | "language" | "history";
const TABS: { id: WorldTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "globe",    label: "Globe",    Icon: Globe },
  { id: "navigate", label: "Navigate", Icon: Compass },
  { id: "news",     label: "News",     Icon: ScrollText },
  { id: "politics", label: "Politics", Icon: Landmark },
  { id: "language", label: "Language", Icon: Mic },
  { id: "history",  label: "History",  Icon: Clock },
];

export function ModuleWorld() {
  const [tab, setTab] = useState<WorldTab>("globe");

  return (
    <div className="absolute inset-0">
      {tab === "globe" ? (
        <WorldGlobe />
      ) : (
        <div className="absolute inset-0 overflow-y-auto">
          {tab === "navigate" && <ModuleGeo />}
          {tab === "news"     && <ModuleNews />}
          {tab === "politics" && <ModulePolitics />}
          {tab === "language" && <ModuleTranscription />}
          {tab === "history"  && <ModuleWorldHistory />}
        </div>
      )}

      {/* subcategory tabs — one floating capsule; only ONE view mounts at a time.
          Wrapped so it can compact to a single pill (Settings → dev collapse-selection). */}
      <CardSlot slot="top-right">
        <CompactCapsule
          id="world-view" ariaLabel="World view" align="end"
          value={tab} onSelect={v => setTab(v as WorldTab)}
          options={TABS.map(t => ({ value: t.id, label: t.label, Icon: t.Icon }))}
        >
          <div className={`flex items-center gap-0.5 rounded-full p-1 ${CAPSULE}`}>
            {TABS.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)}
                title={t.label}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium transition-all duration-150 ${
                  tab === t.id ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30" : "text-muted-foreground/55 hover:text-foreground"}`}>
                <t.Icon className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="hidden md:inline">{t.label}</span>
              </button>
            ))}
          </div>
        </CompactCapsule>
      </CardSlot>
    </div>
  );
}
