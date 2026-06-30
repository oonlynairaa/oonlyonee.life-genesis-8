// ─── Exercise Module ──────────────────────────────────────────────────────────

import { useState } from "react";
import { RSVP } from "@/components/RSVP";
import { useHint } from "@/contexts/HintContext";
import { AnatomyBody } from "@/modules/AnatomyBody";

const GYM_DATA = [
  {
    group: "Push",
    color: "hsl(262 70% 60%)",
    hue: 262,
    exercises: ["Bench Press", "Incline DB Press", "Overhead Press", "Chest Fly", "Tricep Pushdown", "Skull Crushers"],
  },
  {
    group: "Pull",
    color: "hsl(200 70% 60%)",
    hue: 200,
    exercises: ["Deadlift", "Barbell Row", "Pull-ups", "Lat Pulldown", "Face Pull", "Bicep Curl"],
  },
  {
    group: "Legs",
    color: "hsl(28 75% 58%)",
    hue: 28,
    exercises: ["Squat", "Romanian Deadlift", "Leg Press", "Leg Curl", "Leg Extension", "Calf Raise"],
  },
  {
    group: "Core",
    color: "hsl(150 60% 52%)",
    hue: 150,
    exercises: ["Plank", "Hanging Leg Raise", "Cable Crunch", "Ab Wheel", "Russian Twist", "L-sit"],
  },
];

const CALISTHENICS_DATA = [
  {
    group: "Push",
    color: "hsl(262 70% 60%)",
    hue: 262,
    exercises: ["Push-ups", "Pike Push-up", "Archer Push-up", "Diamond Push-up", "Handstand Push-up", "Dips"],
  },
  {
    group: "Pull",
    color: "hsl(200 70% 60%)",
    hue: 200,
    exercises: ["Pull-ups", "Chin-ups", "Muscle-up", "Australian Row", "Front Lever Row", "Commando Pull-up"],
  },
  {
    group: "Legs",
    color: "hsl(28 75% 58%)",
    hue: 28,
    exercises: ["Squat", "Pistol Squat", "Jump Squat", "Lunges", "Step-ups", "Nordic Curl"],
  },
  {
    group: "Core",
    color: "hsl(150 60% 52%)",
    hue: 150,
    exercises: ["Plank", "L-sit", "Dragon Flag", "Hollow Body", "V-up", "Human Flag Tuck"],
  },
  {
    group: "Skills",
    color: "hsl(38 80% 55%)",
    hue: 38,
    exercises: ["Handstand", "Front Lever", "Back Lever", "Planche", "Human Flag", "Ring Work"],
  },
];

const GYM_RSVP =
  "Build strength progressively. Compound lifts form the foundation — squat, deadlift, bench, row, and press. " +
  "Track your working sets and aim to add weight or reps each session to drive adaptation.";

const CALISTHENICS_RSVP =
  "Master your bodyweight first. Progress through leverage and skill progressions — from basic push-ups to handstand push-ups, " +
  "from pull-ups to front levers. Consistency and body control are everything.";

type Tab = "gym" | "calisthenics" | "body";

function ExerciseGroup({
  group,
  exercises,
  hue,
}: {
  group:     string;
  exercises: string[];
  hue:       number;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <div
          className="w-1.5 h-1.5 rounded-full"
          style={{ background: `hsl(${hue} 65% 58%)` }}
        />
        <span
          className="text-[10px] font-mono uppercase tracking-widest font-semibold"
          style={{ color: `hsl(${hue} 55% 58%)` }}
        >
          {group}
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5 pl-3.5">
        {exercises.map((ex) => (
          <span
            key={ex}
            className="px-2 py-0.5 rounded-full text-[11px] font-mono text-muted-foreground/60 border border-border/40"
            style={{ background: `hsla(${hue} 60% 50% / 0.06)` }}
          >
            {ex}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ModuleExercise() {
  const hintOpen = useHint();
  const [tab, setTab] = useState<Tab>("gym");

  const data  = tab === "gym" ? GYM_DATA : CALISTHENICS_DATA;
  const rsvp  = tab === "gym" ? GYM_RSVP : CALISTHENICS_RSVP;

  return (
    <div className="flex flex-col h-full">
      {/* ── Header ── */}
      <div className="px-8 py-4 border-b border-border/30 flex-shrink-0">
        <div className="flex items-center justify-between gap-4 max-w-2xl mx-auto w-full">
          <div className="flex gap-1 bg-secondary/50 rounded-xl p-1">
            {(["gym", "calisthenics", "body"] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`
                  px-3 py-1.5 rounded-lg text-xs font-mono font-semibold capitalize
                  transition-all duration-200
                  ${tab === t
                    ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30"
                    : "text-muted-foreground hover:text-foreground"
                  }
                `}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {hintOpen && tab !== "body" && (
          <div className="mt-4">
            <RSVP text={rsvp} />
          </div>
        )}
      </div>

      {/* ── Content ── */}
      {tab === "body" ? (
        <AnatomyBody />
      ) : (
        <div className="flex-1 overflow-y-auto px-8 py-6">
          <div className="max-w-2xl mx-auto w-full flex flex-col gap-6">
            {data.map(({ group, exercises, hue }) => (
              <ExerciseGroup key={group} group={group} exercises={exercises} hue={hue} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
