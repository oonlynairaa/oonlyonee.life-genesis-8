// ═══════════════════════════════════════════════════════════════════════════
// MODULE: Maths
// Mental arithmetic quiz — minimal floating-capsule controls.
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Flame, Delete, CornerDownLeft, MoreVertical } from "lucide-react";
import { CardSlot } from "@/components/CardSlots";
import { CompactCapsule } from "@/components/CompactCapsule";
import { requestOpenSettings } from "@/lib/settingsEvents";

// ─── Types ────────────────────────────────────────────────────────────────────

export type Difficulty = "easy" | "medium" | "hard" | "custom";
export type Operation  = "add" | "subtract" | "multiply" | "divide";

export interface Question {
  a: number;
  b: number;
  answer: number;
  operation: Operation;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const OP_SYMBOL: Record<Operation, string> = {
  add: "+", subtract: "−", multiply: "×", divide: "÷",
};
const OP_LABEL: Record<Operation, string> = {
  add: "+", subtract: "−", multiply: "×", divide: "÷",
};

const OPERATIONS: Operation[] = ["add", "subtract", "multiply", "divide"];

const NUMPAD_KEYS = [
  ["7", "8", "9"],
  ["4", "5", "6"],
  ["1", "2", "3"],
  ["⌫", "0", "↵"],
];

const CUSTOM_DIGITS_KEY = "petra-maths-custom-digits";

// ─── Question Generation ──────────────────────────────────────────────────────

function generateQuestion(
  level: Difficulty,
  operation: Operation,
  customDigits = 3
): Question {
  let a: number, b: number, answer: number;

  const maxFor = () => {
    if (level === "easy") return 20;
    if (level === "medium") return 100;
    if (level === "hard") return 500;
    const d = Math.max(1, Math.min(6, customDigits));
    return Math.pow(10, d) - 1;
  };

  const max = maxFor();

  if (operation === "add") {
    a = Math.floor(Math.random() * (max + 1));
    b = Math.floor(Math.random() * (max + 1));
    answer = a + b;
  } else if (operation === "subtract") {
    a = Math.floor(Math.random() * (max + 1));
    b = Math.floor(Math.random() * (a + 1));
    answer = a - b;
  } else if (operation === "multiply") {
    const factorMax = Math.max(2, Math.floor(Math.sqrt(max)));
    a = Math.floor(Math.random() * (factorMax - 1)) + 2;
    b = Math.floor(Math.random() * (factorMax - 1)) + 2;
    answer = a * b;
  } else {
    const maxDivisor = Math.max(2, Math.floor(Math.sqrt(max)));
    const maxResult  = Math.max(2, Math.floor(Math.sqrt(max)));
    b = Math.floor(Math.random() * (maxDivisor - 1)) + 2;
    answer = Math.floor(Math.random() * (maxResult - 1)) + 2;
    a = b * answer;
  }

  return { a, b, answer, operation };
}

// ─── Component ────────────────────────────────────────────────────────────────

export function MathsPractice() {
  // ── Core game state ──────────────────────────────────────────────────────
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [operation, setOperation] = useState<Operation>("add");
  const [question, setQuestion] = useState<Question | null>(null);
  const [input, setInput] = useState("");
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);

  const [customDigits, setCustomDigits] = useState(() =>
    Math.max(1, Math.min(6, parseInt(localStorage.getItem(CUSTOM_DIGITS_KEY) ?? "3", 10)))
  );

  const [hoveredDiff, setHoveredDiff] = useState<Difficulty | null>(null);

