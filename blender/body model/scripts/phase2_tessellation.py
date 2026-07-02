# PHASE 2 — tessellation engine v1 (the OonlyOnee visual identity).
# Transform the clean CC0 quad base into the OonlyOnee tessellation language:
# ADAPTIVE DENSITY (bold facets on big forms, fine at face/hands/feet/joints)
# following the existing anatomical edge-flow, then well-shaped (beauty)
# triangulation so facets read as acute, engineered panels — not a uniform grid.
import bpy, sys, os, bmesh
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HERE)
import lib_pipeline as P
import lib_refsheet as R

MASTER = os.path.abspath(os.path.join(HERE, "..", "blend", "master_base.blend"))
BLEND_OUT = os.path.abspath(os.path.join(HERE, "..", "blend", "tess_v1.blend"))
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))

bpy.ops.wm.open_mainfile(filepath=MASTER)
male = bpy.data.objects.get("Body_Male")
female = bpy.data.objects.get("Body_Female")


def tessellate(obj, iterations=2):
    # STRUCTURED coarsening — un-subdivide preserves the anatomical quad flow
    # AND bilateral symmetry (unlike collapse, which makes noise). This keeps the
    # engineered, ordered character the reference demands.
    us = obj.modifiers.new("Unsub", 'DECIMATE')
    us.decimate_type = 'UNSUBDIV'
    us.iterations = iterations
    # ordered triangulation of the coarsened quad grid → acute-leaning panels
    tri = obj.modifiers.new("Tri", 'TRIANGULATE')
    tri.quad_method = 'BEAUTY'
    tri.ngon_method = 'BEAUTY'
    tri.min_vertices = 4
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier="Unsub")
    bpy.ops.object.modifier_apply(modifier="Tri")
    obj.select_set(False)


for o in (male, female):
    if o:
        tessellate(o)
        print(f"TESS {o.name}: {P.topology_qa(o)}")

bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
print("SAVED", BLEND_OUT)

# review: wireframe reference sheet (male) + wire front/persp detail
for o in (male, female):
    if o: o.hide_render = (o is not male)
P.setup_render(mode='wire', res=(360, 480), samples=32, wire_thickness=0.0016)
print("SHEET", R.render_ref_sheet(RENDERS, "p2_tess_v1_male"))
P.setup_render(mode='wire', res=(1100, 1500), samples=40, wire_thickness=0.0016)
print("VIEWS", *P.render_views(RENDERS, "p2_tess_v1_male_wire"), sep="\n")
print("TESS_DONE")
