# Context 004 — Intro finale + the app-wide caret (latest)

> Read the HIGHEST-numbered context file first. **This (004) supersedes 001–003** for
> anything about the Intro module and the caret system. 002/003 predate the SVG face,
> the single-caret system, and the scrub-bar dev tooling. Written 2026-07-01.

Everything below is about `artifacts/maths-practice`. Run + git basics are in [context-003.md](context-003.md)
(unchanged: `pnpm exec vite --config vite.config.ts`, PORT 5000). **v9 is now the latest pushed
snapshot** (v7 = finale, v8 = consistency pass, v9 = Task List v2 / Cues / Executive pathway /
360° anatomy) — each version is its own PRIVATE GitHub repo `oonlynairaa/oonlyonee.life-vN` added
as git remote `vN`; push the branch to `vN/main` (e.g. `git push v9 local-dev-rework:main`). Repos
are created via the GitHub API using the token from git's credential manager (`gh` is NOT
installed). Next version = v10. The dev server stops on session turnover — restart it.

## The one caret system (app-wide)
- **`src/components/DefaultCaret.tsx`** — THE caret: a purple (`bg-primary`) rounded bar
  that breathes (opacity 0.25↔1, 1.4s). Props: `height`, `width` (default `0.11em`), `className`.
- **`src/components/CaretInput.tsx`** — a text `<input>` whose native caret is hidden and
  which renders a `DefaultCaret` at the **measured text-insertion point** (canvas text
  measurement; updates on type/select/click/focus/scroll). Follows the cursor as you type.
- **`src/index.css`** (`@layer base`) — `input, textarea, select, [contenteditable] { caret-color: transparent }`.
  So there is **no native caret anywhere**; the only caret style is `DefaultCaret`.
- **Sheet** (`ModuleSheet.tsx`) uses `CaretInput` for the **Cells grid** and the **slide title/subtitle**;
  the empty-slide placeholder shows a `DefaultCaret`. The color-picker input is `sr-only` (no caret concern).

## The Intro finale (`src/modules/ModuleIntro.tsx`) — how it works now
The whole intro runs off **ONE virtual clock** so it can be scrubbed:
- `const CLOCK = { t, playing, max, min }` (module scope). `ModuleIntro` runs a single rAF that
  advances `CLOCK.t` when playing and force-re-renders each frame. `step` (which line shows) and
  the finale are **pure functions of the clock**.
- **`Finale({ t })`** derives everything from `t` (ms since finale start): `fp` (phase index) from the
  `FT[]` thresholds; the typewriter cells from `computeTyped(t)`; the erase clip fractions; RSVP index.
- **`FT[]` phases (fp):** 0 type "with love <3" · 1 backspace heart + comma · 2 enter + type "the chosen one." ·
  3 smiley slides in · 4 rotate 90°CW · 5 wink · 6 un-wink · 7 un-rotate · 8 neutral face ·
  9 collapse→ellipsis + caret · 10 erase line 2 · 11 erase line 1 · 12 RSVP.
- **Opening typewriter:** `OPS[]` script + `computeTyped(t)` → produces `cells1`/`cells2` (each cell
  `{ch, purple}`), rendered by `<Cells>`. Types line 1, backspaces the heart, types the comma, "enter",
  types line 2. `TypingCaret` (a `DefaultCaret`) rides the end while typing.
