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
export interface BodySpec {
  tubes: Tube[];
  patches: Patch[];                 // front-facing detail overlays
  backPatches: Patch[];             // rear-facing detail overlays (screen coords as seen from BEHIND)
  seams: [number, number][][];
}

const S = (x: number, y: number, z: number, rx: number, rz: number, fb = 1): Section => ({ x, y, z, rx, rz, fb });

export const BODY: BodySpec = {
  tubes: [
    // skull-shaped head: domed crown → wide temples → cheekbones → tapering
    // jaw → chin, with a forward brow/face plane (z) — not an egg
    // skull profile: rounded occiput behind (back ≈ −27), face plane forward,
    // the jaw and chin stepping ahead of the neck line
    // density: SMALL triangles (face) — radial/subdiv tuned so ring spacing ≈
    // chord length → acute isosceles everywhere (tessellation spec)
    { id: "head", muscleIds: ["neck"], radial: 16, subdiv: 1, sections: [
      S(200,38,2,12,13), S(200,52,4,28,26,1.1), S(200,70,6,36,32,1.15), S(200,90,6,37,33,1.15),
      S(200,106,8,33,28,1.1), S(200,120,10,26,22,1.05), S(200,132,12,18,16), S(200,140,10,12,12) ] },
    { id: "neck", muscleIds: ["neck"], radial: 12, subdiv: 0, sections: [
      S(200,138,2,15,15), S(200,148,1,15,15,1.1), S(200,156,0,17,16,1.15), S(200,164,0,24,22,1.2), S(200,170,1,32,28,1.15) ] },
    // heroic side profile: the chest projects forward over a flat upper back
    // (front ≈ +41 at the pec line), the waist tucks, and the column reads as
    // an S-curve — z is the ring's CENTRE, rz its fore-aft radius
    // density: LARGE open triangles (chest / abdomen / upper back)
    { id: "torso", muscleIds: ["chest","back","abs","obliques","shoulders"], radial: 18, subdiv: 1, sections: [
      S(200,170,2,56,34,1.15), S(200,182,6,60,38,1.4), S(200,205,8,66,42,1.6), S(200,230,6,62,39,1.55), S(200,255,4,55,34,1.45),
      S(200,285,2,49,30,1.45), S(200,315,0,45,27,1.4), S(200,335,0,45,27,1.35), S(200,360,1,48,28,1.25), S(200,398,0,53,30,1.15) ] },
    // glutes curve BACKWARD (centre drifts to −5) — a real posterior chain
    { id: "pelvis", muscleIds: ["glutes","obliques","abs"], radial: 16, subdiv: 0, sections: [
      S(200,398,0,53,30,1.15), S(200,410,-3,55,33,1.2), S(200,428,-5,54,33,1.2), S(200,450,-4,49,29,1.1), S(200,470,-3,44,26) ] },
    // density: MEDIUM (deltoids / arms) — shoulder cap eases in over two
    // sections: a rounded deltoid dome, never a squared shelf against the torso
    { id: "upperArm", muscleIds: ["shoulders","biceps","triceps"], mirror: true, radial: 12, subdiv: 2, sections: [
      S(247,163,1,15,15,1.2), S(252,174,1,24,23,1.45), S(258,188,1,24,24,1.5), S(266,222,0,21,21,1.6), S(272,262,-2,18,18,1.5), S(276,288,-3,16,16,1.3), S(278,304,-4,14,14,1.15) ] },
    { id: "forearm", muscleIds: ["forearms"], mirror: true, radial: 10, subdiv: 2, sections: [
      S(278,304,-4,14,14,1.15), S(283,326,-3,17,17,1.45), S(287,352,-2,15,15,1.4), S(291,380,-2,12,12,1.25), S(294,398,-2,10,10,1.1), S(296,410,-2,9,9) ] },
    // density: SMALL (hands) — a broad flat palm to the knuckle line, then FIVE
    // distinct digits: four fingers (middle longest) and an opposed thumb
    // anatomical hand ratios (scaled to this frame): breadth ≈ 0.18× shoulder
    // breadth → palm rx ~15 at the knuckles; palm thickness tapers gently from
    // the wrist (never thinner than ~60% of it — no blade hands); the four
    // fingers SPAN the whole knuckle line; the thumb is the thickest digit
    { id: "hand", muscleIds: ["forearms"], mirror: true, radial: 10, subdiv: 1, sections: [
      S(296,408,-2,9.5,9.5), S(298,418,-1,12.5,9,1.15), S(300,432,0,15,8.5,1.2), S(301,446,1,14.5,8,1.1) ] },
    { id: "finger1", muscleIds: ["forearms"], mirror: true, radial: 6, subdiv: 1, sections: [   // index
      S(293.5,448,2,2.7,2.6), S(293,464,2,2.4,2.3), S(292.5,477,2,2,1.8) ] },
    { id: "finger2", muscleIds: ["forearms"], mirror: true, radial: 6, subdiv: 1, sections: [   // middle
      S(299,449,2,2.8,2.7), S(299,467,2,2.5,2.4), S(299,482,2,2.1,1.9) ] },
    { id: "finger3", muscleIds: ["forearms"], mirror: true, radial: 6, subdiv: 1, sections: [   // ring
      S(304.5,448,2,2.7,2.5), S(305,465,2,2.4,2.2), S(305.5,479,2,2,1.8) ] },
    { id: "finger4", muscleIds: ["forearms"], mirror: true, radial: 6, subdiv: 1, sections: [   // pinky
      S(309.5,446,1,2.3,2.2), S(310.5,459,1,2,1.9), S(311,469,1,1.7,1.5) ] },
    { id: "thumb", muscleIds: ["forearms"], mirror: true, radial: 6, subdiv: 1, sections: [     // opposed, inward
      S(291,424,4,3.3,3), S(287.5,437,5,2.9,2.6), S(285,449,5,2.3,2) ] },
    // tapered lead-in (tucked inside the pelvis) rounds the thigh's top —
    // highlighting the quads must never read as a square-topped block.
    // Profile: quads sweep forward, hamstrings hang back off the glute line
    // density: LARGE (thighs) — quads sweep forward, hamstrings hang back
    { id: "thigh", muscleIds: ["quads","hamstrings","glutes"], mirror: true, radial: 14, subdiv: 2, sections: [
      S(230,392,0,24,27,1.05), S(230,402,-1,35,34,1.3), S(228,440,2,33,32,1.55), S(226,485,5,30,29,1.65), S(225,530,6,27,26,1.6), S(224,568,6,22,22,1.45), S(223,602,6,18,18,1.2) ] },
    // density: LARGE→MEDIUM (calves) — bellies bulge BEHIND the shin line
    { id: "shank", muscleIds: ["calves"], mirror: true, radial: 10, subdiv: 2, sections: [
      S(223,602,6,18,17,1.2), S(222,630,-1,21,22,1.55), S(221,662,-2,20,22,1.65), S(220,705,0,16,17,1.45), S(219,752,2,12,13,1.2), S(218,788,2,10,11,1.05), S(218,804,2,9,10) ] },
    // a real foot, FLAT on the ground with a NORMAL ARCH: the heel pad plants
    // (y858), the medial arch lifts (y853), the ball plants again (y858), and
    // five distinct toes finish the line at the ground. The idle bob
    // plantar-flexes the whole assembly (pointed when elevated, flat when
    // grounded).
    // anatomical foot ratios: breadth ≈ 0.37× foot length → rx ~13-14 through
    // the midfoot, a substantial heel pad and instep — never a thin wedge
    { id: "foot", muscleIds: ["calves"], mirror: true, radial: 12, subdiv: 1, sections: [
      S(218,806,0,10.5,13), S(218,828,1,12,14.5,1.1), S(218,850,2,12.5,13,1.05),
      S(218,858,4,13,12),         // HEEL contact
      S(218,853,16,13.5,11,1.05), // ARCH lift
      S(218,858,30,14,11,1.05),   // BALL contact
      S(219,861,40,13,7.5) ] },   // forefoot → toes
    { id: "toe1", muscleIds: ["calves"], mirror: true, radial: 6, subdiv: 1, sections: [   // big toe (medial)
      S(212.5,858,41,3.6,3.4), S(212,861,50,3.2,3), S(211.5,862,57,2.7,2.3) ] },
    { id: "toe2", muscleIds: ["calves"], mirror: true, radial: 6, subdiv: 1, sections: [
      S(218,858,41,2.9,2.8), S(218,861,49,2.6,2.4), S(218,862,55,2.1,1.9) ] },
    { id: "toe3", muscleIds: ["calves"], mirror: true, radial: 6, subdiv: 1, sections: [
      S(222.5,858,41,2.7,2.6), S(223,861,48,2.4,2.2), S(223,862,53,2,1.8) ] },
    { id: "toe4", muscleIds: ["calves"], mirror: true, radial: 6, subdiv: 1, sections: [
      S(226.5,858,41,2.4,2.3), S(227,860,46,2.1,2), S(227,861,51,1.8,1.5) ] },
    { id: "toe5", muscleIds: ["calves"], mirror: true, radial: 6, subdiv: 0, sections: [   // little toe
      S(230,857,40,2.1,2), S(230.5,859,44,1.8,1.7), S(231,860,48,1.5,1.3) ] },
    // trapezius slope — the neck→shoulder ridge the silhouette was missing
    { id: "trap", muscleIds: ["back"], mirror: true, radial: 8, subdiv: 1, sections: [
      S(212,150,6,8,10,1.15), S(226,157,8,10,12,1.3), S(242,165,6,9,11,1.2), S(253,171,4,7,9) ] },
  ],
  patches: [
    { id: "pecR", muscle: "chest", dense: true, outline: [[204,186],[232,184],[252,194],[258,212],[252,232],[234,244],[210,246],[204,240],[204,210]] },
    { id: "pecL", muscle: "chest", dense: true, outline: [[196,186],[168,184],[148,194],[142,212],[148,232],[166,244],[190,246],[196,240],[196,210]] },
    { id: "deltoidR", muscle: "shoulders", dense: true, outline: [[247,171],[262,175],[272,184],[277,198],[276,213],[269,224],[258,222],[249,208],[245,188]] },
    { id: "deltoidL", muscle: "shoulders", dense: true, outline: [[153,171],[138,175],[128,184],[123,198],[124,213],[131,224],[142,222],[151,208],[155,188]] },
    { id: "absBlock", muscle: "abs", dense: true, outline: [[184,252],[216,252],[223,258],[225,300],[223,344],[214,372],[200,380],[186,372],[177,344],[175,300],[177,258]] },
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
    // quads — smooth tapered spindles (dense vertex runs, no long straight
    // edges meeting at squared corners)
    { id: "rectusFemorisR", muscle: "quads", dense: true, outline: [[227,422],[235,431],[240,449],[241,477],[239,510],[234,548],[227,580],[221,585],[217,556],[216,517],[218,472],[221,440]] },
    { id: "rectusFemorisL", muscle: "quads", dense: true, outline: [[173,422],[165,431],[160,449],[159,477],[161,510],[166,548],[173,580],[179,585],[183,556],[184,517],[182,472],[179,440]] },
    { id: "vastusMedR", muscle: "quads", dense: true, outline: [[215,522],[222,535],[225,553],[223,572],[216,589],[210,578],[207,558],[209,538]] },
    { id: "vastusMedL", muscle: "quads", dense: true, outline: [[185,522],[178,535],[175,553],[177,572],[184,589],[190,578],[193,558],[191,538]] },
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
    { id: "adductorR", muscle: "quads", outline: [[211,420],[217,447],[220,485],[217,527],[211,521],[207,485],[207,449]] },
    { id: "adductorL", muscle: "quads", outline: [[189,420],[183,447],[180,485],[183,527],[189,521],[193,485],[193,449]] },
  ],
  // rear detail — drawn as seen from BEHIND (the turntable's own projection at
  // 180° mirrors x, so these are authored directly in back-view screen space):
  // trapezius diamond, lats, erector columns, rear delts, triceps, glutes,
  // hamstring and calf heads — the intermuscular map the back was missing
  backPatches: [
    { id: "trapsBack", muscle: "back", dense: true, outline: [[200,150],[213,161],[221,186],[213,226],[200,254],[187,226],[179,186],[187,161]] },
    { id: "rhomboidBack", muscle: "back", mirror: true, outline: [[204,168],[216,176],[218,196],[208,204],[203,186]] },
    { id: "infraspinatusBack", muscle: "back", mirror: true, dense: true, outline: [[218,182],[240,190],[246,208],[236,220],[222,214],[216,196]] },
    { id: "latBack", muscle: "back", mirror: true, dense: true, outline: [[221,202],[247,215],[253,239],[243,280],[224,306],[213,282],[215,241]] },
    { id: "erectorBack", muscle: "back", mirror: true, outline: [[205,258],[212,263],[214,326],[211,386],[204,382],[203,321]] },
    { id: "lumbarBack", muscle: "back", outline: [[200,330],[214,344],[208,376],[200,396],[192,376],[186,344]] },
    { id: "rearDeltBack", muscle: "shoulders", mirror: true, dense: true, outline: [[247,173],[266,181],[275,199],[269,217],[254,212],[246,191]] },
    { id: "tricepsBack", muscle: "triceps", mirror: true, dense: true, outline: [[261,221],[275,229],[279,257],[271,287],[261,283],[257,251]] },
    { id: "gluteMedBack", muscle: "glutes", mirror: true, outline: [[209,398],[228,401],[236,412],[227,420],[212,413]] },
    { id: "gluteBack", muscle: "glutes", mirror: true, dense: true, outline: [[204,405],[231,411],[243,429],[241,456],[223,471],[206,467],[201,437]] },
    { id: "hamBack", muscle: "hamstrings", mirror: true, dense: true, outline: [[213,481],[233,487],[237,529],[229,583],[218,587],[210,531]] },
    { id: "calfBack", muscle: "calves", mirror: true, dense: true, outline: [[211,617],[229,623],[235,660],[227,699],[216,703],[208,659]] },
    { id: "soleusBack", muscle: "calves", mirror: true, outline: [[213,700],[224,704],[226,740],[218,760],[211,738]] },
    { id: "forearmBack", muscle: "forearms", mirror: true, outline: [[279,313],[292,329],[295,357],[289,383],[283,360],[279,335]] },
  ],
  seams: [
    [[200,254],[200,380]], [[180,278],[220,278]], [[179,306],[221,306]], [[178,334],[222,334]], [[184,360],[216,360]],
    [[200,184],[200,250]], [[150,212],[250,212]], [[166,250],[234,250]], [[244,182],[210,192]], [[156,182],[190,192]],
    [[182,452],[180,560]], [[218,452],[220,560]], [[200,602],[200,624]], [[214,640],[214,720]], [[186,640],[186,720]],
  ],
};

