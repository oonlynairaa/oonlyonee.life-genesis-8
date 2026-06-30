# Context 002 — Authoritative resume guide

> Self-sufficient checkpoint: reading THIS file alone should let you resume with no
> hiccups, including on a brand-new device or account. context-001.md is the earlier,
> shorter checkpoint kept for history.

---

## ⚠️ READ FIRST — where the work actually lives (continuity reality)

**All work from this session exists ONLY on the local Windows PC** at
`C:\oonlynairaa - pc\oonlyonee.life`.

- Git branch `main` is **in sync with `origin/main`** and there are **16 uncommitted
  changes** in the working tree — i.e. **NOTHING has been committed or pushed.**
- **GitHub (`https://github.com/oonlynairaa/oonlyonee.life`, private) still holds the
  ORIGINAL Replit export.** It does NOT contain any of this session's changes: the UI
  work, the cross-platform fixes, the README/PROJECT_COMPONENTS, the governance folder,
  or this context archive.

**Therefore, to resume on a NEW device/account you must FIRST get the code there:**
1. **Recommended:** commit + push the local repo to GitHub, then clone on the new
   device. (NOT done yet — this is the top action item.)
   ```powershell
   git add -A
   git commit -m "WIP: local dev + cross-platform fixes + docs/governance/context"
   git push
   ```
   The docs/governance/context folder lives INSIDE the repo, so pushing carries it too.
2. **If not pushed:** the local PC is the only source of truth — copy the whole
   `oonlyonee.life` folder to the new device (you can skip `node_modules`, it's
   regenerated). The git remote is private, so sign in as **oonlynairaa**.

---

## Cold-start setup on a NEW Windows device

1. Install toolchain:
   - `winget install OpenJS.NodeJS.LTS`  (Node 24)
   - `winget install Git.Git`
   - `npm install -g pnpm`  (corepack needs admin; npm-global avoids that)
2. Get the code (clone if pushed, else copy the folder). Signed into GitHub as oonlynairaa.
3. **If you cloned the ORIGINAL (unpushed) repo, re-apply the cross-platform fixes below
   first** — otherwise `pnpm install` fails on Windows.
4. `pnpm install --no-frozen-lockfile`  then  `pnpm rebuild esbuild`
5. Run the app:
   ```powershell
   cd "<repo>\artifacts\maths-practice"
   $env:PORT="5000"; $env:BASE_PATH="/"
   pnpm exec vite --config vite.config.ts
   ```
   Open http://localhost:5000/ . HMR is on. The Vite server stops on session turnover —
   just restart it. Browser zoom (Ctrl+0) is the user's to reset.

### Cross-platform fixes (already applied locally; re-apply if cloning the original)
- **`pnpm-workspace.yaml`** — removed the big `overrides:` block that pinned every
  binary to linux-x64 only (set win32/darwin/etc. to `"-"`). Kept only the two security
  pins (`"@esbuild-kit/esm-loader": "npm:tsx@^4.21.0"` and `esbuild: "0.27.3"`).
- **root `package.json`** — replaced the `sh`-based `preinstall` with a cross-platform
  Node check:
  `"preinstall": "node -e \"process.exit((process.env.npm_config_user_agent||'').startsWith('pnpm')?0:(console.error('Use pnpm instead'),1))\""`
- **`.npmrc`** currently contains:
  `auto-install-peers=false` / `strict-peer-dependencies=false` /
  `verify-deps-before-run=false` / `strict-dep-builds=false`
- Replit Vite plugins (cartographer/dev-banner) are guarded behind `REPL_ID`; the
  runtime-error-modal loads but is harmless off-Replit.

---

## Architecture / file map

pnpm monorepo (Node 24). Frontend: React 19 · Vite 7 · TS 5.9 · Tailwind 4 · wouter ·
TanStack Query · Zod · Framer Motion · lucide-react · shadcn/ui (Radix).
**State is client-side** (`localStorage`, keys prefixed `petra-`). Backend is a skeleton.

- `artifacts/maths-practice/` — the website (the only built UI).
  - `src/App.tsx` — the whole shell: `AppInner`, `NavCapsule`, `ModuleManagerPanel`,
    `SettingsPanel`, `FolderPopup`, `SettingsRSVPSection`, `ModuleManagerPanel`. Most
    UI logic + the nav/menus/folder/settings live here (~1500 lines).
  - `src/components/CenterScroll.tsx` — centres every module + the envelope scroll
    indicator (gaussian taper, both axes).
  - `src/components/RSVP.tsx` + `src/contexts/RSVPContext.tsx` — speed reader.
  - `src/components/ComingSoon.tsx` — placeholder for unbuilt modules.
  - `src/modules/*.tsx` — one per module (only **Maths** is built; others are
    ComingSoon, except Music which is a built ambient generator).
  - `src/index.css` — global scrollbar hide + theme tokens.
