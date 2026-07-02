# ARCHITECTURAL PANELS test — planar faceting, NOT soft muscle relief.
# Planar-dissolve merges near-coplanar faces into broad planes and keeps edges
# only where surface DIRECTION changes past an angle threshold => large planes
# dominate, crisp structural boundaries, fine facets only where curvature is
# high. Tests several thresholds on the base torso. Industrial, not sculptural.
import bpy, sys, os, bmesh, math
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HERE)
import lib_pipeline as P

MASTER = os.path.abspath(os.path.join(HERE, "..", "blend", "master_base.blend"))
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))


def prep_base():
    bpy.ops.wm.open_mainfile(filepath=MASTER)
    male = bpy.data.objects.get("Body_Male")
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o is not male:
            bpy.data.objects.remove(o, do_unlink=True)
    return male


def planar_facet(obj, angle_deg):
    d = obj.modifiers.new("Planar", 'DECIMATE')
    d.decimate_type = 'DISSOLVE'
    d.angle_limit = math.radians(angle_deg)
    d.use_dissolve_boundaries = False
    d.delimit = {'NORMAL'}
    tri = obj.modifiers.new("Tri", 'TRIANGULATE')
    tri.quad_method = 'BEAUTY'; tri.ngon_method = 'BEAUTY'; tri.min_vertices = 4
    bpy.context.view_layer.objects.active = obj; obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier="Planar")
    bpy.ops.object.modifier_apply(modifier="Tri")
    obj.select_set(False)


def render_torso(obj, tag):
    for o in bpy.data.objects:
        if o.type == 'MESH':
            o.hide_render = (o is not obj)
    for mode, fn in (("wire", f"bf_planar_{tag}_wire"), ("clay", f"bf_planar_{tag}_clay")):
        P.setup_render(mode=mode, res=(950, 1250), samples=40, wire_thickness=0.0016)
        cam, cd = P._make_cam(); cd.type = 'ORTHO'; cd.ortho_scale = 0.62
        cam.location = Vector((0, -6, 1.18)); P._aim(cam, Vector((0, 0, 1.18)))
        bpy.context.scene.render.filepath = f"{RENDERS}/{fn}.png"
        bpy.ops.render.render(write_still=True)


for ang in (5, 9, 14):
    male = prep_base()
    planar_facet(male, ang)
    print(f"PLANAR {ang}deg:", P.topology_qa(male)['faces'], "faces")
    render_torso(male, f"{ang}deg")
print("PLANAR_DONE")
