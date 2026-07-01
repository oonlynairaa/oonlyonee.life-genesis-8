# Context 001 — Session checkpoint

> ⚠️ **Read the HIGHEST-numbered context file first** (currently `context-002.md`) —
> it is the authoritative, self-sufficient resume guide. This file (001) is the earlier
> checkpoint, kept for history.
>
> Sequential context archive for oonlyonee.life. Written as a checkpoint so a
> later session can resume without re-deriving everything.

## Where things are

- **Project root (local):** `C:\oonlynairaa - pc\oonlyonee.life`
- **Frontend (the app):** `artifacts/maths-practice` — React + Vite + Tailwind 4.
- **GitHub remote:** `oonlynairaa/oonlyonee.life` (private). The cross-platform
  local edits in this session are **not pushed** unless explicitly done.
- **Toolchain installed:** Node 24.18.0, pnpm, git (Windows machine).

## Run it

```powershell
cd "C:\oonlynairaa - pc\oonlyonee.life\artifacts\maths-practice"
$env:PORT="5000"; $env:BASE_PATH="/"
pnpm exec vite --config vite.config.ts
```
Open http://localhost:5000/ . HMR is on. The Vite server stops on session
turnover and must be restarted. Browser zoom (Ctrl+0) is the user's to reset.

## Key files touched

- `src/App.tsx` — the shell: `AppInner`, `NavCapsule`, `ModuleManagerPanel`,
  `SettingsPanel`, `FolderPopup`, `SettingsRSVPSection`. Most UI logic lives here.
- `src/components/CenterScroll.tsx` — centres modules + envelope scroll indicator.
- `src/components/RSVP.tsx` + `src/contexts/RSVPContext.tsx` — speed reader.
- `src/components/ComingSoon.tsx` — placeholder for unbuilt modules.
- `src/modules/*.tsx` — one file per module (Maths is the only built one).
- `src/index.css` — global scrollbar hide + theme tokens.

## What was done this session (high level)

1. Migrated Replit → local (Node/pnpm/Vite); stripped Replit-only build assumptions.
2. Moved project into `C:\oonlynairaa - pc\` (had to git-restore lost `lib` files
   + reinstall node_modules after a partial move).
3. Centre-priority layout via `CenterScroll`; hid all scrollbars; added the
   Codex-style **envelope** scroll indicator (gaussian taper, both axes).
4. Nav drag-and-drop redesign: no hold delay, glassmorphic lifted capsule,
   bin/folder drop targets that follow the dragged module.
5. RSVP: stationary primary pivot char (left=first letter, center=middle letter),
   faint punctuation excluded from sizing, independent Full-text / Flash toggles.
6. Settings panel anchored to nav like Manage modules (stationary, hint on
   pin/move); menus mutually exclusive; folder opens a card with a mini nav bar.
7. Rounded-square selections (`rounded-xl`).
8. Wrote `README.md` (design philosophy + change log).

## Design principles (the tie-breakers)

- The CENTRE takes priority — content radiates from the middle, scales outward.
- Scrollbars never visible — use the envelope indicator.
- Glassmorphism for floating surfaces.
- The nav capsule is a BASE, not a clipping container (auras/badges may overflow).
- Menus/cards centre over their trigger, bounded by the nav edge, and must NOT
  overlap the nav bar.
- No artificial delays; immediate, fluid, spring-based motion.
- Rounded-square shape language for selections; capsules for nav containers.

## Open items / in progress (as of this checkpoint)

- **Do not let menus/preview cards overlap the nav bar** — increase clearance for
  Manage modules / Settings / Folder card so they always clear the bar.
- **Folder view-card animation** should use the SAME logic as the bin/folder drop
  targets during select/drag (scale 0.86 + slide from nav direction, ease
  `[0.16,1,0.3,1]`, ~0.18s).
- Possible follow-ups the user may want: module labels under icons in the folder
  card; sweep rounded-square selections to other modules' tab selectors; push the
  cross-platform fixes to GitHub; pick a host (VPS/Railway/static).

## Gotchas

- `AnimatePresence` cannot track a `createPortal` element as its child — put
  AnimatePresence INSIDE the portal (this bit the folder popup).
- Framer-motion overrides CSS `transform`, so centring floating panels via
  `-translate-x-1/2` fights the entrance animation — centre with margins or
  framer `x:"-50%"`, or anchor with a plain wrapper div.
- pnpm-workspace.yaml originally pinned binaries to linux-x64 only (Replit) —
  relaxed for Windows. Don't re-add the platform exclusions.
