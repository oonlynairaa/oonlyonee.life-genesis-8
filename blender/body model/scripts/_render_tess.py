import bpy, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HERE)
import lib_pipeline as P
BL = os.path.abspath(os.path.join(HERE, "..", "blend", "tess_v1.blend"))
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))
bpy.ops.wm.open_mainfile(filepath=BL)
male = bpy.data.objects.get("Body_Male")
for o in bpy.data.objects:
    if o.type == 'MESH':
        o.hide_render = (o is not male)
P.setup_render(mode='wire', res=(1100, 1500), samples=40, wire_thickness=0.0018)
P.render_views(RENDERS, "p2_tess_v2_male_wire")
print("OK_RENDER")