// ── Open leg stance ────────────────────────────────────────────────────────────
// The body above is authored with the legs hanging parallel; SPLAY shears every
// leg point outward below the hip line so the model stands with an open stance.
// One transform keeps tubes, patches, seams and label anchors in agreement.
const HIP_Y = 400, SPLAY = 0.11;
const splayX = (x: number, y: number) =>
  y <= HIP_Y ? x : x + Math.sign(x - 200) * SPLAY * (y - HIP_Y);
{
  const LEG_TUBES = new Set(["thigh", "shank", "foot", "toe1", "toe2", "toe3", "toe4", "toe5"]);
  const LEG_MUSCLES = new Set<MuscleId>(["glutes", "quads", "hamstrings", "calves"]);
  BODY.tubes.forEach(t => { if (LEG_TUBES.has(t.id)) t.sections = t.sections.map(s => ({ ...s, x: splayX(s.x, s.y) })); });
  BODY.patches.forEach(p => { if (LEG_MUSCLES.has(p.muscle)) p.outline = p.outline.map(([x, y]) => [splayX(x, y), y]); });
  BODY.backPatches.forEach(p => { if (LEG_MUSCLES.has(p.muscle)) p.outline = p.outline.map(([x, y]) => [splayX(x, y), y]); });
  BODY.seams = BODY.seams
    .filter(([a, b]) => !(a[0] === 200 && b[0] === 200 && a[1] > HIP_Y))  // legs no longer meet between the knees
    .map(seam => seam.map(([x, y]) => [splayX(x, y), y] as [number, number]));
}

