# OonlyOnee.life Anatomical Reference Pack

This pack turns the approved male and female reference sheets into a controlled production specification for Blender reconstruction.

## Canonical source images

- `ref_male.png`
- `ref_female.png`

These define the approved visual style, panel language, tessellation rhythm, and overall proportions. They are not assumed to be perfectly geometrically consistent across every panel.

## Recommended use order

1. Read `01_reference_authority.md`.
2. Lock proportions using `02_landmark_ratios.csv`.
3. Build and compare silhouettes using `03_orthographic_and_silhouette_spec.md`.
4. Construct the panel boundary network using `04_panel_boundary_network.md`.
5. Apply surface depth using `05_depth_relief_map.csv`.
6. Design edge flow using `06_tessellation_flow.md`.
7. Apply adaptive density using `07_density_map.csv`.
8. Check cross-sections using `08_cross_sections.csv`.
9. Use `09_acceptance_checklist.md` before advancing.
10. Give `10_claude_master_instruction.md` to Claude.

## Important limitation

The approved sheets are style references generated from multiple views. Do not blindly copy every visible triangle as though all views came from one mathematically identical mesh. Build one coherent 3D body first, then reproduce the shared visual language consistently.