- `artifacts/api-server/` — Express skeleton (`/healthz` only). Not needed to run.
- `lib/db | api-zod | api-spec | api-client-react` — shared packages (Drizzle scaffold).
- `readme - components - governance - context window/` — docs hub:
  - `README.md` (design philosophy + change log)
  - `PROJECT_COMPONENTS.md` (system inventory)
  - `claude governance command set/` — **Codex-managed, do NOT edit** (`...version 1.txt`)
  - `oonlifee context archive/` — these context-NNN files (note: "oonlifee", double-e)

The 15 modules: Brain Map · Maths · Music · Memory · Logic · Patch · Navigate · Politics ·
Voice · Exercise · Finance · Activity Log · History · Sheet · Skills. Nav `data-testid`s:
`nav-spider, nav-maths, nav-music, nav-memory, nav-news(Patch), nav-geography(Navigate),
nav-politics, nav-transcription(Voice), nav-exercise, nav-finance, nav-history(Activity
Log), nav-worldhistory(History), nav-sheet, nav-skills`.

---

## What changed this session (complete list)

**Migration / setup:** installed Node24+pnpm; cloned then moved repo to
`C:\oonlynairaa - pc\oonlyonee.life`; applied the cross-platform fixes above (after a
partial move, git-restored lost `lib` files + reinstalled node_modules).

**Layout:** `CenterScroll` wrapper centres all modules (centre-priority); global
scrollbar hide; Codex-style envelope scroll indicator (vertical + horizontal). Centred
the top-anchored modules (Maths, Navigate, Voice, Exercise, Activity Log).

**Nav drag & drop:** no hold delay (move = drag); dragged module lifts into a larger
glassmorphic capsule; bin/folder drop targets are icon-only, follow the dragged module,
appear on drag start / vanish on release. Fixed clipping (overflow visible during drag);
inter-icon gap references an icon's full footprint (glow+badge).

**RSVP:** stationary primary-coloured pivot char (Left = first letter anchored left,
Center = middle letter pinned centre); punctuation fainter + excluded from pivot/size;
independent **Full text** and **Flash** toggles (at least one stays on). Settings: Pivot
Left/Center select; all persisted.

**Menus:** Settings anchored to nav like Manage modules (stationary; pin/move parked
with a "coming soon" hint); Manage/Settings/Folder are mutually exclusive; all clear the
nav (no overlap). Folder click opens a **card with the folder's own mini nav bar** of
module icons (click to open, hover-× to remove). Fixed: folder popup never mounted
(AnimatePresence couldn't track a `createPortal` child → moved AnimatePresence INSIDE the
portal); folder card overlapped the nav (framer overrides CSS transform → positioned via
`bottom/left`, anchored just above the bar, GAP=20 to match the other menus). Folder card
reveal uses the same motion as the bin/folder targets.

**Shape:** Maths operation/difficulty selections are rounded squares (`rounded-xl`).

**Music module:** added a "Coming soon" note — clip moments from videos/tracks as
**"stims"**, plus slow/speed playback and pitch shift.

**Docs:** wrote README + PROJECT_COMPONENTS (system-inventory format) + context archive,
then consolidated them all into `readme - components - governance - context window/`.

---

## Design principles (tie-breakers)

Centre takes priority (content radiates from the middle, scales outward) · scrollbars
never visible (use the envelope indicator) · glassmorphism for floating surfaces · the
nav capsule is a BASE not a clipping container (auras/badges may overflow) · menus/cards
centre over their trigger, bounded by the nav edge, and must NEVER overlap the nav · no
artificial delays, immediate fluid spring motion · rounded-square selections, capsule
nav containers · desktop and touch should feel identical apart from input.

---

## Open items (where to pick up)

1. **PUSH TO GITHUB** — top priority for any cross-device work (see READ FIRST). 16
   uncommitted local changes; nothing pushed.
2. **Purple selection radius (UNRESOLVED)** — user wants "the radius that includes the
   glyph + quantity badge" applied to the purple module selection. Nav module active is
   a clean `rounded-xl` square; the Maths operation `+` reads rounder. Asked which way to
   match; user dismissed the question. **Awaiting direction.** Relevant: `btnBase` in
   App.tsx (`w-9 h-9 rounded-xl`), `opBtnClass`/`diffBtnClass` in Maths.tsx (`rounded-xl`).
3. **Hosting** — not chosen (VPS OVH/IONOS vs Railway/static). Record the VPS in
   PROJECT_COMPONENTS when picked. App is client-side only, so static hosting is viable.
4. Possible follow-ups: module labels under icons in the folder card; sweep rounded-square
   selections to other modules' tab selectors; add a root README stub so GitHub shows it
   (README was moved out of repo root into the docs folder).

---

## Gotchas (still true)

- `AnimatePresence` cannot wrap a `createPortal` directly — put AnimatePresence INSIDE
  the portal, or the child never mounts.
- Framer-motion overrides the CSS `transform` property — position floating elements with
  `top/left/right/bottom` (or framer `x/y`), NOT Tailwind `-translate-*` utilities.
- `pnpm-workspace.yaml` platform overrides were relaxed for Windows — do not re-add them.
- Do NOT edit `claude governance command set/` — Codex owns it.
- The folder popup is portalled to `document.body`; its outside-click + positioning logic
  is bespoke. The nav buttons are framer Reorder.Items (drag always-on; tap = click).
