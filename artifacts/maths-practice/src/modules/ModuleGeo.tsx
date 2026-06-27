// ─── Navigate Module ──────────────────────────────────────────────────────────
// Tabs: World | Home | Transport
// Transport has three sub-sections: Network, Routes, Speed Cameras

import { useState } from "react";
import {
  Globe, Home, Pencil, X, Check, MapPin,
  Train, Route, Camera, ChevronDown, ChevronUp,
} from "lucide-react";
import { RSVP } from "@/components/RSVP";

// ─── Static data ──────────────────────────────────────────────────────────────

const DEFAULT_HOME = { country: "United Kingdom", city: "London" };

const LONDON_AREAS = [
  { name: "Westminster",   description: "Parliament, Buckingham Palace, and the heart of government." },
  { name: "Camden",        description: "Markets, music venues, and creative culture along the canal." },
  { name: "Southwark",     description: "The Shard, Borough Market, and Shakespeare's Globe." },
  { name: "Hackney",       description: "Street art, independent cafés, and Victoria Park." },
  { name: "Tower Hamlets", description: "Canary Wharf, Brick Lane, and the Tower of London." },
  { name: "Islington",     description: "Angel, Upper Street, and the Almeida Theatre." },
  { name: "Lambeth",       description: "Brixton, the South Bank, and Streatham Common." },
  { name: "Wandsworth",    description: "Clapham, Battersea Power Station, and the Thames Path." },
  { name: "Greenwich",     description: "The Meridian, Cutty Sark, and Greenwich Park." },
  { name: "Hammersmith",   description: "Riverside pubs, Ravenscourt Park, and the Apollo." },
  { name: "Kensington",    description: "The V&A, Natural History Museum, and Hyde Park." },
  { name: "Lewisham",      description: "Deptford, Blackheath, and Brockley's Georgian streets." },
  { name: "Haringey",      description: "Tottenham, Wood Green, and Alexandra Palace." },
  { name: "Brent",         description: "Wembley Stadium, Neasden Temple, and Kensal Rise." },
  { name: "Ealing",        description: "Little India of Europe, Pitzhanger Manor, and Boston Manor." },
  { name: "Barnet",        description: "Hampstead Heath, Golders Green, and Highgate." },
  { name: "Newham",        description: "Stratford, Queen Elizabeth Olympic Park, and West Ham." },
  { name: "Croydon",       description: "Crystal Palace, Boxpark, and Surrey Street Market." },
];

const TRANSPORT_NETWORK = [
  {
    name: "London Underground",
    badge: "11 lines",
    description: "The Tube runs 11 lines across 272 stations. Key hubs: King's Cross St. Pancras (6 lines), Baker Street (5 lines), and Waterloo (4 lines). Night Tube runs Fri/Sat on the Jubilee, Victoria, Central, Northern, and Piccadilly lines.",
  },
  {
    name: "Elizabeth Line",
    badge: "Crossrail",
    description: "East–west through central London from Reading/Heathrow to Shenfield/Abbey Wood. Journey from Paddington to Canary Wharf takes ~17 min. Opened in full 2023.",
  },
  {
    name: "London Overground",
    badge: "6 lines",
    description: "Covers outer London with six named lines (Lioness, Mildmay, Weaver, Suffragette, Liberty, Windrush). Connects areas like Clapham Junction, Highbury & Islington, and Dalston.",
  },
  {
    name: "DLR",
    badge: "Docklands",
    description: "Driverless light rail serving east London and Docklands. Key stops: Bank, Canary Wharf, Stratford, London City Airport, and Woolwich Arsenal.",
  },
  {
    name: "National Rail",
    badge: "Out of London",
    description: "Major London termini: Victoria (south), Waterloo (southwest), Liverpool Street (east/northeast), King's Cross (north/Scotland), Paddington (west/Wales), Euston (northwest/Scotland).",
  },
  {
    name: "London Buses",
    badge: "700+ routes",
    description: "Over 700 routes with around 9,000 buses. Night buses (N-prefix) run through the night. Key interchanges: Victoria, Stratford, Elephant & Castle, and Hammersmith.",
  },
  {
    name: "Emirates Air Line",
    badge: "Cable car",
    description: "Cable car crossing the Thames between Greenwich Peninsula and Royal Docks. Takes about 10 minutes. Scenic views of the O2, Canary Wharf, and the river.",
  },
  {
    name: "River Buses",
    badge: "Thames Clipper",
    description: "Uber Boat by Thames Clippers runs east–west along the Thames from Putney to Barking Riverside. A fast alternative to the Tube for riverside commuters.",
  },
];

