# oonlyonee.life

A modular personal-development **life OS** — a single shell hosting focused modules
(Maths, Music, Memory, Logic, Voice, Exercise, Activity Log, and more), built around a
centre-priority layout, glassmorphic surfaces, and a drag-and-drop nav.

> This file is a landing pointer for GitHub. The full documentation lives in the
> docs hub below — open the linked files for the real detail.

## Documentation

- 📖 **[Design philosophy + change log](readme%20-%20components%20-%20governance%20-%20context%20window/README.md)**
- 🧩 **[Project components inventory](readme%20-%20components%20-%20governance%20-%20context%20window/PROJECT_COMPONENTS.md)**
- 🗂️ **[Context archive (cold-start resume guide)](readme%20-%20components%20-%20governance%20-%20context%20window/oonlifee%20context%20archive/context-002.md)** — read the highest-numbered file first
- ⚙️ **[Governance command set](readme%20-%20components%20-%20governance%20-%20context%20window/claude%20governance%20command%20set/)** — Codex-managed

## Run locally

```powershell
cd "artifacts\maths-practice"
$env:PORT="5000"; $env:BASE_PATH="/"
pnpm exec vite --config vite.config.ts
```

Then open http://localhost:5000/ . Stack: React 19 · Vite 7 · TypeScript 5.9 ·
TailwindCSS 4 · Framer Motion. State is client-side (`localStorage`).
