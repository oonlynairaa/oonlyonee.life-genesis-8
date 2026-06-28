// ─── Finance Module ───────────────────────────────────────────────────────────
//
// Receipt tracker — add expenses, view category breakdown, browse history.
// All data persisted in localStorage under "petra-receipts".

import { useState, useMemo } from "react";
import { Plus, Trash2, TrendingDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { RSVP } from "@/components/RSVP";
import { logActivity } from "@/lib/activityLog";

// ── Types & storage ───────────────────────────────────────────────────────────

export interface Receipt {
  id:          string;
  amount:      number;
  category:    string;
  description: string;
  date:        string;      // YYYY-MM-DD
  timestamp:   number;
}

const STORAGE_KEY = "petra-receipts";

export function loadReceipts(): Receipt[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]"); }
  catch { return []; }
}

function saveReceipts(rs: Receipt[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rs));
}

// ── Categories ────────────────────────────────────────────────────────────────

const CATEGORIES: { label: string; hue: number }[] = [
  { label: "Food",          hue: 28  },
  { label: "Transport",     hue: 200 },
  { label: "Shopping",      hue: 280 },
  { label: "Entertainment", hue: 320 },
  { label: "Health",        hue: 150 },
  { label: "Utilities",     hue: 190 },
  { label: "Other",         hue: 0   },
];

