// ─── Tasks Module ─────────────────────────────────────────────────────────────
// Two SUBCATEGORIES, switched from a capsule leading the top-right rail:
//   · LISTS — reminders-style checklists. Multiple lists live as capsules on
//     the left of the card; each list has capsule step-rows with pressable
//     check circles and a progress bar.
//   · SLOTS — the day as a SCHEDULE: hour slots (06:00–23:00) for today.
//     Click an empty slot to type what belongs there; entries carry a check
//     circle like list steps and the current hour wears a pulsing "now"
//     marker (the view opens scrolled to it). Storage: petra-slots-v1
//     { "YYYY-MM-DD": { "13": { text, done } } }.
// Lists chrome (top-right, outside the card):
//   · DATE capsule — the list's date as "YYYY Mon DD"; hover shows how close it
//     is ("in 2 wks 3 d" / "5 days ago"); CLICK flips the card into a calendar
//     with a dot under every day that had activity (completed steps).
//   · RELEVANCE capsule — Once (checks persist) / Daily (checks clear at the
//     time set in Settings → Tasks).
// Storage: petra-tasks-v2 (lists), petra-tasks-activity (per-day completions),
// petra-tasks-completed-total (lifetime → Brain Map Executive pathway).
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, CheckCheck, CalendarClock, CalendarDays, ChevronLeft, ChevronRight, ListChecks, Pencil, Plus, Trash2, X } from "lucide-react";
import { CardSlot } from "@/components/CardSlots";
import { CaretInput } from "@/components/CaretInput";