// ── The heart — a REAL one ─────────────────────────────────────────────────────
// A small anatomical heart lofted in the same wireframe language: the
// ventricular mass tilting to its apex, capped by the atria, the aortic arch
// curling over the top, the pulmonary trunk crossing it. For NOW it sits
// STATIONARY in the middle of the chest — when the Organs category joins the
// Muscular capsule it will move to its natural left-side seat and rotate with
// the body. Dense small triangles — organ-grade intricacy per the spec.
export const HEART_TUBES: Tube[] = [
  { id: "ventricles", muscleIds: ["chest"], radial: 9, subdiv: 1, sections: [
    S(196,209,22,5.5,4.5), S(199,215,24,9,7.5), S(202,223,23,8.5,7), S(205,230,20,5,4), S(207,234,18,2,1.6) ] },
  { id: "atria", muscleIds: ["chest"], radial: 8, subdiv: 1, sections: [
    S(194,205,21,4,3.4), S(196,209,22,6.2,5) ] },
  { id: "aorta", muscleIds: ["chest"], radial: 6, subdiv: 1, sections: [
    S(197,204,22,2.6,2.2), S(195,200,21,2.4,2), S(191,198,19,2.2,1.9), S(188,201,18,2,1.7) ] },
  { id: "pulmonary", muscleIds: ["chest"], radial: 6, subdiv: 1, sections: [
    S(200,206,24,2.2,1.9), S(203,202,25,2,1.7) ] },
];