const MAJOR_ROUTES = [
  {
    name: "M25",
    badge: "Orbital",
    description: "The London orbital motorway — 117 miles encircling Greater London. Europe's busiest motorway. Key junctions: J1a (Dartford Crossing), J15 (M4), J21 (M1), J27 (M11). Notorious for congestion especially around J10–J16.",
  },
  {
    name: "M1",
    badge: "London → Leeds",
    description: "Starts at the North Circular (A406) in Brent and runs 193 miles to Leeds. The UK's first motorway (1959). Key junctions: J6a (M25), J10 (Luton), J19 (M6), J25 (Nottingham), J39 (Wakefield).",
  },
  {
    name: "M4",
    badge: "London → Wales",
    description: "From Chiswick in west London, 190 miles to Pont Abraham in South Wales. Serves Heathrow (J4), Reading (J11), Bristol (J19), Cardiff (J33). Speed average cameras between J3–J12.",
  },
  {
    name: "M3",
    badge: "London → Southampton",
    description: "Leaves the M25 at J12 and runs 90 miles to Southampton. Serves Guildford (A3), Fleet, Winchester. Joins M27 at Southampton. Popular route for south coast and Bournemouth.",
  },
  {
    name: "M6",
    badge: "Birmingham → Scotland",
    description: "The longest motorway at 232 miles. Starts at M1 J19 and runs to Gretna Green. Key cities: Birmingham, Coventry, Manchester, Preston. The M6 Toll bypasses Birmingham.",
  },
  {
    name: "A1(M)",
    badge: "London → Edinburgh",
    description: "Stretches from Marble Arch to Edinburgh. Motorway sections between Hatfield–Peterborough and Pontefract–Gateshead. The UK's longest road at ~410 miles.",
  },
  {
    name: "M23 / A23",
    badge: "London → Brighton",
    description: "M23 leaves M25 at J7 and becomes A23 near Crawley, running to Brighton seafront. One of the most-used holiday routes. Total ~56 miles. Gatwick Airport at J9.",
  },
  {
    name: "A40 / M40",
    badge: "London → Oxford / Birmingham",
    description: "A40 leaves central London through Acton, becoming M40 from J1 near Denham. 87 miles to Birmingham. Oxford at J8/J9. Passes through the Chilterns AONB.",
  },
];

