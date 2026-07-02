// ─── Anatomy geometry + assets ───────────────────────────────────────────────
// Body spec (generalized-cylinder tubes + front muscle patches + seams) and the
// muscle-group metadata / icons. Consumed by AnatomyBody.tsx's wireframe engine.
// ─────────────────────────────────────────────────────────────────────────────

export type MuscleId =
  | "neck" | "shoulders" | "chest" | "back" | "abs" | "obliques"
  | "biceps" | "triceps" | "forearms" | "glutes" | "quads" | "hamstrings" | "calves";

export interface Section { x: number; y: number; z: number; rx: number; rz: number; fb?: number; }
export interface Tube { id: string; muscleIds: MuscleId[]; mirror?: boolean; radial: number; subdiv: number; sections: Section[]; }
export interface Patch { id: string; muscle: MuscleId; mirror?: boolean; dense?: boolean; outline: [number, number][]; }
export interface BodySpec { tubes: Tube[]; patches: Patch[]; seams: [number, number][][]; }

const S = (x: number, y: number, z: number, rx: number, rz: number, fb = 1): Section => ({ x, y, z, rx, rz, fb });

export const BODY: BodySpec = {
  tubes: [
    { id: "head", muscleIds: ["neck"], radial: 18, subdiv: 4, sections: [
      S(200,40,0,15,17), S(200,58,8,29,31,1.1), S(200,80,14,37,39,1.15), S(200,95,16,38,40,1.15), S(200,118,14,33,35,1.1), S(200,136,10,23,25) ] },
    { id: "neck", muscleIds: ["neck"], radial: 16, subdiv: 4, sections: [
      S(200,136,10,22,23), S(200,146,9,21,22,1.1), S(200,152,8,22,22,1.15), S(200,162,6,26,24,1.2), S(200,170,2,34,26,1.15) ] },
    { id: "torso", muscleIds: ["chest","back","abs","obliques","shoulders"], radial: 20, subdiv: 5, sections: [
      S(200,170,0,54,27,1.15), S(200,178,30,58,31,1.4), S(200,200,34,64,35,1.6), S(200,228,32,62,35,1.55), S(200,252,30,56,33,1.45),
      S(200,285,26,50,31,1.45), S(200,315,24,47,29,1.4), S(200,332,24,47,28,1.35), S(200,360,20,49,28,1.25), S(200,398,16,54,29,1.15) ] },
    { id: "pelvis", muscleIds: ["glutes","obliques","abs"], radial: 18, subdiv: 4, sections: [
      S(200,398,16,54,29,1.15), S(200,410,14,56,30,1.2), S(200,428,11,55,30,1.2), S(200,450,7,50,28,1.1), S(200,470,3,45,26) ] },
    { id: "upperArm", muscleIds: ["shoulders","biceps","triceps"], mirror: true, radial: 16, subdiv: 5, sections: [
      S(250,170,0,26,25,1.4), S(258,188,1,24,24,1.5), S(266,222,0,21,21,1.6), S(272,262,-2,18,18,1.5), S(276,288,-3,16,16,1.3), S(278,304,-4,14,14,1.15) ] },
    { id: "forearm", muscleIds: ["forearms"], mirror: true, radial: 16, subdiv: 4, sections: [
      S(278,304,-4,14,14,1.15), S(283,326,-3,17,17,1.45), S(287,352,-2,15,15,1.4), S(291,380,-2,12,12,1.25), S(294,398,-2,10,10,1.1), S(296,410,-2,9,9) ] },
    { id: "hand", muscleIds: ["forearms"], mirror: true, radial: 12, subdiv: 3, sections: [
      S(296,410,-2,9,9), S(298,426,0,12,8,1.1), S(300,446,1,13,7,1.1), S(301,463,2,10,5), S(302,472,2,6,4) ] },
    { id: "thigh", muscleIds: ["quads","hamstrings","glutes"], mirror: true, radial: 18, subdiv: 5, sections: [
      S(230,402,6,35,32,1.3), S(228,440,9,33,31,1.55), S(226,485,11,30,29,1.65), S(225,530,12,27,26,1.6), S(224,568,12,22,22,1.45), S(223,602,12,18,18,1.2) ] },
    { id: "shank", muscleIds: ["calves"], mirror: true, radial: 16, subdiv: 5, sections: [
      S(223,602,12,18,18,1.2), S(222,630,13,21,22,1.55), S(221,662,11,20,22,1.65), S(220,705,9,16,17,1.45), S(219,752,6,12,13,1.2), S(218,788,5,10,10,1.05), S(218,804,4,9,9) ] },
    { id: "foot", muscleIds: ["calves"], mirror: true, radial: 12, subdiv: 3, sections: [
      S(218,804,4,9,9), S(218,822,11,10,12,1.1), S(218,840,19,11,11,1.1), S(218,854,24,11,8), S(218,860,26,9,6) ] },
    // trapezius slope — the neck→shoulder ridge the silhouette was missing
    { id: "trap", muscleIds: ["back"], mirror: true, radial: 10, subdiv: 3, sections: [
      S(212,150,6,8,10,1.15), S(226,157,8,10,12,1.3), S(242,165,6,9,11,1.2), S(253,171,4,7,9) ] },
  ],
  patches: [
    { id: "pecR", muscle: "chest", dense: true, outline: [[204,186],[232,184],[252,194],[258,212],[252,232],[234,244],[210,246],[204,240],[204,210]] },
    { id: "pecL", muscle: "chest", dense: true, outline: [[196,186],[168,184],[148,194],[142,212],[148,232],[166,244],[190,246],[196,240],[196,210]] },
    { id: "deltoidR", muscle: "shoulders", dense: true, outline: [[246,170],[266,176],[278,196],[278,220],[266,228],[252,216],[246,194]] },
    { id: "deltoidL", muscle: "shoulders", dense: true, outline: [[154,170],[134,176],[122,196],[122,220],[134,228],[148,216],[154,194]] },
    { id: "absBlock", muscle: "abs", dense: true, outline: [[180,254],[220,254],[224,300],[222,344],[214,372],[200,380],[186,372],[178,344],[176,300]] },
    { id: "obliqueR", muscle: "obliques", dense: true, outline: [[224,260],[248,272],[252,304],[246,340],[232,366],[224,360],[222,316],[223,282]] },
    { id: "obliqueL", muscle: "obliques", dense: true, outline: [[176,260],[152,272],[148,304],[154,340],[168,366],[176,360],[178,316],[177,282]] },
    { id: "serratusR", muscle: "obliques", dense: true, outline: [[230,232],[248,240],[250,256],[240,260],[230,250],[226,240]] },
    { id: "serratusL", muscle: "obliques", dense: true, outline: [[170,232],[152,240],[150,256],[160,260],[170,250],[174,240]] },
    { id: "latR", muscle: "back", outline: [[252,212],[260,242],[254,274],[244,286],[242,256],[248,228]] },
    { id: "latL", muscle: "back", outline: [[148,212],[140,242],[146,274],[156,286],[158,256],[152,228]] },
    { id: "bicepsR", muscle: "biceps", dense: true, outline: [[260,224],[274,232],[277,264],[270,288],[260,288],[257,256],[258,234]] },
    { id: "bicepsL", muscle: "biceps", dense: true, outline: [[140,224],[126,232],[123,264],[130,288],[140,288],[143,256],[142,234]] },
    { id: "tricepsR", muscle: "triceps", outline: [[276,212],[286,232],[284,266],[276,288],[272,260],[274,232]] },
    { id: "tricepsL", muscle: "triceps", outline: [[124,212],[114,232],[116,266],[124,288],[128,260],[126,232]] },
    { id: "forearmR", muscle: "forearms", dense: true, outline: [[280,312],[294,328],[297,358],[291,386],[284,362],[280,336]] },
    { id: "forearmL", muscle: "forearms", dense: true, outline: [[120,312],[106,328],[103,358],[109,386],[116,362],[120,336]] },
    { id: "rectusFemorisR", muscle: "quads", dense: true, outline: [[228,420],[240,440],[238,500],[230,560],[222,588],[216,560],[218,500],[222,448]] },
    { id: "rectusFemorisL", muscle: "quads", dense: true, outline: [[172,420],[160,440],[162,500],[170,560],[178,588],[184,560],[182,500],[178,448]] },
    { id: "vastusMedR", muscle: "quads", dense: true, outline: [[214,520],[226,540],[224,575],[214,592],[208,575],[209,545]] },
    { id: "vastusMedL", muscle: "quads", dense: true, outline: [[186,520],[174,540],[176,575],[186,592],[192,575],[191,545]] },
    { id: "hamstringEdgeR", muscle: "hamstrings", outline: [[246,438],[252,500],[244,565],[238,558],[244,495]] },
    { id: "hamstringEdgeL", muscle: "hamstrings", outline: [[154,438],[148,500],[156,565],[162,558],[156,495]] },
    { id: "gluteEdgeR", muscle: "glutes", outline: [[244,404],[254,418],[252,442],[240,440],[238,418]] },
    { id: "gluteEdgeL", muscle: "glutes", outline: [[156,404],[146,418],[148,442],[160,440],[162,418]] },
    { id: "calfR", muscle: "calves", dense: true, outline: [[226,624],[238,648],[236,690],[226,722],[218,706],[217,660],[221,636]] },
    { id: "calfL", muscle: "calves", dense: true, outline: [[174,624],[162,648],[164,690],[174,722],[182,706],[183,660],[179,636]] },
    { id: "tibialisR", muscle: "calves", outline: [[210,642],[218,690],[216,748],[208,728],[206,680]] },
    { id: "tibialisL", muscle: "calves", outline: [[190,642],[182,690],[184,748],[192,728],[194,680]] },
    // ── added regions — traps, neck detail, kneecaps, inner thigh ──
    { id: "trapR", muscle: "back", outline: [[210,150],[230,158],[250,168],[254,178],[228,170],[208,159]] },
    { id: "trapL", muscle: "back", outline: [[190,150],[170,158],[150,168],[146,178],[172,170],[192,159]] },
    { id: "scmR", muscle: "neck", outline: [[204,126],[212,142],[216,156],[208,160],[202,144]] },
    { id: "scmL", muscle: "neck", outline: [[196,126],[188,142],[184,156],[192,160],[198,144]] },
    { id: "patellaR", muscle: "quads", outline: [[224,590],[232,598],[231,612],[221,616],[215,604],[218,594]] },
    { id: "patellaL", muscle: "quads", outline: [[176,590],[168,598],[169,612],[179,616],[185,604],[182,594]] },
    { id: "adductorR", muscle: "quads", outline: [[212,416],[221,462],[217,536],[209,516],[206,458]] },
    { id: "adductorL", muscle: "quads", outline: [[188,416],[179,462],[183,536],[191,516],[194,458]] },
  ],
  seams: [
    [[200,254],[200,380]], [[180,278],[220,278]], [[179,306],[221,306]], [[178,334],[222,334]], [[184,360],[216,360]],
    [[200,184],[200,250]], [[150,212],[250,212]], [[166,250],[234,250]], [[244,182],[210,192]], [[156,182],[190,192]],
    [[182,452],[180,560]], [[218,452],[220,560]], [[200,602],[200,624]], [[214,640],[214,720]], [[186,640],[186,720]],
  ],
};