  // ── Init ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    setQuestion(generateQuestion("easy", "add", customDigits));
  }, []);

  // Difficulty is PERSISTENT chrome now (shown while the card is engaged, like every
  // other capsule in the app) — no timed reveal / auto-hide. These stay as no-ops so
  // the existing interaction handlers keep working.
  const startDifficultyTimer = useCallback(() => {}, []);
  const resetDifficultyTimer = useCallback(() => {}, []);

  // ── Game logic ───────────────────────────────────────────────────────────
  const nextQuestion = useCallback((diff: Difficulty, op: Operation) => {
    setQuestion(generateQuestion(diff, op, customDigits));
    setInput("");
    setFeedback(null);
  }, [customDigits]);

  const submit = useCallback((currentInput: string) => {
    if (!question || feedback || currentInput === "") return;
    const isCorrect = parseInt(currentInput, 10) === question.answer;
    setFeedback(isCorrect ? "correct" : "wrong");
    if (isCorrect) { setScore(s => s + 1); setStreak(s => s + 1); }
    else setStreak(0);
    setTimeout(() => nextQuestion(difficulty, operation), 600);
  }, [question, feedback, difficulty, operation, nextQuestion]);

  const handleKey = useCallback((key: string) => {
    if (feedback) return;
    if (key === "⌫") setInput(v => v.slice(0, -1));
    else if (key === "↵") submit(input);
    else if (/^[0-9]$/.test(key) && input.length < 6) setInput(v => v + key);
  }, [feedback, input, submit]);

  const handleOperationChange = useCallback((op: Operation) => {
    if (op === operation) return;
    setOperation(op);
    setStreak(0);
    nextQuestion(difficulty, op);
    startDifficultyTimer();
  }, [operation, difficulty, nextQuestion, startDifficultyTimer]);

  const handleDifficultyChange = useCallback((level: Difficulty) => {
    if (level === difficulty) return;
    setDifficulty(level);
    setStreak(0);
    nextQuestion(level, operation);
  }, [difficulty, operation, nextQuestion]);

  // Persist custom digits
  const handleCustomDigits = useCallback((d: number) => {
    const clamped = Math.max(1, Math.min(6, d));
    setCustomDigits(clamped);
    localStorage.setItem(CUSTOM_DIGITS_KEY, String(clamped));
    if (difficulty === "custom") nextQuestion("custom", operation);
  }, [difficulty, operation, nextQuestion]);

  // ── Keyboard bridge ──────────────────────────────────────────────────────
  const handleInputKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.key === "Backspace") handleKey("\u232b");
    else if (e.key === "Enter") handleKey("\u21b5");
    else if (/^[0-9]$/.test(e.key)) handleKey(e.key);
  }, [handleKey]);

  // ── Render helpers ───────────────────────────────────────────────────────
  // Pill selectors — one consistent language with every other capsule in the app:
  // font-mono, the standard active/inactive treatment, uniform pill geometry.
  const opBtnClass = (active: boolean) =>
    `w-9 h-8 flex items-center justify-center rounded-full text-sm font-mono font-semibold transition-all duration-200 select-none ${
      active
        ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30"
        : "text-muted-foreground/55 hover:text-foreground hover:bg-white/[0.05]"
    }`;

  const diffBtnClass = (active: boolean) =>
    `px-3 h-8 flex items-center rounded-full text-xs font-mono font-semibold capitalize transition-all duration-200 select-none ${
      active
        ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30"
        : "text-muted-foreground/55 hover:text-foreground hover:bg-white/[0.05]"
    }`;

  if (!question) {
    return (
      <div className="min-h-full flex items-center justify-center bg-background">
        <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const displayColor = input.length > 0 ? "text-foreground" : "text-muted-foreground/30";

  return (
    <div className="w-full flex flex-col items-center justify-center py-6 px-4 selection:bg-primary/30">

      {/* Hidden keyboard input */}
      <input autoFocus value="" onChange={() => {}} onKeyDown={handleInputKeyDown} aria-hidden className="sr-only" readOnly={false} />

      {/* Score/streak → floats to the LEFT of the card */}
      <CardSlot slot="left">
        <div className="h-9 bg-background/85 backdrop-blur-2xl border border-white/[0.07] rounded-full px-3 shadow-[0_4px_24px_rgba(0,0,0,0.4)] flex items-center gap-2">
          <span className="text-[10px] font-mono text-muted-foreground/45">{score}</span>
          <span className={`text-[10px] font-mono ${streak >= 3 ? "text-amber-500" : "text-muted-foreground/45"}`}>
            {streak >= 3 && <Flame className="w-2.5 h-2.5 inline fill-amber-500 mr-0.5" />}
            {streak}
          </span>
        </div>
      </CardSlot>

      {/* Operations + difficulty (modes) + settings → float TOP-RIGHT outside the card */}
      <CardSlot slot="top-right">
        {/* Operations capsule */}
        <div className="relative inline-flex items-center bg-background/85 backdrop-blur-2xl border border-white/[0.07] rounded-full p-1 shadow-[0_4px_24px_rgba(0,0,0,0.4)]">
          {/* Operations — can compact to a single pill (Settings → dev collapse-selection) */}
          <CompactCapsule
            id="maths-operation" ariaLabel="Operation" bare
            value={operation} onSelect={v => handleOperationChange(v as Operation)}
            options={OPERATIONS.map(op => ({ value: op, label: OP_LABEL[op] }))}
          >
            <div className="flex gap-0.5">
              {OPERATIONS.map(op => (
                <button
                  key={op}
                  data-op={op}
                  data-testid={`btn-operation-${op}`}
                  onClick={() => handleOperationChange(op)}
                  className={opBtnClass(operation === op)}
                >
                  {OP_LABEL[op]}
                </button>
              ))}
            </div>
          </CompactCapsule>

          {/* Difficulty — persistent chrome, in one language with the operations */}
          <div className="flex items-center gap-0.5 ml-1">
                {/* Divider between ops and diff */}
                <div className="w-px h-5 bg-white/10 mx-0.5 flex-shrink-0" />

                {(["easy", "medium", "hard", "custom"] as Difficulty[]).map(level => (
                  <div key={level} className="relative">
                    <button
                      data-diff={level}
                      data-testid={`btn-difficulty-${level}`}
                      onClick={() => handleDifficultyChange(level)}
                      onMouseEnter={() => { setHoveredDiff(level); resetDifficultyTimer(); }}
                      onMouseLeave={() => setHoveredDiff(null)}
                      className={diffBtnClass(difficulty === level)}
                    >
                      {level === "custom" ? `${customDigits}d` : level}
                    </button>

                    {/* Custom digit +/- popover */}
                    <AnimatePresence>
                      {level === "custom" && hoveredDiff === "custom" && (
                        <motion.div
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 4 }}
                          transition={{ duration: 0.12 }}
                          className="absolute top-full mt-1.5 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-background/95 backdrop-blur-xl border border-white/[0.06] rounded-lg px-1.5 py-1 shadow-lg shadow-black/40 z-50"
                        >
                          <button
                            onClick={(e) => { e.stopPropagation(); handleCustomDigits(customDigits - 1); }}
                            className="w-5 h-5 rounded text-[10px] font-mono text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
                          >
                            −
                          </button>
                          <span className="text-[10px] font-mono text-foreground min-w-[1rem] text-center">{customDigits}</span>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleCustomDigits(customDigits + 1); }}
                            className="w-5 h-5 rounded text-[10px] font-mono text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
                          >
                            +
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
          </div>
        </div>

        {/* settings shortcut */}
        <button
          onClick={requestOpenSettings}
          aria-label="Open settings"
          className="w-9 h-9 flex-shrink-0 rounded-full flex items-center justify-center bg-background/85 backdrop-blur-2xl border border-white/[0.07] shadow-[0_4px_24px_rgba(0,0,0,0.4)] text-muted-foreground/50 hover:text-foreground transition-colors"
        >
          <MoreVertical className="w-4 h-4" />
        </button>
      </CardSlot>

      {/* ── Question display ── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${question.a}-${question.operation}-${question.b}`}
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.18 }}
          className="mb-5 text-center"
        >
          <h2 className="text-6xl md:text-8xl font-bold font-mono tracking-tighter text-foreground drop-shadow-md">
            {question.a}{" "}
            <span className="text-primary">{OP_SYMBOL[question.operation]}</span>{" "}
            {question.b}
          </h2>
        </motion.div>
      </AnimatePresence>

      {/* ── Answer box ── */}
      <motion.div
        key={feedback ?? "input"}
        animate={feedback === "wrong" ? { x: [0, -8, 8, -6, 6, 0] } : { x: 0 }}
        transition={{ duration: 0.35 }}
        className={`
          mb-5 w-full max-w-sm h-16 flex items-center justify-center gap-0.5
          rounded-2xl border-2 font-mono font-bold text-4xl tracking-widest
          transition-colors duration-200
          ${feedback === "correct"
            ? "border-emerald-500 bg-emerald-500/10 text-emerald-400"
            : feedback === "wrong"
            ? "border-destructive bg-destructive/10 text-destructive"
            : "border-border bg-secondary/40 " + displayColor
          }
        `}
        data-testid="answer-display"
      >
        {input}
        {!feedback && (
          <span className="inline-block w-[3px] h-[1.1em] bg-primary rounded-full align-middle animate-[blink_1s_step-end_infinite]" aria-hidden />
        )}
      </motion.div>

      {/* ── Numpad ── */}
      <div className="w-full max-w-sm grid grid-rows-4 gap-3">
        {NUMPAD_KEYS.map((row, ri) => (
          <div key={ri} className="grid grid-cols-3 gap-3">
            {row.map(key => {
              const isSubmit = key === "↵";
              const isDelete = key === "⌫";
              return (
                <motion.button
                  key={key}
                  data-testid={`numpad-${key === "⌫" ? "backspace" : key === "↵" ? "enter" : key}`}
                  onClick={() => handleKey(key)}
                  disabled={!!feedback}
                  whileTap={!feedback ? { scale: 0.92 } : {}}
                  transition={{ duration: 0.1 }}
                  className={`
                    h-16 rounded-2xl text-xl font-bold font-mono flex items-center justify-center
                    border-b-4 transition-colors duration-150
                    active:border-b-0 active:translate-y-1 disabled:opacity-40
                    ${isSubmit
                      ? "bg-primary text-primary-foreground border-primary/60 hover:bg-primary/90"
                      : isDelete
                      ? "bg-secondary/80 text-muted-foreground border-border hover:bg-secondary"
                      : "bg-secondary text-foreground border-border hover:bg-secondary/70"
                    }
                  `}
                >
                  {isDelete ? <Delete className="w-5 h-5" /> :
                   isSubmit ? <CornerDownLeft className="w-5 h-5" /> :
                   key}
                </motion.button>
              );
            })}
          </div>
        ))}
      </div>

    </div>
  );
}
