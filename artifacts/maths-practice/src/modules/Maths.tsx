// ═══════════════════════════════════════════════════════════════════════════
// MODULE: Maths
// Mental arithmetic quiz — types, question generation, and the game component.
// ═══════════════════════════════════════════════════════════════════════════

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Flame, Brain, Delete, CornerDownLeft } from "lucide-react";
import { RSVP } from "@/components/RSVP";

// ─── Types ────────────────────────────────────────────────────────────────────

export type Difficulty = "easy" | "medium" | "hard";
export type Operation  = "add" | "subtract" | "multiply" | "divide";

export interface Question {
  a: number;
  b: number;
  answer: number;
  operation: Operation;
}

// ─── Operation Metadata ───────────────────────────────────────────────────────
// Symbols rendered in the question display and the operation selector buttons.

const OP_SYMBOL: Record<Operation, string> = {
  add:      "+",
  subtract: "−",
  multiply: "×",
  divide:   "÷",
};

const OP_LABEL: Record<Operation, string> = {
  add:      "+",
  subtract: "−",
  multiply: "×",
  divide:   "÷",
};

// ─── Question Generation ──────────────────────────────────────────────────────
// Each operation scales with difficulty. Division always produces clean integer
// answers (divisor × result = dividend) so no remainders appear.

export function generateQuestion(level: Difficulty, operation: Operation): Question {
  let a: number, b: number, answer: number;

  if (operation === "add") {
    const max = level === "easy" ? 20 : level === "medium" ? 100 : 500;
    a = Math.floor(Math.random() * max);
    b = Math.floor(Math.random() * max);
    answer = a + b;
  } else if (operation === "subtract") {
    const max = level === "easy" ? 20 : level === "medium" ? 100 : 500;
    a = Math.floor(Math.random() * max);
    b = Math.floor(Math.random() * (a + 1)); // b ≤ a so answer ≥ 0
    answer = a - b;
  } else if (operation === "multiply") {
    const max = level === "easy" ? 10 : level === "medium" ? 12 : 20;
    a = Math.floor(Math.random() * max) + 1;
    b = Math.floor(Math.random() * max) + 1;
    answer = a * b;
  } else {
    const maxDivisor = level === "easy" ? 10 : level === "medium" ? 12 : 20;
    const maxResult  = level === "easy" ? 10 : level === "medium" ? 12 : 20;
    b      = Math.floor(Math.random() * (maxDivisor - 1)) + 2; // divisor 2..max
    answer = Math.floor(Math.random() * maxResult) + 1;        // result  1..max
    a      = b * answer;
  }

  return { a, b, answer, operation };
}

// ─── Constants ────────────────────────────────────────────────────────────────

// Numpad layout (iteration 2: replaced multiple-choice buttons with a numpad)
const NUMPAD_KEYS = [
  ["7", "8", "9"],
  ["4", "5", "6"],
  ["1", "2", "3"],
  ["⌫", "0", "↵"],
];

// Operation order shown in the selector (iteration 3: added all four operations)
const OPERATIONS: Operation[] = ["add", "subtract", "multiply", "divide"];

// ─── MathsPractice Component ──────────────────────────────────────────────────