// ── Muscle metadata (sidebar order + label anchors + info-panel blurbs) ───────
export const MUSCLES: { id: MuscleId; label: string; lx?: number; ly?: number; blurb?: string }[] = [
  { id: "neck",       label: "Neck",       lx: 200, ly: 158, blurb: "Sternocleidomastoid & deep flexors — head posture and stability. Trained with isometric holds and controlled bridges." },
  { id: "shoulders",  label: "Shoulders",  lx: 264, ly: 196, blurb: "Deltoids (anterior · lateral · posterior) — every press and raise. Overhead press, lateral raise, face pull." },
  { id: "chest",      label: "Chest",      lx: 226, ly: 214, blurb: "Pectoralis major — pressing and adduction. Bench press, dips, fly variations." },
  { id: "back",       label: "Back",       lx: 255, ly: 252, blurb: "Trapezius & latissimus dorsi — pulling, posture, carry strength. Rows, pull-ups, deadlifts." },
  { id: "abs",        label: "Abs",        lx: 200, ly: 320, blurb: "Rectus abdominis — trunk flexion and bracing. Planks, hanging leg raises, ab wheel." },
  { id: "obliques",   label: "Obliques",   lx: 238, ly: 312, blurb: "Internal & external obliques + serratus — rotation and anti-rotation. Twists, side planks, suitcase carries." },
  { id: "biceps",     label: "Biceps",     lx: 266, ly: 256, blurb: "Biceps brachii — elbow flexion and supination. Curls, chin-ups, rows." },
  { id: "triceps",    label: "Triceps",    lx: 282, ly: 250, blurb: "Triceps brachii — elbow extension, two-thirds of the upper arm. Pushdowns, skull crushers, dips." },
  { id: "forearms",   label: "Forearms",   lx: 290, ly: 352, blurb: "Flexors, extensors & brachioradialis — grip. Farmer carries, wrist work, dead hangs." },
  { id: "glutes",     label: "Glutes",     lx: 248, ly: 425, blurb: "Gluteus maximus & medius — hip extension and drive. Squats, hip thrusts, lunges." },
  { id: "quads",      label: "Quads",      lx: 226, ly: 500, blurb: "Quadriceps femoris + adductors — knee extension. Squats, leg press, split squats." },
  { id: "hamstrings", label: "Hamstrings", lx: 250, ly: 500, blurb: "Hamstrings — hip hinge and knee flexion. Romanian deadlifts, Nordic curls, leg curls." },
  { id: "calves",     label: "Calves",     lx: 226, ly: 682, blurb: "Gastrocnemius, soleus & tibialis — ankle drive and spring. Calf raises, tib raises, jump rope." },
];

