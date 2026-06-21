import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Flame, Brain, Trophy } from "lucide-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";

type Difficulty = "easy" | "medium" | "hard";

interface Question {
  a: number;
  b: number;
  answer: number;
  options: number[];
}

function generateQuestion(level: Difficulty): Question {
  let max = 20;
  if (level === "medium") max = 100;
  if (level === "hard") max = 500;

  const a = Math.floor(Math.random() * max);
  const b = Math.floor(Math.random() * max);

  return {
    a,
    b,
    answer: a + b,
    options: shuffle([
      a + b,
      a + b + Math.floor(Math.random() * 10 + 1),
      a + b - Math.floor(Math.random() * 10 + 1),
      a + b + Math.floor(Math.random() * 20 + 11),
    ]),
  };
}

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

const queryClient = new QueryClient();

function MathsPractice() {
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [question, setQuestion] = useState<Question | null>(null);
  
  // Track feedback for button styling during the delay
  const [feedback, setFeedback] = useState<{
    status: "correct" | "wrong" | null;
    selectedOption: number | null;
  }>({ status: null, selectedOption: null });

  // Initialize first question
  useEffect(() => {
    setQuestion(generateQuestion(difficulty));
  }, []);

  const handleDifficultyChange = (level: Difficulty) => {
    if (level === difficulty) return;
    setDifficulty(level);
    setStreak(0);
    setQuestion(generateQuestion(level));
    setFeedback({ status: null, selectedOption: null });
  };

  const handleOptionClick = (option: number) => {
    if (feedback.status || !question) return; // Prevent clicking while animating

    const isCorrect = option === question.answer;

    setFeedback({
      status: isCorrect ? "correct" : "wrong",
      selectedOption: option,
    });

    if (isCorrect) {
      setScore((s) => s + 1);
      setStreak((s) => s + 1);
    } else {
      setStreak(0);
    }

    setTimeout(() => {
      setQuestion(generateQuestion(difficulty));
      setFeedback({ status: null, selectedOption: null });
    }, 600); // Wait for flash animation
  };

  if (!question) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-background">
        <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] w-full bg-background flex flex-col items-center py-12 px-4 selection:bg-primary/30">
      
      {/* Header / Stats */}
      <div className="w-full max-w-2xl flex justify-between items-start mb-12">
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
            initial={{ scale: 1.2, color: "hsl(var(--primary))" }}
            animate={{ scale: 1, color: "hsl(var(--foreground))" }}
            data-testid="score"
          >
            <span className="text-sm text-muted-foreground font-medium uppercase tracking-wider">Score</span>
            <span className="text-2xl font-bold font-mono">{score}</span>
          </motion.div>
          
          <motion.div 
            className="flex flex-col items-center"
            key={streak}
            initial={{ scale: 1.2, color: streak > 0 ? "#10b981" : "hsl(var(--destructive))" }}
            animate={{ scale: 1, color: streak >= 3 ? "#f59e0b" : "hsl(var(--foreground))" }}
            data-testid="streak"
          >
            <span className="text-sm text-muted-foreground font-medium uppercase tracking-wider flex items-center gap-1">
              Streak {streak >= 3 && <Flame className="w-3 h-3 text-amber-500 fill-amber-500" />}
            </span>
            <span className={`text-2xl font-bold font-mono ${streak >= 3 ? 'text-amber-500' : ''}`}>
              {streak}
            </span>
          </motion.div>
        </div>
      </div>

      {/* Difficulty Selector */}
      <div className="flex gap-2 mb-16 p-1 bg-secondary rounded-xl shadow-inner">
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
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.2 }}
          className="mb-16 text-center"
        >
          <h2 className="text-7xl md:text-9xl font-bold font-mono tracking-tighter text-foreground drop-shadow-md">
            {question.a} <span className="text-primary">+</span> {question.b}
          </h2>
        </motion.div>
      </AnimatePresence>

      {/* Options Grid */}
      <div className="w-full max-w-md grid grid-cols-2 gap-4">
        {question.options.map((option, index) => {
          let btnStateClass = "bg-secondary border-secondary-border hover:bg-secondary/80 text-foreground";
          
          if (feedback.status) {
            if (option === question.answer) {
              btnStateClass = "bg-emerald-500 text-white shadow-[0_0_20px_rgba(16,185,129,0.4)] border-emerald-400 z-10 scale-[1.02]";
            } else if (feedback.selectedOption === option && feedback.status === "wrong") {
              btnStateClass = "bg-destructive text-white shadow-[0_0_20px_rgba(239,68,68,0.4)] border-red-400 z-10 scale-[0.98]";
            } else {
              btnStateClass = "bg-secondary/50 text-muted-foreground opacity-50 scale-[0.98]";
            }
          }

          return (
            <motion.button
              key={`${question.a}-${question.b}-${index}`}
              data-testid={`answer-option-${index}`}
              onClick={() => handleOptionClick(option)}
              disabled={!!feedback.status}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={!feedback.status ? { scale: 1.03 } : {}}
              whileTap={!feedback.status ? { scale: 0.95 } : {}}
              transition={{ 
                duration: 0.2, 
                delay: feedback.status ? 0 : index * 0.05 
              }}
              className={`
                relative h-24 md:h-32 text-3xl md:text-4xl font-mono font-bold rounded-2xl border-b-4 
                transition-colors duration-150 flex items-center justify-center
                ${btnStateClass}
                ${!feedback.status ? "active:border-b-0 active:translate-y-1" : ""}
              `}
            >
              {option}
            </motion.button>
          );
        })}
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