export function MathsPractice() {

  // ── State ──────────────────────────────────────────────────────────────────
  // score  — cumulative correct answers this session
  // streak — consecutive correct answers; resets on wrong answer
  // (iteration 1: score + streak tracking with animated counters)

  const [score,      setScore]      = useState(0);
  const [streak,     setStreak]     = useState(0);
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [operation,  setOperation]  = useState<Operation>("add");
  const [question,   setQuestion]   = useState<Question | null>(null);
  const [input,      setInput]      = useState("");

  // feedback — drives the green/red flash and shake animation after each answer
  // (iteration 1: correct/wrong visual feedback before advancing)
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);

  // ── Initialisation ─────────────────────────────────────────────────────────

  useEffect(() => {
    setQuestion(generateQuestion("easy", "add"));
  }, []);

  // ── Core Game Logic ────────────────────────────────────────────────────────

  const nextQuestion = useCallback((diff: Difficulty, op: Operation) => {
    setQuestion(generateQuestion(diff, op));
    setInput("");
    setFeedback(null);
  }, []);

  const submit = useCallback(
    (currentInput: string) => {
      if (!question || feedback || currentInput === "") return;

      const isCorrect = parseInt(currentInput, 10) === question.answer;
      setFeedback(isCorrect ? "correct" : "wrong");

      if (isCorrect) {
        setScore((s) => s + 1);
        setStreak((s) => s + 1);
      } else {
        setStreak(0);
      }

      // Hold the feedback flash for 600 ms then advance
      setTimeout(() => nextQuestion(difficulty, operation), 600);
    },
    [question, feedback, difficulty, operation, nextQuestion]
  );

  // ── Numpad Input Handler ───────────────────────────────────────────────────
  // Shared by both the on-screen numpad and the physical keyboard bridge below.
  // (iteration 2: numpad replacing multiple-choice options)

  const handleKey = useCallback(
    (key: string) => {
      if (feedback) return;
      if (key === "⌫") {
        setInput((v) => v.slice(0, -1));
      } else if (key === "↵") {
        submit(input);
      } else if (/^[0-9]$/.test(key) && input.length < 6) {
        setInput((v) => v + key);
      }
    },
    [feedback, input, submit]
  );

  // ── Physical Keyboard Bridge ───────────────────────────────────────────────
  // A hidden <input> with autoFocus captures keyboard events immediately on
  // page load, including inside iframes, without requiring a prior mouse click.
  // (iteration 4: reliable keyboard input without needing to click the page first)

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      e.preventDefault(); // keep native value empty; our state owns the display
    },
    []
  );

  const handleInputKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      e.preventDefault(); // prevent native caret movement / value changes
      if (e.key === "Backspace")       handleKey("⌫");
      else if (e.key === "Enter")      handleKey("↵");
      else if (/^[0-9]$/.test(e.key)) handleKey(e.key);
    },
    [handleKey]
  );

  // ── Selector Handlers ──────────────────────────────────────────────────────

  const handleDifficultyChange = (level: Difficulty) => {
    if (level === difficulty) return;
    setDifficulty(level);
    setStreak(0);
    nextQuestion(level, operation);
  };

  // (iteration 3: operation switching — resets streak, generates new question)
  const handleOperationChange = (op: Operation) => {
    if (op === operation) return;
    setOperation(op);
    setStreak(0);
    nextQuestion(difficulty, op);
  };

  // ── Loading Guard ──────────────────────────────────────────────────────────

  if (!question) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-background">
        <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const displayColor =
    input.length > 0 ? "text-foreground" : "text-muted-foreground/30";

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-[100dvh] w-full bg-background flex flex-col items-center py-8 px-4 selection:bg-primary/30">

      {/* Keyboard bridge — hidden, always focused (iteration 4) */}
      <input
        autoFocus
        value=""
        onChange={handleInputChange}
        onKeyDown={handleInputKeyDown}
        aria-hidden="true"
        className="sr-only"
        readOnly={false}
      />

      {/* ── Header: branding + live score / streak counters (iteration 1) ── */}
      <div className="w-full max-w-sm flex justify-between items-start mb-8">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold tracking-tight flex items-center gap-2 text-foreground/90">
            <Brain className="w-6 h-6 text-primary" /> Maths Practice
          </h1>
          <p className="text-sm text-muted-foreground font-mono">Mental Arithmetic</p>
        </div>

        <div className="flex gap-6 items-center">
          {/* Score counter — animates on each increment */}
          <motion.div
            className="flex flex-col items-center"
            key={`score-${score}`}
            initial={{ scale: 1.3, color: "hsl(var(--primary))" }}
            animate={{ scale: 1,   color: "hsl(var(--foreground))" }}
            data-testid="score"
          >
            <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Score</span>
            <span className="text-2xl font-bold font-mono">{score}</span>
          </motion.div>

          {/* Streak counter — fire icon appears at 3+ consecutive correct */}
          <motion.div
            className="flex flex-col items-center"
            key={`streak-${streak}`}
            initial={{ scale: 1.3 }}
            animate={{ scale: 1 }}
            data-testid="streak"
          >
            <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider flex items-center gap-1">
              Streak {streak >= 3 && <Flame className="w-3 h-3 text-amber-500 fill-amber-500" />}
            </span>
            <span className={`text-2xl font-bold font-mono ${streak >= 3 ? "text-amber-500" : ""}`}>
              {streak}
            </span>
          </motion.div>
        </div>
      </div>

      {/* ── Operation selector: + − × ÷ (iteration 3) ── */}
      <div className="flex gap-2 mb-3 p-1 bg-secondary rounded-xl shadow-inner">
        {OPERATIONS.map((op) => (
          <button
            key={op}
            data-testid={`btn-operation-${op}`}
            onClick={() => handleOperationChange(op)}
            className={`w-12 h-10 rounded-lg text-lg font-bold font-mono transition-all duration-200 ${
              operation === op
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
                : "text-muted-foreground hover:text-foreground hover:bg-white/5"
            }`}
          >
            {OP_LABEL[op]}
          </button>
        ))}
      </div>

      {/* ── Difficulty selector: easy / medium / hard (iteration 1) ── */}
      <div className="flex gap-2 mb-8 p-1 bg-secondary rounded-xl shadow-inner">
        {(["easy", "medium", "hard"] as Difficulty[]).map((level) => (
          <button
            key={level}
            data-testid={`btn-difficulty-${level}`}
            onClick={() => handleDifficultyChange(level)}
            className={`px-5 py-2 rounded-lg text-sm font-semibold tracking-wide capitalize transition-all duration-200 ${
              difficulty === level
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
                : "text-muted-foreground hover:text-foreground hover:bg-white/5"
            }`}
          >
            {level}
          </button>
        ))}
      </div>

      {/* ── Question display — slides in/out on each new question (iteration 1) ── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${question.a}-${question.operation}-${question.b}`}
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y:   0 }}
          exit={{    opacity: 0, y:  16 }}
          transition={{ duration: 0.18 }}
          className="mb-6 text-center"
        >
          <h2 className="text-6xl md:text-8xl font-bold font-mono tracking-tighter text-foreground drop-shadow-md">
            {question.a}{" "}
            <span className="text-primary">{OP_SYMBOL[question.operation]}</span>{" "}
            {question.b}
          </h2>
        </motion.div>
      </AnimatePresence>

      {/* ── Answer display box ─────────────────────────────────────────────────
           • Shows typed digits and a blinking cursor (iteration 3)
           • Shakes on wrong answer; flashes green/red (iteration 1)          ── */}
      <motion.div
        key={feedback ?? "input"}
        animate={feedback === "wrong" ? { x: [0, -8, 8, -6, 6, 0] } : { x: 0 }}
        transition={{ duration: 0.35 }}
        className={`
          mb-6 w-full max-w-sm h-16 flex items-center justify-center gap-0.5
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
        {/* Blinking cursor signals the box is ready for keyboard input (iteration 3) */}
        {!feedback && (
          <span
            className="inline-block w-[3px] h-[1.1em] bg-primary rounded-full align-middle animate-[blink_1s_step-end_infinite]"
            aria-hidden="true"
          />
        )}
      </motion.div>

      {/* ── Numpad ─────────────────────────────────────────────────────────────
           Replaced multiple-choice answer buttons (iteration 2).
           Hover scale removed so clicks register even mid-mouse-movement
           (iteration 4); only whileTap gives tactile press feedback.         ── */}
      <div className="w-full max-w-sm grid grid-rows-4 gap-3">
        {NUMPAD_KEYS.map((row, rowIndex) => (
          <div key={rowIndex} className="grid grid-cols-3 gap-3">
            {row.map((key) => {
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
                    h-16 rounded-2xl text-xl font-bold font-mono
                    flex items-center justify-center
                    border-b-4 transition-colors duration-150
                    active:border-b-0 active:translate-y-1
                    disabled:opacity-40
                    ${isSubmit
                      ? "bg-primary text-primary-foreground border-primary/60 hover:bg-primary/90"
                      : isDelete
                      ? "bg-secondary/80 text-muted-foreground border-border hover:bg-secondary"
                      : "bg-secondary text-foreground border-border hover:bg-secondary/70"
                    }
                  `}
                >
                  {isDelete  ? <Delete         className="w-5 h-5" /> :
                   isSubmit  ? <CornerDownLeft  className="w-5 h-5" /> :
                   key}
                </motion.button>
              );
            })}
          </div>
        ))}
      </div>

      {/* ── Module description — displayed via RSVP (iteration 5) ── */}
      <div className="w-full max-w-sm mt-10 pb-4">
        <RSVP
          text="Mental arithmetic practice. Addition, subtraction, multiplication, and division. Pick a difficulty. Type your answer. Build your streak."
          wpm={220}
          className="opacity-40 hover:opacity-70 transition-opacity duration-300"
        />
      </div>

    </div>
  );
}