const SPEED_CAMERAS = [
  {
    name: "Gatso (Fixed)",
    badge: "Rear-facing",
    description: "The most common fixed camera. Rear-facing, uses radar to detect speed then a flash to photograph the rear plate. Yellow box, often on a grey pole. Triggers at 10% + 2mph over the limit.",
  },
  {
    name: "Truvelo (Fixed)",
    badge: "Forward-facing",
    description: "Forward-facing camera that captures the driver's face. Uses piezo strips in the road. Less visible than Gatso — no external flash housing. Common on A-roads.",
  },
  {
    name: "SPECS / Average Speed",
    badge: "Average speed",
    description: "Uses ANPR cameras spaced miles apart to calculate average speed between two points. You cannot slow down and speed up between cameras. Common in roadworks and on the A9 in Scotland, M4 J3–J12.",
  },
  {
    name: "SpeedCurb",
    badge: "Average speed",
    description: "Smaller average-speed system often used in urban areas and tunnels. Calculates average over shorter distances — sometimes just a few hundred metres.",
  },
  {
    name: "Mobile / HADECS",
    badge: "Mobile",
    description: "HADECS 3 cameras are used in smart motorway variable-speed zones. Small, grey, and mounted on gantries — easy to miss. Active when a speed limit is displayed on the overhead sign.",
  },
  {
    name: "Red Light / Speed",
    badge: "Junction",
    description: "Dual-purpose cameras at traffic lights that enforce both red-light running and speed. Common at busy urban junctions. Forward-facing, Gatsometer.",
  },
  {
    name: "M25 Hotspots",
    badge: "Notable",
    description: "J5–J6 (Sevenoaks), J10–J11 (Weybridge), J25–J26 (Cheshunt), and J14–J15 (Heathrow) are known enforcement zones. Average speed cameras on approach to Dartford Crossing.",
  },
  {
    name: "M1 Hotspots",
    badge: "Notable",
    description: "Variable speed enforcement between J6a–J10 and J25–J28. Mobile units frequently operate near J12 and J14. SPECS between J28–J35a.",
  },
  {
    name: "M4 Hotspots",
    badge: "Notable",
    description: "Average speed cameras between J3–J12 (Chiswick to Reading). Fixed Gatso cameras at J4b and J8/9. Variable speed limits enforced by HADECS on smart motorway sections.",
  },
];

const WORLD_DESCRIPTION =
  "Explore continents, capitals, flags, and physical features. Build a mental atlas of the world one region at a time.";

// ─── Types ────────────────────────────────────────────────────────────────────

type Tab          = "world" | "home" | "transport";
type TransportSub = "network" | "routes" | "cameras";
interface HomeRegion { country: string; city: string; }

// ─── Shared components ────────────────────────────────────────────────────────

function ExpandCard({
  name, badge, description, accentColor = "primary",
}: {
  name: string; badge?: string; description: string; accentColor?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <button
      onClick={() => setOpen((o) => !o)}
      className={`
        w-full text-left rounded-xl border transition-all duration-200 p-3
        ${open
          ? "border-primary/40 bg-primary/5 shadow-[0_0_12px_2px] shadow-primary/10"
          : "border-border bg-secondary/40 hover:border-primary/25 hover:bg-secondary/70"
        }
      `}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`text-sm font-semibold font-mono transition-colors ${open ? "text-foreground" : "text-foreground/70"}`}>
            {name}
          </span>
          {badge && (
            <span className="text-[9px] font-mono uppercase tracking-widest bg-secondary border border-border rounded px-1.5 py-0.5 text-muted-foreground/60 flex-shrink-0">
              {badge}
            </span>
          )}
        </div>
        {open ? <ChevronUp className="w-3 h-3 text-primary flex-shrink-0" /> : <ChevronDown className="w-3 h-3 text-muted-foreground/40 flex-shrink-0" />}
      </div>
      {open && (
        <p className="text-xs text-muted-foreground leading-relaxed mt-2 border-t border-border/50 pt-2">
          {description}
        </p>
      )}
    </button>
  );
}

function AreaCard({ name, description }: { name: string; description: string }) {
  return <ExpandCard name={name} description={description} />;
}

// ─── Edit home dialog ─────────────────────────────────────────────────────────