function catHue(cat: string) {
  return CATEGORIES.find((c) => c.label === cat)?.hue ?? 0;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmt(n: number) {
  return n.toLocaleString("en-GB", { style: "currency", currency: "GBP", minimumFractionDigits: 2 });
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function monthLabel(iso: string) {
  const [y, m] = iso.split("-");
  return new Date(Number(y), Number(m) - 1).toLocaleString("en-GB", { month: "long", year: "numeric" });
}

// ── Add-receipt form ──────────────────────────────────────────────────────────

function AddForm({ onAdd }: { onAdd: (r: Receipt) => void }) {
  const [amount,      setAmount]      = useState("");
  const [category,    setCategory]    = useState("Food");
  const [description, setDescription] = useState("");
  const [date,        setDate]        = useState(todayISO());

  const inputClass = `
    bg-secondary/60 border border-border/60 rounded-lg px-3 py-2
    text-sm font-mono text-foreground outline-none w-full
    focus:border-primary/50 transition-colors placeholder:text-muted-foreground/30
  `;
  const selectClass = `${inputClass} cursor-pointer`;

  const submit = () => {
    const n = parseFloat(amount);
    if (isNaN(n) || n <= 0) return;
    const r: Receipt = {
      id:          crypto.randomUUID(),
      amount:      Math.round(n * 100) / 100,
      category,
      description: description.trim() || category,
      date,
      timestamp:   Date.now(),
    };
    onAdd(r);
    logActivity({ type: "receipt", label: `${fmt(r.amount)} · ${r.description}`, moduleId: "finance" });
    setAmount("");
    setDescription("");
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        {/* Amount */}
        <div className="relative flex-shrink-0 w-28">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-mono text-muted-foreground/50">£</span>
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            className={`${inputClass} pl-6`}
          />
        </div>

        {/* Category */}
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className={`${selectClass} flex-shrink-0 w-36`}
        >
          {CATEGORIES.map((c) => (
            <option key={c.label} value={c.label}>{c.label}</option>
          ))}
        </select>

        {/* Date */}
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={`${inputClass} flex-shrink-0 w-36`}
        />
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          className={`${inputClass} flex-1`}
        />
        <button
          onClick={submit}
          disabled={!amount || parseFloat(amount) <= 0}
          className="
            flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center
            bg-primary text-primary-foreground
            disabled:opacity-30 disabled:cursor-not-allowed
            hover:opacity-90 transition-opacity
          "
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ── Receipt row ───────────────────────────────────────────────────────────────

function ReceiptRow({ r, onDelete }: { r: Receipt; onDelete: () => void }) {
  const hue = catHue(r.category);
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1,  y: 0  }}
      exit={{    opacity: 0,  x: 20 }}
      transition={{ duration: 0.2 }}
      className="flex items-center gap-3 py-2.5 border-b border-border/20 last:border-0 group"
    >
      {/* Category dot */}
      <div
        className="w-2 h-2 rounded-full flex-shrink-0"
        style={{ background: `hsl(${hue} 65% 58%)` }}
      />

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-mono text-foreground/70 truncate">{r.description}</p>
        <p className="text-[10px] font-mono text-muted-foreground/35">
          {r.category} · {r.date}
        </p>
      </div>

      {/* Amount */}
      <span
        className="text-sm font-mono font-semibold tabular-nums flex-shrink-0"
        style={{ color: `hsl(${hue} 60% 60%)` }}
      >
        {fmt(r.amount)}
      </span>

      {/* Delete */}
      <button
        onClick={onDelete}
        className="opacity-0 group-hover:opacity-40 hover:!opacity-80 transition-opacity text-muted-foreground"
      >
        <Trash2 className="w-3 h-3" />
      </button>
    </motion.div>
  );
}

// ── Category breakdown ────────────────────────────────────────────────────────

function Breakdown({ receipts }: { receipts: Receipt[] }) {
  const totals = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of receipts) map[r.category] = (map[r.category] ?? 0) + r.amount;
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [receipts]);

  if (totals.length === 0) return null;

  const max = totals[0][1];

  return (
    <div className="flex flex-col gap-2">
      {totals.map(([cat, total]) => {
        const hue = catHue(cat);
        return (
          <div key={cat} className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-muted-foreground/50 w-24 flex-shrink-0">{cat}</span>
            <div className="flex-1 bg-secondary rounded-full h-[3px] overflow-hidden">
              <div
                className="h-[3px] rounded-full transition-all duration-500"
                style={{
                  width: `${(total / max) * 100}%`,
                  background: `hsl(${hue} 60% 52%)`,
                }}
              />
            </div>
            <span className="text-[10px] font-mono tabular-nums text-muted-foreground/50 w-14 text-right flex-shrink-0">
              {fmt(total)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ── Module export ─────────────────────────────────────────────────────────────

const RSVP_TEXT =
  "Track every receipt as it happens. Small purchases add up fast — visibility is the first step to control. " +
  "Your category breakdown updates in real time as you log spending.";

export function ModuleFinance() {
  const [receipts, setReceipts] = useState<Receipt[]>(loadReceipts);
  const [tab,      setTab]      = useState<"receipts" | "breakdown">("receipts");

  const persist = (rs: Receipt[]) => { setReceipts(rs); saveReceipts(rs); };

  const addReceipt  = (r: Receipt) => persist([r, ...receipts]);
  const delReceipt  = (id: string) => persist(receipts.filter((r) => r.id !== id));

  // Current month totals
  const thisMonth = todayISO().slice(0, 7);
  const monthRecs = receipts.filter((r) => r.date.startsWith(thisMonth));
  const monthTotal = monthRecs.reduce((s, r) => s + r.amount, 0);

  return (
    <div className="flex flex-col h-full">

      {/* ── Header ── */}
      <div className="px-8 py-6 border-b border-border/30">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground/80">Finance</h1>
            <p className="text-xs text-muted-foreground/50 mt-0.5 font-mono">
              Receipt tracker · {monthLabel(thisMonth)}
            </p>
          </div>

          {/* Month total */}
          <div className="flex flex-col items-end gap-0.5">
            <div className="flex items-center gap-1.5 text-foreground/60">
              <TrendingDown className="w-3.5 h-3.5 text-red-400/60" />
              <span className="text-2xl font-bold font-mono tabular-nums">
                {fmt(monthTotal)}
              </span>
            </div>
            <span className="text-[10px] font-mono text-muted-foreground/30">this month</span>
          </div>
        </div>

        {/* RSVP */}
        <div className="mt-4">
          <RSVP text={RSVP_TEXT} />
        </div>
      </div>

      {/* ── Add form ── */}
      <div className="px-8 py-4 border-b border-border/20">
        <AddForm onAdd={addReceipt} />
      </div>

      {/* ── Tabs ── */}
      <div className="flex gap-1 px-8 pt-4 border-b border-border/20 pb-0">
        {(["receipts", "breakdown"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`
              px-3 py-1.5 text-xs font-mono font-semibold capitalize rounded-t-lg
              border-b-2 transition-all duration-150
              ${tab === t
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground/50 hover:text-muted-foreground"
              }
            `}
          >
            {t}
          </button>
        ))}
      </div>

      {/* ── Content ── */}
      <div className="flex-1 overflow-y-auto px-8 py-4">
        {tab === "receipts" && (
          receipts.length === 0 ? (
            <p className="text-xs font-mono text-muted-foreground/30 text-center py-8">
              No receipts yet — add your first above
            </p>
          ) : (
            <AnimatePresence>
              {receipts.map((r) => (
                <ReceiptRow key={r.id} r={r} onDelete={() => delReceipt(r.id)} />
              ))}
            </AnimatePresence>
          )
        )}
        {tab === "breakdown" && (
          receipts.length === 0 ? (
            <p className="text-xs font-mono text-muted-foreground/30 text-center py-8">
              Add receipts to see your breakdown
            </p>
          ) : (
            <div className="py-2">
              <Breakdown receipts={receipts} />
            </div>
          )
        )}
      </div>
    </div>
  );
}
