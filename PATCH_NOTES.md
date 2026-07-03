# oonlyonee.life — Patch Notes

*From the first commit to Genesis 6. Every major change since conception.*

---

## A note from the creator

I have tried to be relentlessly precise.

Not "make the scroll feel nice" — but *the first wheel notch commits one module instantly, then within a 120 ms window it transitions into a saturating momentum curve, and it must never roll back after visually reaching a module.* I have handed over drawn acceleration curves. I have handed over multi-view anatomical reference sheets and demanded the exact tessellation. I have specified the boundary of a camera's vertical travel in degrees. I have cared about the lighting on a full stop and the physics of a scroll wheel with the same seriousness as the architecture.

I will not pretend I built this alone, and I will not shy away from it: **I used AI.** But every design decision in this project — down to the lighting of a full stop and the weight of the scroll wheel — is mine. Every one of them came from my own creativity and a stubborn, sometimes absurd persistence. The ideas were never generated for me. They were *executed* for me, in a language I could not yet speak fluently myself.

And that is the part worth praising. AI did not replace the vision — it **lowered the barrier to expressing it.** It let me speak in a language I might never have become fluent in on my own, and turn intention into something real without first spending years earning the right to. For the first time, the distance between "I can see exactly what this should be" and "here it is" collapsed to something I could cross through sheer will and specificity.

There is an absurd amount yet to come.

— *oonlynairaa*

---

## How to read this

The project has been snapshotted at every major milestone into its own repository (`v2`…`v9`, then `genesis-2.3`, `-3`, `-4`, `-4.1`, `-5`, and now `-6`). This document is the continuous story those snapshots tell — grouped into eras, newest last.

---

## Era 0 — Conception *(Jun 10 – Jun 21, 2026)*

The seed: a maths practice app with a real focus on UI.

- Initial commit; a working maths practice application.
- Multiple-choice answers replaced with a **numpad** input.
- A blinking cursor for immediate keyboard input — the first sign this project would obsess over *input feel*.

## Era 1 — The Module Explosion *(Jun 27 – Jun 29)*

One app became a workbench of the mind.

- All four maths operations; keyboard input + click-reliability fixes; the codebase split into **modules**.
- **Sidebar navigation** with RSVP (rapid serial visual presentation) module descriptions, plus global RSVP speed/chunk settings and a typewriter/condense animation.
- A cascade of new modules: **News, Geography, Politics, Transport, Voice Transcription, a Skills section with retention bars, a Brain Map, Exercise, Finance, History, a Drawing (Pad) module, World History,** and a versatile **Sheet** module (notes, slides, spreadsheet, drawing).
- Sidebar slimmed to icons + hover tooltips; visual feedback and drag-selection added to maths.
- **Navigation redesigned into a floating capsule** with customisable settings — the ancestor of everything that followed.

## Era 2 — Identity & Consistency *(Jun 29 – Jun 30)*

The app found its face.

- Drag-and-drop module reordering, tap/swipe/hold interactions, and **folders** to organise or hide modules.
- A detailed **anatomy viewer**, moved to a low-poly wireframe style.
- The typographic decision: **Space Grotesk** everywhere; every capsule normalised to one height/width; consistent font styles across all text.
- **Local rework:** cross-platform migration, a UI redesign pass, and docs — the project left the nest of its original environment.

## Era 3 — Cards, Cinema & the First Body *(Jul 1 – Jul 2)*

The floating-card language was born.

- **CardSlots** floating-card layout; the Sheet rebuilt; the first **tessellated anatomy Body**; Maths pill controls; scroll capsules.
- A cinematic **Intro** module set as the default; Sheet "Screen" mode (slide-as-card, preview rail); Presentation→Screen, Draw→Pad renames.
- Intro finale polish and the **Developer mode** setting.
- A consistency + optimisation pass; **Task List v2, Cues, an Executive pathway, and 360° anatomy.**

## Era 4 — Genesis 1 → 2.3 *(Jul 2)*

The project started versioning itself as *genesis* snapshots.

- **Genesis 1 → 2.2:** one-card intro, a Tasks schedule, 16:10 cards, motion polish.
- Detail patches that **track the mesh through rotation** (anatomy labels that follow the model).
- **Genesis 2.3:** a full project snapshot.

## Era 5 — The Blender Master Asset *(Jul 3)*

Anatomy went from sketch to sculpture.

- **Genesis 3:** a Blender master anatomical asset + a legacy archive.
- **Genesis 4:** the Blender model live in-app with full anatomy chrome (muscle rail, labels, workout builder → Task List).
- **Genesis 4.1:** turntable momentum, a uniform rail, and an orbit mode.

## Era 6 — Performance, Physics & the World *(Jul 3)*

Everything became fluid, GPU-composited, and directly manipulable.

- **Carousel rewrite:** a continuous GPU-composited track, scroll deferral for heavy modules, and overlap-proof geometry — cards can never cross, overlap, or fade.
- Wheel-flick **momentum** and **card expand-on-click**; History capped so an unbounded log no longer stalls on mount.
- **oonlyonee.body Phase 1 & 2:** scaffold, import/split/normalise the écorché, and the tessellated écorché live in the app.
- **Arcball / direct object manipulation** for every 3D object (Body + World globe).
- The Body gained **four selectable camera modes** (bounded 180° orbit, free arcball, turntable, auto-level).
- The **World** module: Navigate / News / Politics / Language / History merged into one rotating tessellated globe.
- Rendering moved to **feature edges** (EdgesGeometry) and an engineered-panel retopo exploration.

## Era 7 — Precision Navigation *(Jul 3)*

The scroll wheel became a precision instrument.

- **"Curling stone" momentum** — fixed the carousel drift/split and made the track a single source of truth.
- Killed the **scroll dead-zone**, added **instant reverse**, unified clicks and the wheel into one glide controller, and a **sliding highlight pill** that glides between modules with the cards.
- A **deterministic two-stage momentum model:** the first notch commits one module instantly; further notches within the momentum window extend the committed target through a saturating high-gain curve; it always lands exactly on a module and never rolls back.
- A developer **Navigation Response Steepness** slider that tunes the input-response curve live.
- **Settings** reworked so every multi-option setting is an **expandable capsule** — one consistent language across normal and developer settings.

## Genesis 6 — This snapshot *(Jul 3)*

- The **Maths operation/difficulty capsule** redesigned into the current app language: uniform `font-mono` pills, the standard active/inactive treatment, and **persistent** difficulty chrome (no timed reveal-then-hide).
- The **Body reset** to the original tessellated écorché and the full tessellated wireframe — a clean slate to restart the tessellation against the reference sheet.
- The two-stage nav model hardened (sub-notch accumulation is never discarded), verified at absurd input constraints.

---

## What's next

The tessellation of the anatomical shell — a premium, intentionally engineered panel network worthy of becoming the canonical model — is being restarted from the reference sheet. The World globe wants continents and country selection. The modules want depth.

There is an absurd amount yet to come.
