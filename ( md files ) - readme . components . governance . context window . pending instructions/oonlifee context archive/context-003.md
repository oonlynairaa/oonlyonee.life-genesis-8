# Context 003 — Authoritative resume guide (latest)

> Read the HIGHEST-numbered context file first. **This (003) supersedes 001 & 002**,
> which are badly out of date (they predate the CardSlots system, the Sheet rebuild,
> the anatomy Body viewer, the Intro module, and the v2–v6 GitHub snapshots).
> Written 2026-07-01.

---

## Where the work lives / GitHub snapshot strategy

- **Local root:** `C:\oonlynairaa - pc\oonlyonee.life` (frontend at `artifacts/maths-practice`).
- **Git branch:** `local-dev-rework`. Remotes:
  - `origin` → `oonlyonee.life` — the ORIGINAL Replit export, **left untouched**.
  - `v2`,`v3`,`v4`,`v5`,`v6` → `oonlyonee.life-vN` (private) — **frozen snapshots**.
  - **`v6` is the latest pushed** (commit `5730d1d`: Intro module + Sheet Screen redesign + Screen/Pad rename).
- **Convention (IMPORTANT):** each "push to vN" = create a **NEW** private repo `oonlyonee.life-vN`
  via github.com/new (signed in as **oonlynairaa**), then `git push vN HEAD:main`. **Never
  overwrite an existing vN** (the user was upset when v4 was once force-updated — it was
  then restored). Next snapshot would be **v7**.
- **Uncommitted since `5730d1d`:** the Intro **finale** (heart→em-dash, winking `:)`→`;)`,
  `:|`,`:(`, emoji storm → "lets begin"), Sheet **Screen** header/subhead spacing + faint
  separator, and the placeholder **capsule boxes**. Commit + push to a fresh **v7** to checkpoint.

## Run it
```powershell
cd "C:\oonlynairaa - pc\oonlyonee.life\artifacts\maths-practice"
$env:PORT="5000"; $env:BASE_PATH="/"; pnpm exec vite --config vite.config.ts
```
Open http://localhost:5000/ . HMR on. **The background dev server STOPS on session
turnover — just restart it.** If "port 5000 in use," an older instance is still serving.
(Cross-platform fixes from context-002 still apply if cloning the *original* repo.)

---

## Architecture

pnpm monorepo (Node 24) · React 19 · Vite 7 · TS 5.9 · Tailwind 4 · Framer Motion ·
lucide-react. **Client-side state** in `localStorage` (`petra-*` keys). Backend is a skeleton.

- `src/App.tsx` — shell: `AppInner`, `NavCapsule`, `ModuleManagerPanel`, `SettingsPanel`,
  `FolderPopup`, the `MODULES` registry. Default active module = **`intro`**.
- `src/components/CardSlots.tsx` — **the layout system** (Codex co-authored — coordinate
  edits). `CardSlotsRoot` renders each module in a centred glass card and exposes 3
  **slots that float OUTSIDE the card**: `top-right` (above), `bottom-left` (below),
  `left` (beside, top-aligned). Modules use `<CardSlot slot="…">` (portals to the slot).
  Module registry flags: `fill` (module owns its full-bleed layout, card clips) and
  `bare` (bypass the card entirely — currently unused).
- `src/components/CenterScroll.tsx` — centres non-fill modules + the floating capsule
  scroll indicator.
- `src/modules/*` — one per module. `anatomyData.ts` holds the Body wireframe spec + icons.
- Docs hub folder: **`( md files ) - readme . components . governance . context window . pending instructions`**
  (README, APP OVERVIEW, PROJECT_COMPONENTS, patch notes, pending instructions,
  `claude governance command set/` (Codex-owned), `oonlifee context archive/`,
  `completed instructions/`).

## Modules
`intro` (default; cinematic reveal) · Brain Map · Maths · Music · Memory · Logic · Patch ·
Navigate · Politics · Voice · Exercise · Finance · Activity Log · History · Sheet · Skills.
**Built/functional:** Intro, Maths, Brain Map, Music, Navigate, Exercise (Gym/Calisthenics
lists + **Body** = tessellated anatomy wireframe), Finance, Activity Log, Sheet.
**Coming-soon placeholders:** Memory, Patch, Politics, Voice, History. Logic/Skills may be
hidden from the nav (re-add via Manage modules).

### Intro (`ModuleIntro.tsx`)
Cinematic "held-breath letter": lines reveal one at a time over ~20s (two type voices,
horizon rule, breathing purple vignette, purple on "lonely" + "chosen"), then the **finale**:
"with love" → `<3` heart → em-dash · **"the chosen one."** (fullstop) · a `:)` slides in
beside it · rotates 90° CW **staying a smiley** · winks (only the eye morphs `:`→`;`) ·
un-winks/un-rotates → flat `:|` · the **colon rolls onto the fullstop to complete an
ellipsis** ("the chosen one…") while the `|` **becomes a breathing text caret** · the caret
**erases every character** right-to-left · an **RSVP reader** fades in and speaks "Alright" →
"then." → holds on **"lets begin"**. The face is built from independent EYE/MOUTH glyphs so
only one character ever morphs; lines erase via `clip-path` inset with the caret locked to the
clip edge (`WipeLine`). Driven by an **elapsed-time rAF** phase machine (idempotent — never
fast-forwards). Reduced-motion → simple crossfade.

### Sheet (`ModuleSheet.tsx`)
Card holds ONLY the workspace; chrome floats in slots. Modes (top-right slot): **Cells**
(infinite virtualized grid) · **Sheet** (A4, "coming soon") · **Screen** (slides) · **Pad**
(drawing). **Piles** = workbooks; sheet tabs + `+` in bottom-left slot. Storage `petra-piles-v2`.
**Screen mode:** the slide **is** the card (no nested slide); left slot = **top-left preview
rail**, each preview a singular card with its **number on the left**, `+` centred below;
empty title/subtitle show a **placeholder capsule box with a breathing cursor**; title and
subtitle are separated by a **faint line with generous spacing**.

### Maths
Operation selector = pill capsule in the **top-right** slot (+ difficulty slide-out +
settings); score floats **left**; card holds question/answer/numpad.

## Governance
`claude governance command set/…version 1.txt` (Codex-owned — don't edit unless the user
explicitly directs). **Rule 2:** don't delete completed pending instructions — log each
completed pass to a sequential file in the **`completed instructions/`** folder.

---

## Gotchas (current, important)
- **Synthetic `.click()` does NOT fire React `onClick` on PORTALED elements** (anything in a
  CardSlot slot — mode selectors, tabs, add buttons, slide rail). Use a **real click**
  (computer tool) at mapped coords, or the DOM click won't reach React. Nav buttons
  (not portaled) DO respond to synthetic clicks.
- **Screenshot ↔ page coordinate mismatch:** map with `screenshotWidth / window.innerWidth`
  (DPR differs); screenshots also often crop the right side of the centred card.
- Background dev server stops on session turnover — restart it.
- `AnimatePresence` can't wrap `createPortal` directly. Framer overrides CSS `transform`.
- `pnpm-workspace.yaml` platform overrides were relaxed for Windows — don't re-add them.
- **Codex co-edits** `App.tsx` / `CardSlots.tsx` / `ModuleSheet.tsx` — re-read before editing
  (files may have changed since last view).

## Open items
1. Snapshot the current uncommitted work to a fresh **v7**.
2. "lets begin" (intro finale) isn't wired to anything — could route into the app on click.
3. Hosting still unchosen (VPS OVH/IONOS vs static). App is client-side → static is viable.