// The day laid out as hour slots — click an empty one to type what belongs
// there. Entries check off like list steps; the current hour wears a pulsing
// "now" marker and the view opens scrolled to it.
function SlotsView() {
  const [all, setAll] = useState<SlotsStore>(loadSlots);
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const today = new Date();
  const k = dayKey(today);
  const day = all[k] ?? {};
  const persist = (next: SlotsStore) => {
    setAll(next);
    try { localStorage.setItem(SLOTS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  };
  const setSlot = (h: number, e: SlotEntry | null) => {
    const d = { ...day };
    if (e) d[h] = e; else delete d[h];
    persist({ ...all, [k]: d });
  };
  const commit = (h: number) => {
    const text = draft.trim();
    if (text) setSlot(h, { text, done: day[h]?.done ?? false });
    else if (day[h]) setSlot(h, null);
    setEditing(null); setDraft("");
  };
  const nowH = today.getHours();
  // open the day already scrolled to NOW
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.querySelector('[data-now="true"]')
      ?.scrollIntoView({ block: "center" });
  }, []);
  return (
    <div className="flex-1 overflow-hidden flex flex-col px-8 sm:px-14 py-8 gap-5">
      <div className="text-center text-sm font-mono tracking-[0.2em] uppercase text-foreground/85">
        {today.toLocaleString("en", { weekday: "long" })} · {today.toLocaleString("en", { month: "short" })} {today.getDate()}
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto flex flex-col gap-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {SLOT_HOURS.map(h => {
          const e = day[h];
          const isNow = h === nowH;
          return (
            <div key={h} data-now={isNow || undefined}
              className={`group flex items-center gap-3 rounded-2xl px-3.5 py-2 border transition-colors ${
                isNow ? "border-primary/40 bg-primary/[0.05]" : "border-white/[0.05] bg-white/[0.02] hover:bg-white/[0.04]"}`}>
              <span className={`w-12 shrink-0 text-[11px] font-mono tabular-nums ${isNow ? "text-primary" : "text-muted-foreground/60"}`}>
                {String(h).padStart(2, "0")}:00
              </span>
              {isNow && <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse shrink-0" />}
              {editing === h ? (
                <div className="flex-1 flex items-center gap-2">
                  <CaretInput
                    value={draft} onChange={setDraft}
                    onKeyDown={ev => { if (ev.key === "Enter") commit(h); if (ev.key === "Escape") { setEditing(null); setDraft(""); } }}
                    ariaLabel={`Schedule at ${h}:00`}
                    wrapperClassName="relative flex-1"
                    className="w-full bg-transparent text-xs text-foreground outline-none"
                  />
                  <button onClick={() => commit(h)} aria-label="Confirm entry"
                    className="text-muted-foreground/60 hover:text-primary transition-colors">
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : e ? (
                <div className="flex-1 flex items-center gap-2.5 min-w-0">
                  <button onClick={() => setSlot(h, { ...e, done: !e.done })}
                    aria-label={e.done ? `Mark ${e.text} not done` : `Mark ${e.text} done`}
                    className={`w-4 h-4 shrink-0 rounded-full border flex items-center justify-center transition-colors ${
                      e.done ? "bg-primary border-primary" : "border-white/25 hover:border-primary/70"}`}>
                    {e.done && <Check className="w-2.5 h-2.5 text-primary-foreground" />}
                  </button>
                  <button onClick={() => { setEditing(h); setDraft(e.text); }}
                    className={`flex-1 min-w-0 truncate text-left text-xs transition-colors ${
                      e.done ? "line-through text-muted-foreground/50" : "text-foreground/85 hover:text-foreground"}`}>
                    {e.text}
                  </button>
                  <button onClick={() => setSlot(h, null)} aria-label={`Clear ${h}:00`}
                    className="shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground/50 hover:text-red-300 transition-opacity">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                /* empty slot — the plus appears on hover, like an empty calendar day */
                <button onClick={() => { setEditing(h); setDraft(""); }} aria-label={`Add at ${h}:00`}
                  className="flex-1 h-5 flex items-center text-left">
                  <Plus className="w-3.5 h-3.5 text-transparent group-hover:text-muted-foreground/50 transition-colors" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

type Relevance = "once" | "daily";
interface TaskItem  { id: string; text: string; done: boolean; }
interface TaskList  { id: string; name: string; items: TaskItem[]; relevance: Relevance; lastReset: number; date: number; }
interface TasksState { lists: TaskList[]; activeId: string; }

const KEY            = "petra-tasks-v2";
const OLD_KEY        = "petra-tasks-v1";
const RESET_TIME_KEY = "petra-tasks-reset-time";        // "HH:MM", edited in Settings
const COMPLETED_KEY  = "petra-tasks-completed-total";   // lifetime completions → Brain Map "Executive"
const ACTIVITY_KEY   = "petra-tasks-activity";          // { "YYYY-MM-DD": completions }

const uid = () => Math.random().toString(36).slice(2, 10);
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// ── Slots — the day as a schedule ─────────────────────────────────────────────
interface SlotEntry { text: string; done: boolean; }
type SlotsStore = Record<string, Record<string, SlotEntry>>;
const SLOTS_KEY = "petra-slots-v1";
const loadSlots = (): SlotsStore => {
  try { return JSON.parse(localStorage.getItem(SLOTS_KEY) ?? "{}") as SlotsStore; } catch { return {}; }
};
const SLOT_HOURS = Array.from({ length: 18 }, (_, i) => 6 + i);   // 06:00 → 23:00

const SEED_ITEMS: TaskItem[] = [
  { id: uid(), text: "Get the materials (cream, sugar, teabags)", done: false },
  { id: uid(), text: "Boil the kettle", done: false },
  { id: uid(), text: "Make it", done: false },
];
const newList = (name: string): TaskList =>
  ({ id: uid(), name, items: [], relevance: "once", lastReset: Date.now(), date: Date.now() });

// exported: the Body module's workout builder writes lists through this same
// loader so the v1 migration / seed path is never bypassed
export function loadState(): TasksState {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (s && Array.isArray(s.lists) && s.lists.length) return s as TasksState;
  } catch { /* fall through */ }
  try {
    // migrate v1 (single list) → v2
    const o = JSON.parse(localStorage.getItem(OLD_KEY) ?? "null");
    if (o && Array.isArray(o.items)) {
      const l: TaskList = { ...newList("Making tea"), items: o.items, relevance: o.relevance ?? "once", lastReset: o.lastReset ?? Date.now() };
      return { lists: [l], activeId: l.id };
    }
  } catch { /* fall through */ }
  const l = { ...newList("Making tea"), items: SEED_ITEMS };
  return { lists: [l], activeId: l.id };
}

const loadActivity = (): Record<string, number> => {
  try { return JSON.parse(localStorage.getItem(ACTIVITY_KEY) ?? "{}") ?? {}; } catch { return {}; }
};

// Today's reset moment (ms) from the configured "HH:MM".
function resetMomentToday(): number {
  const t = localStorage.getItem(RESET_TIME_KEY) || "00:00";
  const [h, m] = t.split(":").map(Number);
  const d = new Date();
  d.setHours(h || 0, m || 0, 0, 0);
  return d.getTime();
}

// "YYYY Mon DD" + hover proximity ("today" / "in 2 wks 3 d" / "5 days ago")
const fmtDate = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()} ${d.toLocaleString("en", { month: "short" })} ${String(d.getDate()).padStart(2, "0")}`;
};
function proximity(ms: number): string {
  const a = new Date(); a.setHours(0, 0, 0, 0);
  const b = new Date(ms); b.setHours(0, 0, 0, 0);
  const days = Math.round((b.getTime() - a.getTime()) / 86_400_000);
  if (days === 0)  return "today";
  if (days === 1)  return "tomorrow";
  if (days === -1) return "yesterday";
  const abs = Math.abs(days), wk = Math.floor(abs / 7), d = abs % 7;
  const span = wk > 0 ? `${wk} wk${wk > 1 ? "s" : ""}${d ? ` ${d} d` : ""}` : `${abs} days`;
  return days > 0 ? `in ${span}` : `${span} ago`;
}

const RELEVANCE: { id: Relevance; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "once",  label: "Once",  Icon: CheckCheck    },
  { id: "daily", label: "Daily", Icon: CalendarClock },
];

const CAPSULE = "bg-background/85 backdrop-blur-2xl border border-white/[0.07] shadow-[0_4px_24px_rgba(0,0,0,0.4)]";

export function ModuleTasks() {
  const [state, setState] = useState<TasksState>(loadState);
  const [activity, setActivity] = useState<Record<string, number>>(loadActivity);
  const [draft, setDraft] = useState("");
  const [view,  setView]  = useState<"list" | "calendar">("list");
  const [month, setMonth] = useState(() => { const d = new Date(); d.setDate(1); d.setHours(0,0,0,0); return d; });

  // list-capsule long-press menu (rename / delete)
  const [listMenu,  setListMenu]  = useState<string | null>(null);
  const [renaming,  setRenaming]  = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heldRef   = useRef(false);

  const list = state.lists.find(l => l.id === state.activeId) ?? state.lists[0];

  const persist = (next: TasksState) => { setState(next); localStorage.setItem(KEY, JSON.stringify(next)); };
  const patchList = (patch: Partial<TaskList>) =>
    persist({ ...state, lists: state.lists.map(l => l.id === list.id ? { ...l, ...patch } : l) });

  // Other modules can write lists into the store (e.g. the Body module's
  // workout builder) — re-read live when they announce it.
  useEffect(() => {
    const refresh = () => { setState(loadState()); setActivity(loadActivity()); };
    window.addEventListener("petra-tasks-refresh", refresh);
    return () => window.removeEventListener("petra-tasks-refresh", refresh);
  }, []);

  // Daily relevance — clear every daily list's checks once the set time passes.
  useEffect(() => {
    const check = () => setState(prev => {
      const rt = resetMomentToday();
      if (Date.now() < rt) return prev;
      let changed = false;
      const lists = prev.lists.map(l => {
        if (l.relevance !== "daily" || l.lastReset >= rt) return l;
        changed = true;
        return { ...l, items: l.items.map(i => ({ ...i, done: false })), lastReset: Date.now() };
      });
      if (!changed) return prev;
      const next = { ...prev, lists };
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
    check();
    const iv = setInterval(check, 30_000);
    return () => clearInterval(iv);
  }, []);

  const toggle = (id: string) => {
    const item = list.items.find(i => i.id === id);
    if (item && !item.done) {
      // completions strengthen the Brain Map "Executive" pathway (lifetime, monotonic)
      const n = (parseInt(localStorage.getItem(COMPLETED_KEY) ?? "0", 10) || 0) + 1;
      localStorage.setItem(COMPLETED_KEY, String(n));
      window.dispatchEvent(new CustomEvent("petra-tasks-completed", { detail: n }));
      // …and stamp today in the activity ledger (the calendar's dots)
      const k = dayKey(new Date());
      const act = { ...loadActivity(), [k]: (loadActivity()[k] ?? 0) + 1 };
      localStorage.setItem(ACTIVITY_KEY, JSON.stringify(act));
      setActivity(act);
    }
    patchList({ items: list.items.map(i => i.id === id ? { ...i, done: !i.done } : i) });
  };
  const remove = (id: string) => patchList({ items: list.items.filter(i => i.id !== id) });
  const add = () => {
    const text = draft.trim();
    if (!text) return;
    patchList({ items: [...list.items, { id: uid(), text, done: false }] });
    setDraft("");
  };
  const addList = () => {
    const l = newList(`List ${state.lists.length + 1}`);
    persist({ lists: [...state.lists, l], activeId: l.id });
    setView("list");
  };
  const commitRename = (id: string) => {
    const name = nameDraft.trim();
    if (name) persist({ ...state, lists: state.lists.map(l => l.id === id ? { ...l, name } : l) });
    setRenaming(null);
  };
  const deleteList = (id: string) => {
    let lists = state.lists.filter(l => l.id !== id);
    if (lists.length === 0) lists = [newList("List 1")];
    persist({ lists, activeId: lists[0].id });
    setListMenu(null);
    setView("list");
  };
  // calendar day click — a day that already has a list opens it; an EMPTY day
  // starts a fresh, empty list dated to that day
  const pickDay = (d: Date) => {
    const k = dayKey(d);
    // prefer the ACTIVE list when its day matches (it is the highlighted cell),
    // else first match — several lists may share a day
    const existing = dayKey(new Date(list.date)) === k
      ? list
      : state.lists.find(l => dayKey(new Date(l.date)) === k);
    if (existing) {
      persist({ ...state, activeId: existing.id });
    } else {
      const l = { ...newList(`${d.toLocaleString("en", { month: "short" })} ${d.getDate()}`), date: d.getTime() };
      persist({ lists: [...state.lists, l], activeId: l.id });
    }
    setView("list");
  };

  // subcategory — Lists (everything below) or Slots (a board still taking shape)
  const [subcat, setSubcat] = useState<"slots" | "lists">("lists");

  const total = list.items.length;
  const done  = list.items.filter(i => i.done).length;
  const pct   = total ? done / total : 0;

  // calendar grid for `month` (Monday-first)
  const mDays  = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const mPad   = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7;
  const todayK = dayKey(new Date());
  const listK  = dayKey(new Date(list.date));

  return (
    <div className="h-full flex flex-col">

      {/* Chrome — SUBCATEGORY capsule (Slots / Lists) leading the top-right rail */}
      <CardSlot slot="top-right">
        <div className={`flex items-center rounded-full p-1 ${CAPSULE}`}>
          {(["slots", "lists"] as const).map(id => (
            <button key={id} onClick={() => setSubcat(id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize transition-all duration-150 ${
                subcat === id ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30" : "text-muted-foreground/55 hover:text-foreground"}`}>
              {id}
            </button>
          ))}
        </div>
      </CardSlot>

      {/* Chrome — DATE capsule (click → calendar) then RELEVANCE capsule, top-right */}
      {subcat === "lists" && (
      <CardSlot slot="top-right">
        <div className="group relative">
          <button
            onClick={() => setView(v => v === "calendar" ? "list" : "calendar")}
            aria-label="Task list date — open calendar"
            className={`flex items-center gap-1.5 h-9 px-3 rounded-full text-xs font-mono transition-all duration-150 ${CAPSULE} ${
              view === "calendar" ? "text-primary-foreground !bg-primary shadow-sm shadow-primary/30" : "text-foreground/85 hover:text-foreground"}`}
          >
            <CalendarDays className="w-3.5 h-3.5" />{fmtDate(list.date)}
          </button>
          {/* hover — how close the date is */}
          <div className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2.5 py-1 rounded-full bg-background/95 backdrop-blur-xl border border-white/[0.1] text-[10px] font-mono text-muted-foreground whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-150 shadow-lg shadow-black/40 z-50">
            {proximity(list.date)}
          </div>
        </div>
        <div className={`flex items-center rounded-full p-1 ${CAPSULE}`}>
          {RELEVANCE.map(({ id, label, Icon }) => (
            <button key={id} onClick={() => patchList({ relevance: id, lastReset: Date.now() })}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-150 ${list.relevance === id ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30" : "text-muted-foreground/55 hover:text-foreground"}`}>
              <Icon className="w-3.5 h-3.5" />{label}
            </button>
          ))}
        </div>
      </CardSlot>
      )}

      {/* Chrome — task-list capsules down the LEFT edge of the card.
          Green when the list is fully complete · hold a capsule for rename/delete. */}
      {subcat === "lists" && (
      <CardSlot slot="left">
        {state.lists.map(l => {
          const complete = l.items.length > 0 && l.items.every(i => i.done);
          return (
            <div key={l.id} className="relative">
              {renaming === l.id ? (
                <div className={`flex items-center gap-1.5 h-9 px-3 rounded-full ${CAPSULE}`}>
                  <ListChecks className="w-3.5 h-3.5 text-primary" />
                  <CaretInput
                    value={nameDraft}
                    onChange={setNameDraft}
                    onKeyDown={e => { if (e.key === "Enter") commitRename(l.id); if (e.key === "Escape") setRenaming(null); }}
                    ariaLabel="Rename list"
                    wrapperClassName="relative w-24"
                    className="w-full bg-transparent text-xs text-foreground outline-none"
                  />
                  <button onClick={() => commitRename(l.id)} aria-label="Confirm rename"
                    className="text-muted-foreground/60 hover:text-primary transition-colors">
                    <Check className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <button
                  onPointerDown={() => { heldRef.current = false; holdTimer.current = setTimeout(() => { heldRef.current = true; setListMenu(m => m === l.id ? null : l.id); }, 550); }}
                  onPointerUp={() => { if (holdTimer.current) clearTimeout(holdTimer.current); }}
                  onPointerLeave={() => { if (holdTimer.current) clearTimeout(holdTimer.current); }}
                  onClick={() => { if (heldRef.current) { heldRef.current = false; return; } setListMenu(null); persist({ ...state, activeId: l.id }); setView("list"); }}
                  className={`flex items-center gap-1.5 h-9 px-3 rounded-full text-xs whitespace-nowrap transition-all duration-200 ${CAPSULE} ${
                    complete
                      ? `!bg-emerald-500/90 !border-emerald-400/50 text-white shadow-sm shadow-emerald-500/40${l.id === list.id ? " ring-1 ring-white/40" : ""}`
                      : l.id === list.id
                        ? "!bg-primary text-primary-foreground shadow-sm shadow-primary/30"
                        : "text-muted-foreground/70 hover:text-foreground"}`}
                >
                  {complete ? <Check className="w-3.5 h-3.5" /> : <ListChecks className="w-3.5 h-3.5" />}{l.name}
                </button>
              )}
              {/* hold-menu — rename / delete */}
              <AnimatePresence>
                {listMenu === l.id && renaming !== l.id && (
                  <motion.div
                    initial={{ opacity: 0, x: 6, scale: 0.92 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 6, scale: 0.92 }}
                    transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                    onMouseLeave={() => setListMenu(null)}
                    className={`absolute right-full top-1/2 -translate-y-1/2 mr-2 flex items-center gap-1 p-1 rounded-full z-50 ${CAPSULE}`}
                  >
                    <button
                      onClick={() => { setNameDraft(l.name); setRenaming(l.id); setListMenu(null); }}
                      aria-label={`Rename ${l.name}`} title="Rename"
                      className="w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground/70 hover:text-foreground hover:bg-white/[0.07] transition-colors">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => deleteList(l.id)}
                      aria-label={`Delete ${l.name}`} title="Delete"
                      className="w-8 h-8 rounded-full flex items-center justify-center text-red-400/70 hover:text-red-300 hover:bg-red-500/15 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
        <button onClick={addList} title="New task list" aria-label="New task list"
          className={`w-9 h-9 rounded-full flex items-center justify-center text-muted-foreground/60 hover:text-foreground transition-colors ${CAPSULE}`}>
          <Plus className="w-4 h-4" />
        </button>
      </CardSlot>
      )}

      {/* Chrome — month arrows as capsules at the card's OUTER midsection (calendar only) */}
      {view === "calendar" && subcat === "lists" && (
        <>
          <CardSlot slot="mid-left">
            <button onClick={() => setMonth(m => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
              aria-label="Previous month"
              className={`w-10 h-10 rounded-full flex items-center justify-center text-muted-foreground/70 hover:text-foreground transition-colors ${CAPSULE}`}>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </CardSlot>
          <CardSlot slot="mid-right">
            <button onClick={() => setMonth(m => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
              aria-label="Next month"
              className={`w-10 h-10 rounded-full flex items-center justify-center text-muted-foreground/70 hover:text-foreground transition-colors ${CAPSULE}`}>
              <ChevronRight className="w-4 h-4" />
            </button>
          </CardSlot>
        </>
      )}

      {subcat === "slots" ? (
        /* ── Slots — the day as a schedule ── */
        <SlotsView />
      ) : view === "calendar" ? (
        /* ── Calendar — a dot under every day with activity ── */
        <div className="flex-1 overflow-hidden flex flex-col px-8 sm:px-14 py-10 gap-6">
          {/* month title — the ‹ › arrows live OUTSIDE the card at its midsection */}
          <div className="text-center text-sm font-mono tracking-[0.2em] uppercase text-foreground/85">
            {month.toLocaleString("en", { month: "long" })} {month.getFullYear()}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {["Mo","Tu","We","Th","Fr","Sa","Su"].map(d => (
              <span key={d} className="text-[9px] font-mono uppercase tracking-widest text-muted-foreground/40 py-1">{d}</span>
            ))}
            {Array.from({ length: mPad }).map((_, i) => <span key={`pad-${i}`} />)}
            {Array.from({ length: mDays }).map((_, i) => {
              const d = new Date(month.getFullYear(), month.getMonth(), i + 1);
              const k = dayKey(d);
              const isToday = k === todayK, isListDay = k === listK, acts = activity[k] ?? 0;
              const hasList = state.lists.some(l => dayKey(new Date(l.date)) === k);
              return (
                <button key={k}
                  onClick={() => pickDay(d)}
                  title={acts ? `${acts} step${acts > 1 ? "s" : ""} completed` : hasList ? undefined : "Start a list for this day"}
                  className={`group relative h-12 rounded-xl flex flex-col items-center justify-center gap-1 text-xs font-mono transition-colors ${
                    isListDay ? "bg-primary/20 text-foreground"
                    : "text-muted-foreground/70 hover:bg-white/[0.04] hover:text-foreground"} ${
                    isToday ? "ring-1 ring-primary/60" : ""}`}
                >
                  {/* an EMPTY day is just a + — its tasks don't exist yet; the
                      list is only born when you deliberately press it */}
                  {hasList ? i + 1 : (
                    <>
                      <span className="group-hover:hidden">{i + 1}</span>
                      <Plus className="hidden group-hover:block w-3.5 h-3.5 text-primary" />
                    </>
                  )}
                  {/* activity dot on the bottom of the day */}
                  <span className={`w-1 h-1 rounded-full ${acts ? "bg-primary" : "bg-transparent"}`} />
                </button>
              );
            })}
          </div>

          <div className="text-center text-[10px] font-mono text-muted-foreground/40">
            dot = steps completed that day · click a day to open its list — empty days show a + to start one
          </div>
        </div>
      ) : (
        /* ── Checklist ── */
        <div className="flex-1 overflow-hidden flex flex-col gap-6 px-8 sm:px-14 py-10">

          {/* Progress — fills as circles are pressed */}
          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between font-mono">
              <span className="text-[10px] uppercase tracking-[0.28em] text-muted-foreground/50">{list.name} — Progress</span>
              <span className="text-xs text-muted-foreground/70 tabular-nums">
                {done}/{total} · <span className={pct === 1 ? "text-primary" : ""}>{Math.round(pct * 100)}%</span>
              </span>
            </div>
            <div className="h-2 rounded-full bg-white/[0.06] border border-white/[0.05] overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-primary shadow-[0_0_12px_rgba(146,97,229,0.5)]"
                animate={{ width: `${pct * 100}%` }}
                transition={{ type: "spring", stiffness: 220, damping: 30 }}
              />
            </div>
          </div>

          {/* Steps — capsule rows, each with its pressable check circle */}
          <div className="flex-1 overflow-y-auto flex flex-col gap-2 pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <AnimatePresence initial={false}>
              {list.items.map(item => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -14, transition: { duration: 0.18 } }}
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className={`group flex items-center gap-3 flex-shrink-0 rounded-2xl border px-4 py-3 transition-colors duration-300 ${
                    item.done
                      ? "border-emerald-400/25 bg-emerald-500/10"   // completed → filled green
                      : "border-white/[0.07] bg-zinc-500/10"}`      // not yet → grey
                  }
                >
                  <button
                    onClick={() => toggle(item.id)}
                    role="checkbox" aria-checked={item.done} aria-label={item.text}
                    className={`w-6 h-6 rounded-full border flex-shrink-0 flex items-center justify-center transition-all duration-200 ${
                      item.done
                        ? "bg-emerald-500 border-emerald-500 text-white shadow-sm shadow-emerald-500/40"
                        : "border-white/25 hover:border-emerald-400/70 hover:bg-emerald-500/10"}`}
                  >
                    {item.done && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <span className={`flex-1 text-sm transition-all duration-200 ${item.done ? "line-through text-muted-foreground/45" : "text-foreground/90"}`}>
                    {item.text}
                  </span>
                  <button
                    onClick={() => remove(item.id)}
                    aria-label={`Remove ${item.text}`}
                    className="opacity-0 group-hover:opacity-60 hover:!opacity-100 text-muted-foreground transition-opacity"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>

            {list.items.length === 0 && (
              <div className="flex-1 flex items-center justify-center text-[11px] font-mono text-muted-foreground/40">
                Nothing here — add a step below.
              </div>
            )}
          </div>

          {/* Add a step */}
          <div className="flex items-center gap-3 rounded-2xl border border-dashed border-white/[0.1] px-4 py-3">
            <button onClick={add} aria-label="Add step"
              className="w-6 h-6 rounded-full border border-white/25 flex-shrink-0 flex items-center justify-center text-muted-foreground/60 hover:text-primary hover:border-primary/70 transition-colors">
              <Plus className="w-3.5 h-3.5" />
            </button>
            <CaretInput
              value={draft}
              onChange={setDraft}
              onKeyDown={e => { if (e.key === "Enter") add(); }}
              ariaLabel="New step"
              placeholder="Add a step…"
              wrapperClassName="relative flex-1"
              className="w-full bg-transparent text-sm text-foreground/90 placeholder:text-muted-foreground/35 outline-none"
            />
          </div>
        </div>
      )}
    </div>
  );
}
