# Re-open the saved realistic-male base and render with AUTO-FIT framing (and a
# slightly thinner wire) — confirms the base is reusable and the framing fix.
import bpy, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HERE)
import lib_pipeline as P
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))
BASE = os.path.abspath(os.path.join(HERE, "..", "blend", "base_realistic_male.blend"))

bpy.ops.wm.open_mainfile(filepath=BASE)

# thin the wires a little so the dense base reads as a mesh, not a silhouette
for o in bpy.context.scene.objects:
    for m in o.modifiers:
        if m.type == 'WIREFRAME':
            m.thickness = 0.0022

P.setup_render(res=(1100, 1500), samples=32)
paths = P.render_views(RENDERS, "02_base_male")   # auto-fit
print("RENDERED", *paths, sep="\n")
