# oonlyonee.life — current functionality

_A plain, current-state description of what the app does today (not what it's about).
Written 2026-07-01. Snapshots of the key features are saved alongside / were shared separately._

**What it is:** a single dark, glassmorphic web app — a personal "life OS" — that houses
many small tools ("modules") behind one shared navigation bar. Each module opens as a
**floating card** with its controls in capsules around it. Everything you enter is saved
locally in the browser and persists between visits on the same device.

---

## The shell (always on screen)
- A floating **nav capsule** at the bottom holds the module icons — click to switch,
  **drag to reorder**, drag one onto a **bin** to remove it, or onto a **folder** to group.
- A **Manage modules** panel controls which modules show; a **settings** gear opens
  preferences (nav position, a "Wide card" toggle, RSVP reading options, per-module options).
- The active module sits in a **centred glass card**; its secondary controls float in slots
  **outside** the card (top-right, bottom-left, left).
- A **capsule scroll indicator** floats beside the card instead of a scrollbar.
- A **title pill** up top names the current module (tap for a one-line hint). Many
  descriptions animate in as an **RSVP speed-reader** (one word at a time).

---

## Modules that fully work today

- **Maths** — a mental-arithmetic trainer. Shows a sum (e.g. "12 + 20"); you answer on the
  on-screen numpad or keyboard; it checks the answer and tracks **score + streak** (flame at
  3+), then serves the next question. The **operation picker** (+ − × ÷) floats top-right with
  a slide-out **difficulty** (Easy / Medium / Hard / Custom digit count); the **score** floats left.

- **Sheet** — a multi-mode workspace. Modes float top-right:
  - **Cells** — an effectively-infinite virtualized spreadsheet grid.
  - **Sheet** — a resizable A4 page (marked *coming soon*).
  - **Screen** — a slide editor with a preview rail floating on the left + an "add slide" button.
  - **Pad** — a freehand drawing canvas (brush / eraser, colours, sizes, undo, clear, download).
  Documents live in **"piles"** (workbooks) with **sheet tabs** + an add button floating bottom-left.

- **Exercise** — **Gym / Calisthenics / Body** tabs. Gym & Calisthenics list exercises grouped
  by **Push / Pull / Legs / Core**. **Body** opens a **tessellated 3-D-style muscular-anatomy
  wireframe** — a hollow monochrome figure you zoom / pan / pinch, with a **muscle-group sidebar**
  (icons + a labels toggle) that highlights muscles on the figure.

- **Navigate** — a geography explorer with **World / Home / Transport** views; currently centres
  on a home region (London, United Kingdom) and shows **clickable London boroughs**.

- **Finance** — an expense / receipt tracker: a monthly total, an amount + **category** entry
  (Food, Transport, Shopping, Entertainment, Health, Utilities, Other), a description, and
  **Receipts / Breakdown** tabs.

- **Music** — a working ambient-sound generator (Web Audio): choose **Focus / Sleep / Rain /
  Space**, press play, adjust volume.

- **Brain Map** — a spider / skill-web visualisation of the skills the app tracks
  (Arithmetic, Rhythm, Memory, Reasoning, …), showing which are measurable vs. not yet.

- **Activity Log** — a live, timestamped history of everything you open, grouped by date.

---

## Placeholder modules ("Coming soon")
Styled cards that describe a planned feature but aren't interactive yet: **Memory**,
**Patch** (changelog), **Politics**, **Voice** (ambient transcription), **History** (world
history). **Logic** and **Skills** exist but are currently hidden from the nav (re-addable via
*Manage modules*).
