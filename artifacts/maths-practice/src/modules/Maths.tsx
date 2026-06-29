// ═══════════════════════════════════════════════════════════════════════════
// MODULE: Maths
// Mental arithmetic quiz — minimal floating-capsule controls.
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Flame, Delete, CornerDownLeft } from "lucide-react";
import { RSVP } from "@/components/RSVP";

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
const DIFFICULTY_TIMER_MS = 20000;

// ─── Question Generation ──────────────────────────────────────────────────────

export function generateQuestion(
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

  // ── Capsule + timer state ────────────────────────────────────────────────
  const [difficultyVisible, setDifficultyVisible] = useState(false);
  const [timerProgress, setTimerProgress] = useState(1);
  const [hoveredDiff, setHoveredDiff] = useState<Difficulty | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const capsuleRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });

  // ── Init ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    setQuestion(generateQuestion("easy", "add", customDigits));
  }, []);

  // ── Timer logic ────────────────────────────────────────────────────────────
  const clearTimer = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  }, []);

  const startDifficultyTimer = useCallback(() => {
    clearTimer();
    setDifficultyVisible(true);
    setTimerProgress(1);

    const start = Date.now();
    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - start;
      const remaining = Math.max(0, 1 - elapsed / DIFFICULTY_TIMER_MS);
      setTimerProgress(remaining);
      if (remaining <= 0) {
        setDifficultyVisible(false);
        clearTimer();
      }
    }, 50);
  }, [clearTimer]);

  const resetDifficultyTimer = useCallback(() => {
    if (difficultyVisible) startDifficultyTimer();
  }, [difficultyVisible, startDifficultyTimer]);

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
    if (e.key === "Backspace") handleKey("⌫");
    else if (e.key === "Enter") handleKey("↵");
    else if (/^[0-9]$/.test(e.key)) handleKey(e.key);
  }, [handleKey]);

  // ── Click-and-drag on capsule ───────────────────────────────────────────
  const handleCapsulePointerDown = (e: React.PointerEvent) => {
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    setIsDragging(false);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleCapsulePointerMove = (e: React.PointerEvent) => {
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.sqrt(dx * dx + dy * dy) > 6) setIsDragging(true);
  };

  const handleCapsulePointerUp = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setIsDragging(false);

    const elements = document.elementsFromPoint(e.clientX, e.clientY);
    const btn = elements.find(el => el.hasAttribute("data-op") || el.hasAttribute("data-diff"));
    if (btn) {
      const op = btn.getAttribute("data-op") as Operation | null;
      const diff = btn.getAttribute("data-diff") as Difficulty | null;
      if (op) handleOperationChange(op);
      if (diff) handleDifficultyChange(diff);
    }
  };

  // ── Render helpers ───────────────────────────────────────────────────────
  const opBtnClass = (active: boolean) =>
    `w-10 h-9 rounded-lg text-base font-bold font-mono transition-all duration-150 select-none ${
      active
        ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
        : "text-muted-foreground hover:text-foreground hover:bg-white/5"
    }`;

  const diffBtnClass = (active: boolean) =>
    `px-3 h-9 rounded-lg text-[11px] font-semibold tracking-wide capitalize transition-all duration-150 select-none ${
      active
        ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
        : "text-muted-foreground hover:text-foreground hover:bg-white/5"
    }`;

  if (!question) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-background">
        <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const displayColor = input.length > 0 ? "text-foreground" : "text-muted-foreground/30";

  return (
    <div className="min-h-[100dvh] w-full bg-background flex flex-col items-center pt-6 pb-8 px-4 selection:bg-primary/30">

      {/* Hidden keyboard input */}
      <input autoFocus value="" onChange={() => {}} onKeyDown={handleInputKeyDown} aria-hidden className="sr-only" readOnly={false} />

      {/* ── Compact score/streak ── */}
      <div className="w-full max-w-sm flex justify-end gap-4 mb-3 text-xs font-mono text-muted-foreground/30">
        <span>{score}</span>
        <span className={streak >= 3 ? "text-amber-500" : ""}>
          {streak >= 3 && <Flame className="w-3 h-3 inline fill-amber-500 mr-0.5" />}
          {streak}
        </span>
      </div>

      {/* ── Floating control capsule ── */}
      <div className="flex justify-center mb-6">
        <div
          ref={capsuleRef}
          className="relative inline-flex items-center bg-background/85 backdrop-blur-2xl border border-white/[0.06] rounded-full px-2 py-1.5 shadow-[0_4px_24px_rgba(0,0,0,0.4),0_0_0_1px_rgba(255,255,255,0.03)]"
          onPointerDown={handleCapsulePointerDown}
          onPointerMove={handleCapsulePointerMove}
          onPointerUp={handleCapsulePointerUp}
        >
          {/* Operations */}
          <div className="flex gap-0.5">
            {OPERATIONS.map(op => (
              <button
                key={op}
                data-op={op}
                data-testid={`btn-operation-${op}`}
                onClick={() => !isDragging && handleOperationChange(op)}
                className={opBtnClass(operation === op)}
              >
                {OP_LABEL[op]}
              </button>
            ))}
          </div>

          {/* Divider */}
          <div className="w-px h-5 bg-white/10 mx-1.5 flex-shrink-0" />

          {/* Difficulty — slides out */}
          <AnimatePresence>
            {difficultyVisible && (
              <motion.div
                initial={{ x: 20, opacity: 0, scale: 0.95 }}
                animate={{ x: 0, opacity: 1, scale: 1 }}
                exit={{ x: 20, opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="flex items-center gap-0.5"
                onMouseEnter={resetDifficultyTimer}
              >
                {(["easy", "medium", "hard", "custom"] as Difficulty[]).map(level => (
                  <div key={level} className="relative">
                    <button
                      data-diff={level}
                      data-testid={`btn-difficulty-${level}`}
                      onClick={() => !isDragging && handleDifficultyChange(level)}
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
              </motion.div>
            )}
          </AnimatePresence>

          {/* Timer bar */}
          {difficultyVisible && (
            <div className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full overflow-hidden">
              <div
                className="h-full bg-primary/50 rounded-full transition-all duration-100 ease-linear"
                style={{ width: `${timerProgress * 100}%` }}
              />
            </div>
          )}
        </div>
      </div>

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

      {/* ── RSVP description ── */}
      <div className="w-full max-w-sm mt-8 pb-4">
        <RSVP
          text="Mental arithmetic practice. Addition, subtraction, multiplication, and division. Pick a difficulty. Type your answer. Build your streak."
          wpm={220}
          className="opacity-40 hover:opacity-70 transition-opacity duration-300"
        />
      </div>
    </div>
  );
}