// ── Face detail (both sexes) ───────────────────────────────────────────────────
// Bald, universal features rendered as plain front-facing seam lines. A broad
// nasal base and full lips give a subtly African cast while keeping the models
// deliberately ambiguous in ethnic/cultural identity.
BODY.seams.push(
  // brow
  [[184, 80], [197, 77]], [[203, 77], [216, 80]],
  // eyes (lid lines)
  [[183, 87], [193, 85]], [[207, 85], [217, 87]],
  // nose — straight bridge opening into a broad base
  [[200, 79], [198, 100]], [[202, 100], [200, 79]],
  [[198, 100], [193, 108]], [[202, 100], [207, 108]],
  [[193, 110], [207, 110]],
  // lips — full upper and lower
  [[190, 117], [200, 115]], [[200, 115], [210, 117]],
  [[189, 120], [211, 120]],
  [[191, 126], [200, 128]], [[200, 128], [209, 126]],
  // cheekbones + jaw
  [[181, 96], [187, 105]], [[219, 96], [213, 105]],
  [[178, 104], [188, 126]], [[188, 126], [200, 134]],
  [[222, 104], [212, 126]], [[212, 126], [200, 134]],
);

// ── Sexed variants ─────────────────────────────────────────────────────────────
// MALE is the authored spec above. FEMALE derives from it with a silhouette
// warp — a per-height width curve (narrower shoulders and waist, wider hips and
// thighs) applied to every x coordinate and cross-section radius, so tubes,
// patches and seams stay in agreement — plus chest geometry of its own.
const FEM_CURVE: [number, number][] = [
  [0, 1], [150, 1], [165, 0.94], [185, 0.86], [230, 0.93], [280, 0.90],
  [310, 0.82], [360, 0.84], [400, 1.03], [440, 1.08], [520, 1.04], [620, 0.99], [900, 0.96],
];
const femScale = (y: number) => {
  for (let i = 0; i < FEM_CURVE.length - 1; i++) {
    const [y0, s0] = FEM_CURVE[i], [y1, s1] = FEM_CURVE[i + 1];
    if (y >= y0 && y <= y1) return s0 + (s1 - s0) * ((y - y0) / (y1 - y0));
  }
  return 1;
};
const femX = (x: number, y: number) => 200 + (x - 200) * femScale(y);