function EditHomeDialog({ current, onSave, onClose }: {
  current: HomeRegion; onSave: (r: HomeRegion) => void; onClose: () => void;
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
            <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="e.g. United Kingdom"
              className="bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:ring-1 focus:ring-primary/40" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground uppercase tracking-widest font-mono">City / Region</span>
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. London"
              className="bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:ring-1 focus:ring-primary/40" />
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

// ─── Transport tab ────────────────────────────────────────────────────────────

const TRANSPORT_SUBS: { id: TransportSub; label: string; Icon: React.ComponentType<{className?: string}>; data: typeof TRANSPORT_NETWORK }[] = [
  { id: "network", label: "Network",       Icon: Train,  data: TRANSPORT_NETWORK },
  { id: "routes",  label: "Major Routes",  Icon: Route,  data: MAJOR_ROUTES },
  { id: "cameras", label: "Speed Cameras", Icon: Camera, data: SPEED_CAMERAS },
];

function TransportTab() {
  const [sub, setSub] = useState<TransportSub>("network");
  const active = TRANSPORT_SUBS.find((s) => s.id === sub)!;

  return (
    <div className="flex flex-col gap-5">
      {/* Sub-tab pills */}
      <div className="flex gap-1 bg-secondary/40 rounded-xl p-1 w-full">
        {TRANSPORT_SUBS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setSub(id)}
            className={`
              flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] font-semibold font-mono transition-all duration-200
              ${sub === id
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
              }
            `}
          >
            <Icon className="w-3 h-3" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      {/* Section label */}
      <div className="flex flex-col gap-0.5">
        <span className="text-xs font-mono text-muted-foreground/60 uppercase tracking-widest">
          {active.label}
        </span>
        <span className="text-[10px] text-muted-foreground/40">
          {active.id === "network"  && "Click any entry to expand details"}
          {active.id === "routes"   && "Major UK road routes — click to expand"}
          {active.id === "cameras"  && "Camera types and known enforcement zones"}
        </span>
      </div>

      {/* Cards */}
      <div className="flex flex-col gap-2">
        {active.data.map((item) => (
          <ExpandCard key={item.name} name={item.name} badge={item.badge} description={item.description} />
        ))}
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function ModuleGeo() {
  const [tab,        setTab]        = useState<Tab>("home");
  const [homeRegion, setHomeRegion] = useState<HomeRegion>(() => {
    try { const s = localStorage.getItem("petra-home-region"); return s ? JSON.parse(s) : DEFAULT_HOME; }
    catch { return DEFAULT_HOME; }
  });
  const [editOpen, setEditOpen] = useState(false);

  const isDefaultHome =
    homeRegion.country === DEFAULT_HOME.country && homeRegion.city === DEFAULT_HOME.city;

  const saveHome = (r: HomeRegion) => {
    setHomeRegion(r);
    localStorage.setItem("petra-home-region", JSON.stringify(r));
  };

  const TABS: { id: Tab; label: string; Icon: React.ComponentType<{className?: string}> }[] = [
    { id: "world",     label: "World",     Icon: Globe  },
    { id: "home",      label: "Home",      Icon: Home   },
    { id: "transport", label: "Transport", Icon: Train  },
  ];

  return (
    <div className="min-h-full flex flex-col py-10 px-8 gap-8 max-w-3xl mx-auto w-full">

      {/* Header */}
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold font-mono tracking-tight text-foreground/80">Navigate</h2>
        <p className="text-xs text-muted-foreground/50 font-mono uppercase tracking-widest">Explore the world</p>
      </div>

      {/* Main tabs */}
      <div className="flex gap-1 bg-secondary/40 rounded-xl p-1 w-fit">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`
              flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold font-mono transition-all duration-200
              ${tab === id
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
              }
            `}
          >
            <Icon className="w-3 h-3" />
            {label}
          </button>
        ))}
      </div>

      {/* ── World ── */}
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

      {/* ── Home ── */}
      {tab === "home" && (
        <div className="flex flex-col gap-6">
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

          {isDefaultHome ? (
            <>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-mono text-muted-foreground/60 uppercase tracking-widest">Boroughs of London</span>
                <span className="text-[10px] text-muted-foreground/40">Click an area to learn more</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {LONDON_AREAS.map((a) => <AreaCard key={a.name} {...a} />)}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 gap-4 text-center">
              <MapPin className="w-10 h-10 text-foreground/10" />
              <span className="text-sm font-mono text-foreground/30">Area data for {homeRegion.city} coming soon</span>
              <span className="text-xs text-muted-foreground/30">Switch back to UK / London to explore available content</span>
            </div>
          )}
        </div>
      )}

      {/* ── Transport ── */}
      {tab === "transport" && <TransportTab />}

      {editOpen && (
        <EditHomeDialog current={homeRegion} onSave={saveHome} onClose={() => setEditOpen(false)} />
      )}
    </div>
  );
}
