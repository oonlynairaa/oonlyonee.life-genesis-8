# Legacy models (pre-Blender)

Archived here for reference. **Superseded** by the Blender master anatomical
asset in [`../blender/body model/`](../blender/body%20model/), which is now the
source of truth for OonlyOnee.life anatomy.

## `pre-blender-svg-anatomy/`

The original **procedural SVG anatomy** that lived inside the application
(`artifacts/maths-practice`) — a 2.5-D wireframe body drawn from a hand-authored
tube/patch spec and animated per-frame in the browser:

- `AnatomyBody.tsx` — the SVG renderer, loft/tessellation engine, interaction
  (rotate/zoom/pan, muscle hover/select, arm-rise, floor/shadow, etc.).
- `anatomyData.ts` — the body spec (tubes, patches, seams, heart, leg splay,
  female derivation).

This was always a **temporary prototype** to be replaced by the Blender asset.
It is frozen; the copies here are a snapshot. The live app still renders it as a
placeholder until the Blender model is integrated. Do not develop it further.

## Current models

The production anatomical asset is built in Blender under
`blender/body model/` (master `.blend`, `.glb` exports, the reproducible
headless pipeline, and the authoritative reference pack).
