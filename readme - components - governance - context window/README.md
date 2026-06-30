# oonlyonee.life

A modular **personal-development hub** — a single dark, glassmorphic app that houses many small training/tracking tools ("modules") behind one shared navigation shell. Think of it as a personal "life OS": today the **Maths** mental-arithmetic trainer is fully built, and 14 further modules are scaffolded with described "Coming soon" placeholders.

> Built originally with Replit's AI agent, then migrated off-platform to run and develop locally.

---

## Table of contents

1. [Design philosophy](#1-design-philosophy)
2. [Architecture](#2-architecture)
3. [The module system](#3-the-module-system)
4. [Running it locally](#4-running-it-locally)
5. [Change log & rationale](#5-change-log--rationale)
6. [Conventions / design language](#6-conventions--design-language)

---

## 1. Design philosophy

The app is guided by a small set of principles. When a decision is ambiguous, these are the tie-breakers.

| Principle | What it means in practice |
|---|---|
| **The centre takes priority** | Content is vertically *and* horizontally centred so it radiates from the middle of the screen. When something scales/zooms, it grows outward from the centre — never anchored to the top with empty space below. |
| **No visible scrollbars, ever** | Scrollbars are globally hidden. Scrolling still works; how much there is and where you are is communicated by a minimal **Codex-style envelope indicator** (gentle gaussian taper, never a flat row of equal ticks) — vertical on the right, horizontal along the bottom. |
| **Glassmorphism & depth** | Floating surfaces (nav, menus, cards, the dragged module) use translucent fills, `backdrop-blur`, soft borders and strong shadows. Flat where it should be flat, glass where it should float. |
| **The nav capsule is a *base*, not a container** | Auras, glows and quantity badges on icons are allowed to extend beyond the capsule — the capsule is a surface things sit *on*, not a box that clips them. |
| **Menus follow what they belong to, bounded by the bar** | A panel/card centres over its trigger; as the trigger nears the edge of the nav, the edge acts as a boundary and the panel shifts inward (so edge items don't overflow). |
| **Premium, immediate, fluid** | No artificial delays (e.g. drag engages on movement, not after a hold). Every interaction has instant visual feedback with smooth spring animation. Desktop and touch should feel identical apart from the input method. |
| **Consistent shape language** | Selections (operation/mode/subcategory) are **rounded squares** in the same family as the input field and number keypad — not pills, not circles. The nav containers themselves are capsules. |

---

## 2. Architecture

A **pnpm monorepo** (Node 24) with workspace packages under `artifacts/` and `lib/`:

```
oonlyonee.life/
├─ artifacts/
│  ├─ maths-practice/     # the React + Vite frontend (the website)
│  ├─ api-server/         # Express 5 + Drizzle skeleton (currently /healthz only)
│  └─ mockup-sandbox/     # scratch
├─ lib/
│  ├─ db/                 # Drizzle ORM schema
│  ├─ api-zod/            # shared Zod schemas
│  ├─ api-spec/           #
│  └─ api-client-react/   # typed frontend↔backend client
└─ oonlife context archive/   # sequential session-context files (see §4)
```

**Frontend stack:** React 19 · Vite 7 · TypeScript 5.9 · TailwindCSS 4 · wouter · TanStack Query · Zod · Framer Motion · lucide-react · the shadcn/ui (Radix) component kit.

**State:** the app is effectively **client-side** — everything persists to `localStorage` under `petra-*` keys. The backend exists as scaffolding but isn't required to run.

---

## 3. The module system

The shell renders one active **module** at a time inside a centred, scroll-managed container, with a floating **nav capsule** at the bottom (repositionable to top/left/right in settings).

15 modules: **Brain Map · Maths · Music · Memory · Logic · Patch · Navigate · Politics · Voice · Exercise · Finance · Activity Log · History · Sheet · Skills.** Only **Maths** is fully built; the rest share a `ComingSoon` component describing the planned feature.

**Nav capsule features:** drag-to-reorder, drag-to-bin (removes from nav, keeps in library), drag-to-folder (groups modules, kept as separate items), **Manage modules** panel (toggle visibility), **Settings** panel, and **folders** (open a card showing the folder's own mini nav bar of modules).

---

## 4. Running it locally

Requires **Node 24** + **pnpm** (the repo enforces pnpm).

```powershell
cd "C:\oonlynairaa - pc\oonlyonee.life\artifacts\maths-practice"
$env:PORT="5000"; $env:BASE_PATH="/"
pnpm exec vite --config vite.config.ts
```

Then open `http://localhost:5000/`. The dev server has hot reload (Vite HMR + React Fast Refresh) — edit a source file and the browser updates instantly. Keep the terminal open; closing it stops the server.

### Context archive

`oonlife context archive/` holds sequentially-numbered context files (`context-001.md`, `context-002.md`, …). They are written as **checkpoints near the end of a working session / context window**, summarising state, decisions, and open items so a later session can pick up without re-deriving everything.

---

## 5. Change log & rationale

Chronological summary of the work, grouped by area, with the *why*.

### Migration (Replit → local)
- Installed Node 24 + pnpm; cloned the repo locally and later moved it to `C:\oonlynairaa - pc\oonlyonee.life`.
- **Stripped Replit-only assumptions** so it builds cross-platform: relaxed the `pnpm-workspace.yaml` linux-x64-only binary overrides, replaced the `sh`-based `preinstall` hook with a cross-platform Node check, guarded the Replit Vite plugins.
- *Why:* to own the stack and develop locally without Replit, on Windows.

### Layout: centre-priority + scrolling
- Added a reusable **`CenterScroll`** wrapper at the shell so every module is vertically centred, scrolls only on overflow, and shows the envelope indicator.
- Hid **all scrollbars** globally in `index.css`.
- Centred individual modules that were top-anchored (Maths, Navigate/Geo, Voice/Transcription, Exercise, Activity Log, …).
- *Why:* the "centre takes priority" principle — content should scale from the middle, and scrollbars are visual noise.

### Nav drag-and-drop redesign
- **Removed the hold-to-drag delay** — a stationary press is a click, movement engages a drag immediately.
- The dragged module lifts into a **larger floating glassmorphic capsule** (precise tracking, `dragMomentum:false`, snappy spring).
- Bin + Folder **drop targets** are icon-only glass capsules that appear on drag start, **follow the dragged module**, and disappear on release. Bin removes from nav (kept in library); Folder groups modules (kept separate; unnamed folder created).
- Fixed the dragged capsule being **clipped** by the bar (overflow visible during drag) and made the **gap reference an icon's full footprint** (glow + badge) so badged icons don't crowd.
- *Why:* premium, immediate, fluid interaction; the nav as a *base* not a clipping container.

### RSVP (speed-reader)
- **Stationary, primary-coloured pivot character** so words don't shift; **Left** mode colours the first letter (anchored left), **Center** mode colours the middle-most letter (classic ORP, pinned to centre). Selectable in settings.
- **Punctuation** is fainter and excluded from the pivot/size calculation.
- Split into two independent toggles — **Full text** (the whole passage) and **Flash** (rapid word-by-word) — so you can have either, or both (at least one stays on).

### Menus & settings
- **Settings** now appears like **Manage modules**: anchored to the nav (top-right above the gear), stationary, expanding away from the bar; closes on outside click. Pinning/moving are parked for now — the grab handle and pin show a "coming soon" hint.
- **Mutual exclusivity:** opening Manage modules / Settings / a Folder closes the others (no overlap).
- **Folder view card:** clicking a folder opens a card with its **own mini nav bar** of the contained module icons (click to open, hover-× to remove back to the main nav) plus the folder name. Centred over the folder, clamped to the screen edge.
- Fixed a bug where the folder popup never mounted (`AnimatePresence` couldn't track a `createPortal` child — moved AnimatePresence *inside* the portal).

### Shape language
- Operation / difficulty **selections are rounded squares** (`rounded-xl`) matching the keypad/input family, not pills.

---

## 6. Conventions / design language

- **Colours:** dark base; primary is purple (`--primary`). Use CSS variables, never hard-coded hex (dark-mode safe).
- **Shape:** capsules (`rounded-full`) for nav containers; **rounded squares** (`rounded-xl` / `rounded-2xl`) for buttons, inputs, selections, cards.
- **Motion:** Framer Motion springs; reveal/hide animations use `ease:[0.16,1,0.3,1]`; drag uses `dragMomentum:false` for precise tracking.
- **Glass surfaces:** `bg-background/8x backdrop-blur-2xl border border-white/[0.06]` + soft shadow.
- **Persistence:** `localStorage`, keys prefixed `petra-`.
- **Scrollbars:** never visible — rely on the `CenterScroll` envelope indicator.
- **No overlap with the nav:** menus/cards must clear the nav bar, never sit on top of it.
