// ─── Navigate Module ──────────────────────────────────────────────────────────
// Two sections: World (general geography) and Home (user's region).
// Home defaults to UK / London; user can change it and it persists.

import { useState } from "react";
import { Globe, Home, Pencil, X, Check, MapPin } from "lucide-react";
import { RSVP } from "@/components/RSVP";

// ── Default home data ─────────────────────────────────────────────────────────

const DEFAULT_HOME = { country: "United Kingdom", city: "London" };

const LONDON_AREAS: { name: string; description: string }[] = [
  { name: "Westminster",       description: "Parliament, Buckingham Palace, and the heart of government." },
  { name: "Camden",            description: "Markets, music venues, and creative culture along the canal." },
  { name: "Southwark",         description: "The Shard, Borough Market, and Shakespeare's Globe." },
  { name: "Hackney",           description: "Street art, independent cafés, and Victoria Park." },
  { name: "Tower Hamlets",     description: "Canary Wharf, Brick Lane, and the Tower of London." },
  { name: "Islington",         description: "Angel, Upper Street, and the Almeida Theatre." },
  { name: "Lambeth",           description: "Brixton, the South Bank, and Streatham Common." },
  { name: "Wandsworth",        description: "Clapham, Battersea Power Station, and the Thames Path." },
  { name: "Greenwich",         description: "The Meridian, Cutty Sark, and Greenwich Park." },
  { name: "Hammersmith",       description: "Riverside pubs, Ravenscourt Park, and the Apollo." },
  { name: "Kensington",        description: "The V&A, Natural History Museum, and Hyde Park." },
  { name: "Lewisham",          description: "Deptford, Blackheath, and Brockley's Georgian streets." },
  { name: "Haringey",          description: "Tottenham, Wood Green, and Alexandra Palace." },
  { name: "Brent",             description: "Wembley Stadium, Neasden Temple, and Kensal Rise." },
  { name: "Ealing",            description: "Little India of Europe, Pitzhanger Manor, and Boston Manor." },
  { name: "Barnet",            description: "Hampstead Heath, Golders Green, and Highgate." },
  { name: "Newham",            description: "Stratford, Queen Elizabeth Olympic Park, and West Ham." },
  { name: "Croydon",           description: "Crystal Palace, Boxpark, and Surrey Street Market." },
];

const WORLD_DESCRIPTION =
  "Explore continents, capitals, flags, and physical features. Build a mental atlas of the world one region at a time.";

// ── Types ─────────────────────────────────────────────────────────────────────

type Tab = "world" | "home";

interface HomeRegion {
  country: string;
  city: string;
}

// ── Edit Home Dialog ──────────────────────────────────────────────────────────

function EditHomeDialog({
  current,
  onSave,
  onClose,
}: {
  current: HomeRegion;
  onSave: (r: HomeRegion) => void;
  onClose: () => void;
}) {
  const [country, setCountry] = useState(current.country);
  const [city,    setCity]    = useState(current.city);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-background border border-border rounded-2xl shadow-2xl p-6 w-80 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-foreground">Set home region</span>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground uppercase tracking-widest font-mono">Country</span>
            <input
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="e.g. United Kingdom"
              className="bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:ring-1 focus:ring-primary/40"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground uppercase tracking-widest font-mono">City / Region</span>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. London"
              className="bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:ring-1 focus:ring-primary/40"
            />
          </label>
        </div>

        <button
          onClick={() => { onSave({ country: country.trim(), city: city.trim() }); onClose(); }}
          disabled={!country.trim() || !city.trim()}
          className="flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-xl py-2 text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-40"
        >
          <Check className="w-4 h-4" /> Save home
        </button>
      </div>
    </div>
  );
}

// ── Area Card ─────────────────────────────────────────────────────────────────

