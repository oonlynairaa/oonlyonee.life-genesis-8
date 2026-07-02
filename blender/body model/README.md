# OonlyOnee — Master Anatomical Asset (R&D)

Standalone R&D for the definitive human asset. **The application
(`../oonlyonee.life`) must stay completely untouched** until this reaches
production quality. This is a script-driven, headless-first Blender pipeline so
every step is reproducible and version-controllable.

## Environment
- Blender **5.1.2** — `C:\Program Files\Blender Foundation\Blender 5.1\blender.exe`
- Run headless: `blender --background --factory-startup --python scripts\<name>.py`

## Decisions locked
- **Base topology:** hybrid retopo — start from a proven CC0 base, rework toward
  the bespoke aesthetic.
- **Proportion canon:** realistic (~7.5 heads).
- **Primary visual style:** hollow, self-lit **wireframe** on near-black
  (continues the app's acute-isosceles tessellation language).

## Layout
- `scripts/lib_pipeline.py` — reusable harness: anatomical **layer** collections
  (Skin/Muscles/Skeleton/Tendons/Ligaments/Organs/Nervous/Vessels), the
  wireframe material + `as_wireframe`, and auto-fitting `render_views`
  (front / side / 3-4).
- `scripts/00_probe.py` — pipeline smoke test (placeholder).
- `scripts/01_inspect_base.py` — appends + measures the CC0 base meshes.
- `scripts/02_reframe.py` — re-renders the saved base with auto-fit.
- `reference/human-base-meshes/` — CC0 **Human Base Meshes** bundle
  (Blender Studio, from archive.org). Realistic male base =
  `GEO-body_male_realistic`: **15,093 verts, 100% quads, 1.800 m**.
- `blend/base_realistic_male.blend` — working base (wireframe + saved).
- `renders/` — canonical view renders, one set per iteration.

## Loop
1. Edit / add a build script under `scripts/`.
2. Run it headless (above).
3. It renders the canonical views to `renders/`.
4. Review the PNGs; iterate.

## Next
Establish the wireframe **visual language** (depth-faded hidden edges,
double-sided, adjustable opacity/thickness) and begin the retopo pass toward the
bespoke topology.