- **The face = `MorphFace({ fp })`, ONE continuous SVG object, never swapped.** **`MorphFace` is
  `memo`'d on `fp`** — CRITICAL: the parent re-renders every animation frame, so without memo the Framer
  keyframe animations (the wink blink, the caret's breathing) restart every frame and never play.
  - **Box / coordinate system:** viewBox `0 0 22 30`, svg `width 0.93em height 1.266em`, `xMinYMid meet`.
    The box aspect (0.93:1.266) MATCHES the viewBox (22:30) so there is NO letterbox scaling — 1 viewBox
    unit renders the same in x and y (~0.042em). This matters: an earlier 32×30 viewBox in a 1.35×1.5em
    box letterboxed and rendered the ellipsis dots ~15% SMALLER than the typed period ("misaligned").
    The box is a CONSTANT width across ALL phases → the line never re-centers → no jump anywhere. The
    smiley `)` (cx≈29) overflows the 22-wide box to the right (`overflow-visible`); fine, it's line-end.
  - **Vertical:** span is `inline-flex items-center height:1em` (≤ the text line box) so the taller svg
    overflows symmetrically and the face is centred on the text WITHOUT increasing line height (else
    "the chosen one." drops). Line 2 span + Tail are `items-center`. Verified: line 1 & 2 rows equal height.
  - eyes = a top **ellipse** + a bottom **path**, BOTH radius `EYE_R = 1.85` = the typed period's ink
    radius, so EVERY dot (colon eyes, ellipsis dots, period) is the same size (verified all 4px, level
    <0.1px). No size change between the colon and the collapsed ellipsis. mouth = a stroked path at **cx 20** (~one space right
    of the colon at cx 12): smiley `)` → straightens to `|` (fp8) → at fp9 the SAME `|` warms
    white→purple + breathes = the caret.
  - span rotates 90° CW for fp4–6 (turns the typed sideways `:)` upright), un-rotates at fp7. The
    `transformOrigin` is set to **79% 54%** (the smiley's own ink centre, which is right-biased in the
    narrow box because the `)` overflows) so the face SPINS IN PLACE on the text line — with the default
    50% origin it swung DOWN and dropped below the line. Verified: rotated face centre within ~1px of text.
  - **Caret vertical:** all finale carets span the text's **cap-height → baseline**. SVG `|` = `CT 6 → CB 23`
    (verified top −0.4px, bottom 0px). The erase DOM caret matches: `height 0.72em`, positioned
    `top:50%` + `translate(-0.04em, calc(-50% - 0.1em))` to lift it off the line-box centre onto the
    cap-baseline (verified top 0px, bottom 0.4px). (The opening TYPING caret is a fuller 0.92em, centred.)
- **Collapse (fp9) — "singular evolving element", MINIMAL movement (verified):** the BOTTOM dot (`eyeB`)
  settles straight down where the colon is (`dotPath(12, AY)`); the TOP dot (`eyeA {cx:3.7, cy:AY}`) falls
  down + over to the midpoint between the period and the colon → period · mid · bottom evenly spaced.
  `AY≈22`, and collapse dot radius `ER=1.85` so the dots EXACTLY match the typed period (verified: dots
  3.99px vs period 4.00px, vertical diff <0.2px, even spacing). NEVER faded/swapped for text dots.
- **Wink (fp5) = animated BLINK with a comma HOLD:** `eyeB` keyframes `d:[dot, comma, comma, comma, dot]`
  + `scaleX:[1,1,1,0.32,1]`, times `[0,.25,.55,.82,1]`, 0.8s. Reads as: the dot EXTENDS into a comma and
  HOLDS (~0.25s, so you register it as a comma) → the comma FLATTENS (the blink) → re-opens to a dot.
  Because the face is rotated 90°, the scaleX squeeze flattens the eye horizontally on screen (verified:
  on-screen w×h sweeps show dot→comma→hold→flat→dot). Only plays because of the memo above.
- **Erase = the caret BACK-SPACES (fp10 line 2, fp11 line 1), verified:** `WipeLine` clips the line from
  the right AND renders a `DefaultCaret` riding the clip boundary (`caret caretRide={wipe}`) so the caret
  visibly moves left eating the text (NOT an invisible wipe). The clip keeps the content full-width →
  the line is left-anchored (no re-center). The SVG `|` is hidden at fp≥10 (`erasing`) and the riding
  caret takes over — handoff verified seamless (<2px). Carets gated `fp===10` / `fp===11` so none linger
  into RSVP. RSVP: **"Alright then" → "lets begin"** (two beats, `RSVP_AT=[0,1400]`).

## DEV tooling
- **`ScrubBar`** — now gated behind the **Developer mode** setting (Settings panel). Default OFF → hidden.
  Backed by `src/lib/devMode.ts` (`getDevMode`/`setDevMode`/`onDevModeChange`, localStorage
  `petra-developer-mode` + a `petra-devmode-change` window event). The Settings toggle is in
  `App.tsx` `SettingsPanel`; `ModuleIntro` reads it and only `createPortal`s the ScrubBar when on.
- **`window.CLK`** — the CLOCK, still exposed unconditionally for console seeking: `CLK.playing=false; CLK.t = CLK.min + <finaleMs>`.
- **`#finale`** URL hash — starts the clock at the finale (skips the ~lead-in). Reload replays.
- (Older `#fp<N>` / `#fall` freeze hooks were removed.)

## VERIFICATION — the Claude_Preview MCP works (this is the fix for the freeze problem)
The manual browser tab kept backgrounding (rAF pauses → frozen screenshots). SOLUTION: drive a
controlled preview browser via the **Claude_Preview MCP** — it does NOT background, so rAF runs and
screenshots/DOM reads are live. Setup that works (files already created):
- `C:\.claude\launch.json` → config `oonlifee` runs `C:\.claude\start-oonlifee.bat`.
- `C:\.claude\start-oonlifee.bat` sets `PORT=5174` + `BASE_PATH=/`, cd's into the project, runs vite.
  (The MCP looks for launch.json at the WORKING-DIR ROOT `C:\`, and vite.config REQUIRES `PORT` +
  `BASE_PATH` env and forces the port from `PORT` — hence the .bat wrapper.)
- Start: `preview_start({name:"oonlifee"})` → returns a serverId (port 5174, separate from the user's 5000).
- Seek frames: `preview_eval` with `window.CLK` (exposed by ModuleIntro). Handy helper to inject once:
  `window.SEEK = ms => { window.CLK.playing=false; window.CLK.t = 20000 + ms; }` (20000 = finaleStart at
  this build; = totalMax − FT[last] − RSVP_AT[last] − 3000). Then `SEEK(<FT ms>)` and `preview_screenshot`.
  NOTE: `SEEK` sets the clock but the FACE mounts on the NEXT rAF frame — measure/screenshot in a
  SEPARATE eval call, not the same one that seeks.
- Zoom a phase to inspect: scale a plain ancestor Framer doesn't control (e.g. the Tail span, 2 levels
  up from the `viewBox="0 0 22 30"` svg) via `el.style.transform='scale(5)'`; reset after.
- Measure alignment precisely: `getBoundingClientRect` + a `Range` around the period glyph; for the
  period's true ink size/baseline use canvas `measureText('.')` (`actualBoundingBox*`, `fontBoundingBoxAscent`).
- `MorphFace` has DEV `__DBG` overrides (`window.__DBG = {ay, ax, er, mx, ...}`) but it's `memo`'d on `fp`,
  so a __DBG change only takes effect on an fp CHANGE — SEEK to a different phase and back (with a rendered
  frame between) to apply, or just edit the constant and let HMR re-render.

## Gotchas (critical)
- If using the USER's manual tab instead of the MCP: it backgrounds (`visibilityState==="hidden"`) →
  rAF pauses → frozen/stale. Prefer the Claude_Preview MCP above.
- Framer **does** animate SVG `d` (used for mouth + comma morph) and `rotate`/`width` on the span.
- Synthetic `.click()` does NOT fire React onClick on **portaled** elements (CardSlots, mode selectors) —
  use a real click; nav buttons (`data-testid="nav-<id>"`) do respond to synthetic clicks.
- Chrome isn't installed on this machine; the preview runs in **Brave/Edge** (granted read-tier).

## Open issues
DONE + verified via the preview MCP: ellipsis matches the typed period exactly (size/baseline/spacing);
face is inline & vertically centred, never drops the line; bracket ~1 space from colon; collapse is one
continuous evolving element (minimal movement, top dot → midpoint); caret stationary through collapse;
wink = animated blink (dot→comma→HOLD→flatten→dot); caret BACK-SPACES both lines on erase (rides the clip
edge, seamless handoff); caret breathing works (memo fix); line-1 typing caret lowered.
Possible NEXT (not requested): the box narrowing means the smiley `)` overflows the box — if it ever looks
off-centre during fp3–7, revisit. Confirm everything at the user's full-size viewport.

## Consistency pass (post-v7)
- Removed dead code: the old `FACES`/`FaceGlyph` character-swap face, `PurpleWord`'s unused `pop` branch.
- Baked the `__DBG` live-tuning hook out of `MorphFace` — geometry is plain constants now (MX 20, AX 3.7,
  AY 22, CT 6/CB 23, DD 0.5, EYE_R 1.4); shared `COLLAPSE` tween const.
- `MonoType`'s trailing caret is now the app-wide `DefaultCaret` (was a white blinking bar — the last
  non-DefaultCaret in the app; this also fixed the long-standing `steps(1)` TS error).
- The finale stage wrapper is a plain `div` (stationary by design).
- `App.tsx`: extracted `ToggleRow` — the one Settings switch style (used by Wide card + Developer mode).

## Newer modules/features (post-v8)
- **Task List module** (`src/modules/ModuleTasks.tsx`, id `tasks`, fill, Icon ListChecks): reminders-style
  checklist — capsule rows with pressable check circles, springy progress bar, add/remove steps
  (CaretInput, Enter to add). Relevance chrome capsule (top-right CardSlot): **Once** (checks persist) /
  **Daily** (checks clear at `petra-tasks-reset-time` "HH:MM", default 00:00; checked on mount + every
  30s; also catches missed resets). State `petra-tasks-v1`. Settings: "Task List — Daily reset" time
  input — module-specific settings now render FIRST in SettingsPanel (tasks, then maths, before Expand).
- **Stack → Cue Cards mode** (`ModuleSheet.tsx`): 5th mode in the selector, `CueCardsSoon` coming-soon
  page (fanned flash-card stack) mirroring SheetPageSoon.
- `CaretInput` gained optional `placeholder` + `onKeyDown`.
- **Carousel**: physical card row (prev/active/next all real cards, keyed by id, slide to slots; rem-aware
  geometry; peek = max(44, 5% stage)); preview cards sit at 0.94 scale → ACTIVATE (click) expands to 1,
  neighbours ease offscreen, purple rim aura flares→subtle hold. Nav row remounts after resize (zoom fix).
- **Brain Map**: mouse-reactive silk web — imperative rAF warp (data-w-* attrs patched directly; tug
  ~11px toward cursor, bend via quadratic midpoints, auto-relax when quiet >1.2s). Spider is `fill:true`
  now (its h-full root measured 0 inside CenterScroll).
- **NEXT BIG TASK (user-flagged): Gym module with real 3D model rendering** — external deps allowed
  (e.g. three.js / react-three-fiber + GLTF models). Not started.

## v9 additions (this push)
- **Task List v2** (`petra-tasks-v2`, migrates v1): MULTIPLE lists as capsules on the card's LEFT edge
  (green + check icon when fully complete; hold ~550ms → rename [inline CaretInput] / delete menu).
  DATE capsule (top-right, left of the Once/Daily capsule): "YYYY Mon DD", hover → proximity ("today",
  "in 2 wks 3 d", "5 days ago"); CLICK → the card becomes a month CALENDAR with a dot under each day
  with activity (`petra-tasks-activity` {day: completions}); day-click sets the list's date; ‹ › month
  arrows are capsules OUTSIDE the card at its midsection (new CardSlots slots: mid-left / mid-right).
  Step rows: GREEN fill when completed, grey when not. Enter-to-add via CaretInput (which gained
  `placeholder` + `onKeyDown`). Completions bump the Executive counter + activity ledger.
- **Stack**: 5th mode "Cues" (id `cuecards`) — CueCardsSoon coming-soon page (fanned flash cards).
- **Brain Map**: "Executive" skill (hue 292, Planning/Follow-through) — pathway thickness/brightness
  grows with lifetime task completions (`petra-tasks-completed-total`, live via `petra-tasks-completed`
  event; strength = 1−e^(−n/12)).
- **Anatomy 360°**: true-3D loft (uses section z + rz), turntable about the vertical axis — drag
  horizontally to spin (momentum glide, grab to stop), ↺/↻ nudge buttons + degree readout, front
  detail (patches/seams/labels/hit-areas) fades by cos(φ)^1.6, imperative per-frame mesh rebuild
  (data-mesh attrs), all depth tiers always mounted. Plus: hover-on-model highlight + info panel
  (MUSCLES blurbs), triangulated patch tessellation, trap tubes, scm/patellae/adductor patches.
- **Intro label** → "Z". **Panels feature** (3rd drag target/split view) was built then REMOVED on request.

## Files touched
`src/modules/ModuleIntro.tsx` (finale, clock, ScrubBar, MorphFace), `src/components/DefaultCaret.tsx`,
`src/components/CaretInput.tsx`, `src/modules/ModuleSheet.tsx`, `src/index.css`.
