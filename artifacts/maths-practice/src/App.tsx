import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Flame, Brain, Delete, CornerDownLeft } from "lucide-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";

type Difficulty = "easy" | "medium" | "hard";

interface Question {
  a: number;
  b: number;
  answer: number;
}

function generateQuestion(level: Difficulty): Question {
  let max = 20;
  if (level === "medium") max = 100;
  if (level === "hard") max = 500;

  const a = Math.floor(Math.random() * max);
  const b = Math.floor(Math.random() * max);

  return { a, b, answer: a + b };
}

const queryClient = new QueryClient();

const NUMPAD_KEYS = [
  ["7", "8", "9"],
  ["4", "5", "6"],
  ["1", "2", "3"],
  ["⌫", "0", "↵"],
];

function MathsPractice() {
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [question, setQuestion] = useState<Question | null>(null);
  const [input, setInput] = useState("");
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);

  useEffect(() => {
    setQuestion(generateQuestion("easy"));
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

      setTimeout(() => {
        setQuestion(generateQuestion(difficulty));
        setInput("");
        setFeedback(null);
      }, 600);
    },
    [question, feedback, difficulty]
  );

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

  // Physical keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Backspace") handleKey("⌫");
      else if (e.key === "Enter") handleKey("↵");
      else if (/^[0-9]$/.test(e.key)) handleKey(e.key);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleKey]);

  const handleDifficultyChange = (level: Difficulty) => {
    if (level === difficulty) return;
    setDifficulty(level);
    setStreak(0);
    setInput("");
    setFeedback(null);
    setQuestion(generateQuestion(level));
  };

  if (!question) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-background">
        <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const displayColor =
    feedback === "correct"
      ? "text-emerald-400"
      : feedback === "wrong"
      ? "text-destructive"
      : input.length > 0
      ? "text-foreground"
      : "text-muted-foreground/30";

  const displayValue = input.length > 0 ? input : "?";

  return (
    <div className="min-h-[100dvh] w-full bg-background flex flex-col items-center py-10 px-4 selection:bg-primary/30">

      {/* Header */}
      <div className="w-full max-w-sm flex justify-between items-start mb-10">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold tracking-tight flex items-center gap-2 text-foreground/90">
            <Brain className="w-6 h-6 text-primary" /> Maths Practice
          </h1>
          <p className="text-sm text-muted-foreground font-mono">Mental Arithmetic</p>
        </div>

        <div className="flex gap-6 items-center">
          <motion.div
            className="flex flex-col items-center"
            key={score}
            initial={{ scale: 1.3, color: "hsl(var(--primary))" }}
            animate={{ scale: 1, color: "hsl(var(--foreground))" }}
            data-testid="score"
          >
            <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Score</span>
            <span className="text-2xl font-bold font-mono">{score}</span>
          </motion.div>

          <motion.div
            className="flex flex-col items-center"
            key={streak}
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

      {/* Difficulty */}
      <div className="flex gap-2 mb-10 p-1 bg-secondary rounded-xl shadow-inner">
        {(["easy", "medium", "hard"] as Difficulty[]).map((level) => (
          <button
            key={level}
            data-testid={`btn-difficulty-${level}`}
            onClick={() => handleDifficultyChange(level)}
            className={`px-6 py-2.5 rounded-lg text-sm font-semibold tracking-wide capitalize transition-all duration-200 ${
              difficulty === level
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
                : "text-muted-foreground hover:text-foreground hover:bg-white/5"
            }`}
          >
            {level}
          </button>
        ))}
      </div>

      {/* Question */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${question.a}-${question.b}`}
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.18 }}
          className="mb-6 text-center"
        >
          <h2 className="text-6xl md:text-8xl font-bold font-mono tracking-tighter text-foreground drop-shadow-md">
            {question.a} <span className="text-primary">+</span> {question.b}
          </h2>
        </motion.div>
      </AnimatePresence>

      {/* Answer display */}
      <motion.div
        key={feedback ?? "input"}
        animate={
          feedback === "wrong"
            ? { x: [0, -8, 8, -6, 6, 0] }
            : { x: 0 }
        }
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
        {input.length > 0 ? input : ""}
        {!feedback && (
          <span
            className="inline-block w-[3px] h-[1.1em] bg-primary rounded-full align-middle animate-[blink_1s_step-end_infinite]"
            aria-hidden="true"
          />
        )}
      </motion.div>

      {/* Numpad */}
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
                  whileHover={!feedback ? { scale: 1.04 } : {}}
                  whileTap={!feedback ? { scale: 0.93 } : {}}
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
                  {isDelete ? (
                    <Delete className="w-5 h-5" />
                  ) : isSubmit ? (
                    <CornerDownLeft className="w-5 h-5" />
                  ) : (
                    key
                  )}
                </motion.button>
              );
            })}
          </div>
        ))}
      </div>

    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <MathsPractice />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