// the hip-widening band must not bleed into the arms (the hands cross the same
// heights) — arm tubes take the narrowing but never widen past the male frame
const ARM_TUBES = new Set(["upperArm", "forearm", "hand", "finger1", "finger2", "finger3", "finger4", "thumb"]);
function deriveFemale(src: BodySpec): BodySpec {
  const tubes = src.tubes.map(t => ({
    ...t,
    sections: t.sections.map(s => {
      const sc = ARM_TUBES.has(t.id) ? Math.min(femScale(s.y), 1) : femScale(s.y);
      return {
        ...s,
        x: 200 + (s.x - 200) * sc,
        rx: s.rx * sc,
        rz: s.rz * (0.5 + sc / 2),   // half-strength in depth
      };
    }),
  }));
  // chest — two soft forward domes proud of the (heroic) pec plane at ≈ +41
  tubes.push({
    id: "breast", muscleIds: ["chest"], mirror: true, radial: 10, subdiv: 1, sections: [
      S(226, 202, 28, 7, 8),
      S(230, 216, 36, 14, 15, 1.3),
      S(231, 232, 38, 16, 16, 1.35),
      S(228, 248, 32, 12, 11, 1.1),
    ],
  });
  const patches = src.patches.map(p => ({ ...p, outline: p.outline.map(([x, y]) => [femX(x, y), y] as [number, number]) }));
  const backPatches = src.backPatches.map(p => ({ ...p, outline: p.outline.map(([x, y]) => [femX(x, y), y] as [number, number]) }));
  const seams = src.seams.map(sm => sm.map(([x, y]) => [femX(x, y), y] as [number, number]));
  return { tubes, patches, backPatches, seams };
}

export const BODIES: Record<"male" | "female", BodySpec> = { male: BODY, female: deriveFemale(BODY) };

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
// label anchors ride the leg splay (non-leg anchors sit above HIP_Y — unchanged)
MUSCLES.forEach(m => { if (m.lx != null && m.ly != null) m.lx = splayX(m.lx, m.ly); });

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
