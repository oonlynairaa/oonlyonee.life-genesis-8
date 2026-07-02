# Probe — proves the end-to-end loop works: build placeholder geometry, apply
# the wireframe visual language, render the canonical views. This is NOT the
# asset; it only validates the pipeline before real modelling begins.
import bpy, sys, os
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HERE)
import lib_pipeline as P

RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))

P.reset_scene()
cols = P.ensure_layers()

# placeholder: a rounded, quad-topology standing form (subsurfed cube) — just
# enough to confirm framing, wireframe look and the view set.
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 1.0))
body = bpy.context.active_object
body.name = "PLACEHOLDER_Body"
body.scale = (0.42, 0.24, 0.95)
bpy.ops.object.transform_apply(scale=True)
sub = body.modifiers.new("Sub", "SUBSURF")
sub.levels = sub.render_levels = 3
bpy.ops.object.modifier_apply(modifier="Sub")
P.link_to(body, cols["Skin"])
P.as_wireframe(body, thickness=0.006)

P.setup_render(res=(1000, 1300), samples=24)
paths = P.render_views(RENDERS, "00_probe", center=Vector((0, 0, 1.0)), ortho_scale=2.6)
print("RENDERED", *paths, sep="\n")