function AreaCard({ name, description }: { name: string; description: string }) {
  const [open, setOpen] = useState(false);

  return (
    <button
      onClick={() => setOpen((o) => !o)}
      className={`
        text-left rounded-xl border transition-all duration-200 p-3
        ${open
          ? "border-primary/40 bg-primary/5 shadow-[0_0_12px_2px] shadow-primary/10"
          : "border-border bg-secondary/40 hover:border-primary/25 hover:bg-secondary/70"
        }
      `}
    >
      <div className="flex items-center gap-2 mb-1">
        <MapPin className={`w-3 h-3 flex-shrink-0 transition-colors ${open ? "text-primary" : "text-muted-foreground"}`} />
        <span className={`text-sm font-semibold font-mono transition-colors ${open ? "text-foreground" : "text-foreground/70"}`}>
          {name}
        </span>
      </div>
      {open && (
        <p className="text-xs text-muted-foreground leading-relaxed pl-5 mt-1">
          {description}
        </p>
      )}
    </button>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export function ModuleGeo() {
  const [tab,         setTab]         = useState<Tab>("home");
  const [homeRegion,  setHomeRegion]  = useState<HomeRegion>(() => {
    try {
      const stored = localStorage.getItem("petra-home-region");
      return stored ? JSON.parse(stored) : DEFAULT_HOME;
    } catch {
      return DEFAULT_HOME;
    }
  });
  const [editOpen, setEditOpen] = useState(false);

  const isDefaultHome =
    homeRegion.country === DEFAULT_HOME.country && homeRegion.city === DEFAULT_HOME.city;

  const saveHome = (r: HomeRegion) => {
    setHomeRegion(r);
    localStorage.setItem("petra-home-region", JSON.stringify(r));
  };

  return (
    <div className="min-h-full flex flex-col py-10 px-8 gap-8 max-w-3xl mx-auto w-full">

      {/* Header */}
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold font-mono tracking-tight text-foreground/80">Navigate</h2>
        <p className="text-xs text-muted-foreground/50 font-mono uppercase tracking-widest">Explore the world</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-secondary/40 rounded-xl p-1 w-fit">
        {(["world", "home"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`
              flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all duration-200
              ${tab === t
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
              }
            `}
          >
            {t === "world" ? <Globe className="w-3 h-3" /> : <Home className="w-3 h-3" />}
            {t === "world" ? "World" : "Home"}
          </button>
        ))}
      </div>

      {/* ── World tab ─────────────────────────────────────────────────── */}
      {tab === "world" && (
        <div className="flex flex-col items-center justify-center py-16 gap-6">
          <Globe className="w-12 h-12 text-foreground/10" />
          <div className="flex flex-col items-center gap-1">
            <span className="text-lg font-mono font-semibold text-foreground/20">World Geography</span>
            <span className="text-xs font-mono text-muted-foreground/40 uppercase tracking-widest">Coming soon</span>
          </div>
          <RSVP text={WORLD_DESCRIPTION} className="w-full max-w-xs opacity-40 mt-4" />
        </div>
      )}

      {/* ── Home tab ──────────────────────────────────────────────────── */}
      {tab === "home" && (
        <div className="flex flex-col gap-6">

          {/* Home region header */}
          <div className="flex items-center justify-between bg-secondary/30 border border-border rounded-2xl px-4 py-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] text-muted-foreground/50 font-mono uppercase tracking-widest">Home region</span>
              <span className="text-sm font-semibold text-foreground font-mono">
                {homeRegion.city} · {homeRegion.country}
              </span>
            </div>
            <button
              onClick={() => setEditOpen(true)}
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5 rounded-lg hover:bg-secondary"
            >
              <Pencil className="w-3 h-3" /> Change
            </button>
          </div>

          {/* Areas */}
          {isDefaultHome ? (
            <>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-mono text-muted-foreground/60 uppercase tracking-widest">
                  Boroughs of London
                </span>
                <span className="text-[10px] text-muted-foreground/40">
                  Click an area to learn more
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {LONDON_AREAS.map((area) => (
                  <AreaCard key={area.name} {...area} />
                ))}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 gap-4 text-center">
              <MapPin className="w-10 h-10 text-foreground/10" />
              <span className="text-sm font-mono text-foreground/30">
                Area data for {homeRegion.city} coming soon
              </span>
              <span className="text-xs text-muted-foreground/30">
                Switch back to UK / London to explore available content
              </span>
            </div>
          )}
        </div>
      )}

      {/* Edit home dialog */}
      {editOpen && (
        <EditHomeDialog
          current={homeRegion}
          onSave={saveHome}
          onClose={() => setEditOpen(false)}
        />
      )}
    </div>
  );
}