// ── Sidebar icons (anatomical line glyphs, currentColor) ──────────────────────
const wrap = (inner: string) =>
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

export const MUSCLE_ICONS: Record<MuscleId, string> = {
  neck: wrap(`<path d="M9 3.5c0 1.6.3 3 1 4.2.6 1 1 2 1 3.3v1"/><path d="M15 3.5c0 1.6-.3 3-1 4.2-.6 1-1 2-1 3.3v1"/><path d="M8.5 9.5C7 10 5.5 10.7 4.5 12.2 3.5 13.7 3 16 3 18.5"/><path d="M15.5 9.5c1.5.5 3 1.2 4 2.7 1 1.5 1.5 3.8 1.5 6.3"/><path d="M9 20.5c.8-1.2 1.6-2.5 3-2.5s2.2 1.3 3 2.5"/>`),
  shoulders: wrap(`<circle cx="12" cy="6" r="2.5"/><path d="M5 19v-1a7 7 0 0 1 14 0v1"/><path d="M5 19a3.5 3.5 0 0 1-3-3"/><path d="M19 19a3.5 3.5 0 0 0 3-3"/>`),
  chest: wrap(`<path d="M5 6c2.5-1 4.7-1 7 0 2.3-1 4.5-1 7 0"/><path d="M12 6v5"/><path d="M12 7.5c-.7 3-2.8 4.7-5.3 4.7C4.9 12.2 4 11 4 9.4"/><path d="M12 7.5c.7 3 2.8 4.7 5.3 4.7C19.1 12.2 20 11 20 9.4"/><path d="M6 12.2c-.6 2.6-1 4.8-1.2 7.3"/><path d="M18 12.2c.6 2.6 1 4.8 1.2 7.3"/>`),
  back: wrap(`<path d="M12 2a2.5 2.5 0 0 0-2.5 2.5c0 1 .5 1.7.5 2.5"/><path d="M12 2a2.5 2.5 0 0 1 2.5 2.5c0 1-.5 1.7-.5 2.5"/><path d="M9 7c-1.2.6-2 1.8-2 3.2 0 1 .3 1.8.3 3"/><path d="M15 7c1.2.6 2 1.8 2 3.2 0 1-.3 1.8-.3 3"/><path d="M12 7v14"/><path d="M9.5 10.5 12 12l2.5-1.5"/><path d="M9.7 14 12 15.5l2.3-1.5"/><path d="M9.9 17.5 12 19l2.1-1.5"/>`),
  abs: wrap(`<path d="M7 3c-1.2 1.6-1.8 3.7-1.8 6.5 0 4 .9 8 2 11.5"/><path d="M17 3c1.2 1.6 1.8 3.7 1.8 6.5 0 4-.9 8-2 11.5"/><path d="M12 4v17"/><path d="M6.4 9h11.2"/><path d="M6.6 13.5h10.8"/><path d="M7.3 18h9.4"/>`),
  obliques: wrap(`<path d="M8 3c-1 2-1.4 4-1.2 6.5C7 13 6.4 16.5 5 21"/><path d="M16 3c1 2 1.4 4 1.2 6.5C15 13 15.6 16.5 17 21"/><path d="M9 9.5c1.5 1 4.5 1 6 0"/><path d="M8.4 13c1.8 1.1 5.4 1.1 7.2 0"/><path d="M8 16.5c1.9 1.1 6.1 1.1 8 0"/>`),
  biceps: wrap(`<path d="M7 21v-6.5a4.5 4.5 0 0 1 4.5-4.5c2.5 0 3.8-1.6 4.4-3.4"/><path d="M7 14.5c-1.7 0-3-1.3-3-3 0-1.4 1-2.6 2.4-2.9l4-1c1.6-.4 2.6-2 2.2-3.6"/><path d="M15.9 6.6c2 .5 3.5 2.1 3.9 4.1.5 2.7-1 5.3-3.5 6.2"/><path d="M17 21v-3"/>`),
  triceps: wrap(`<path d="M9 3c-1.2 1.6-1.7 3.6-1.5 5.6.2 2 .9 3.9.8 5.9-.1 1.6-.6 3.1-.3 4.7.2 1.2.8 2.3 1.9 2.8"/><path d="M9 3c1.4.6 2.3 2 2.7 3.5.4 1.6.3 3.3 0 4.9-.3 1.7-.7 3.4-.5 5.1.2 1.4.8 2.8 2 3.5"/><path d="M8.3 11.5c1.4.7 3 .8 4.5.3"/><path d="M9.6 17.2c1 .5 2.1.6 3.1.2"/>`),
  forearms: wrap(`<path d="M3 15a2.2 2.2 0 0 1 2.2-2.2H9.3"/><path d="M9.3 12.8a2.2 2.2 0 0 0 2.2-2.2V7"/><path d="M5.2 17.4a2.2 2.2 0 0 0 2.2 2.2q1.7 0 2.5-1.2a3.2 3.2 0 0 0 .5-1.7V7"/><circle cx="11.2" cy="5.6" r="2.5"/>`),
  glutes: wrap(`<path d="M12 5.5c-1.4-1.5-3.9-1.7-5.5-.1C4.7 7.2 4.3 10.3 5.3 12.9c.9 2.3 3 3.7 5 3c1-.4 1.6-1.4 1.7-2.7"/><path d="M12 5.5c1.4-1.5 3.9-1.7 5.5-.1c1.8 1.8 2.2 4.9 1.2 7.5c-.9 2.3-3 3.7-5 3c-1-.4-1.6-1.4-1.7-2.7"/><path d="M12 5.5v7.7"/><path d="M9.5 4.2c1.6-.8 3.4-.8 5 0"/>`),
  quads: wrap(`<path d="M9 3c-.6 2.4-.9 4.2-.7 6 .2 1.7 1 3.3 1 5.2 0 1.6-.6 3.1-.6 4.6"/><path d="M15 3c.6 2.4.9 4.2.7 6-.2 1.7-1 3.3-1 5.2 0 1.6.6 3.1.6 4.6"/><path d="M12 4c0 2.5-.4 4.6-.4 6.8 0 2.1.4 4 .4 6.1"/><path d="M9 3c1 .6 2 .6 3 .6s2 0 3-.6"/><path d="M8.4 18.8c.7.7 1.6 1.1 3.6 1.1s2.9-.4 3.6-1.1"/>`),
  hamstrings: wrap(`<path d="M9 2c-.5 3-.9 5.5-.6 8 .3 2.4 1.2 4.4 1.4 6.8.1 1.7-.1 3.4-.8 5.2"/><path d="M15 2c.5 3 .9 5.5.6 8-.3 2.4-1.2 4.4-1.4 6.8-.1 1.7.1 3.4.8 5.2"/><path d="M9.4 10c1.7 1 3.5 1 5.2 0"/><circle cx="12" cy="4" r="2"/>`),
  calves: wrap(`<path d="M9.5 3c-.6 2.2-.4 3.8.4 5.2 1 1.8 1.4 3 1.2 4.6-.2 1.5-1 2.6-1 4.2 0 1.4.5 2.6 1.4 4"/><path d="M11.3 8.2c2 .3 3.6 1.7 4.2 3.8.5 1.9.1 3.6-1.1 4.7-1 .9-2.3 1.1-3.5.7"/><path d="M10 21h4"/>`),
};
