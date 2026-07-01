# Patch Notes

Running changelog of notable changes to **oonlyonee.life**. Newest first.

---

## 2026-07-01

### Layout — floating cards + slots
- Every module now renders inside one centred **floating glass card**. Its chrome
  no longer lives inside the card — a new **CardSlots** system floats controls
  *outside* the card in three slots: **top-right** (above), **bottom-left**
  (below), and **left** (beside).
- **Scroll indicator** reworked: from lines → **capsules** that extend outward and
  **float outside** the card (vertical bar to the right, horizontal below). Depth
  hierarchy (front bright, back faint); the size "slope" only appears while
  actively scrolling and settles to uniform dots at rest; solid opaque fills.

### Navigation bar
- **Drag** softened and made deliberate. The **bin / folder** drop targets are now
  **stationary** above the bar — you can aim at them, click them, or move the
  pointer *past* them without selecting. Modules stay **contained within the bar**
  and return to their slot if released on nothing.
- **Glyphs** render as clean **solid** shapes (transparency moved off the stroke),
  removing the muddy overlapping-shade look.

### Sheet module
- Rebuilt around the card + slots: the card holds **only the workspace**.
  - **Mode selector** (Cells · Sheet · Presentation · Draw) → **top-right** capsule.
  - **Pile** (workbook) selector + **sheet tabs** + **add (+)** → **bottom-left**
    standalone capsules.
  - **Slide previews** → a standalone card floating **left**, with **add** as its
    own +-capsule (tooltip) below the previews.
- **Cells** = effectively-infinite virtualized grid. **Sheet** = resizable A4 page
  (coming soon). **Presentation** and **Draw** retained. Mode switches swipe.
- **Piles** replace the workbook concept (multiple sheets per pile).
- Removed the clipboard emoji from Recents; **no coloured emojis** anywhere.
- **Wide card** toggle added to Settings.

### Exercise — Body (anatomy)
- Replaced the old low-poly figure with a **tessellated 3D-style muscular anatomy
  wireframe**: dense generalized-cylinder mesh, front-bright / back-faint line
  hierarchy, a **muscle-group sidebar** with anatomical icons, a **labels** toggle,
  and **zoom / pan / pinch / reset**. Muscle groups are individually targetable.

### Maths module
- Operation selector restyled as a **pill capsule** matching the app's other
  category selectors; **modes moved top-right** outside the card; **score floats
  left**. The card holds only the question, answer box and numpad.

### Governance / docs
- Governance **Rule 2** updated: completed pending instructions are **not deleted**
  — completion is logged to a sequential **"completed instructions"** folder.
