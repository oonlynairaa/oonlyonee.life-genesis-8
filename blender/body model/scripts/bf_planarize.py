# ARCHITECTURAL PANELS v2 — planarize-by-region.
# Flatten each anatomical region toward its own best-fit PLANE so adjacent
# regions (different plane normals) meet at CRISP angular creases = structural
# boundaries / changes in surface direction. Broad planes dominate; complex
# zones (many small regions) get more planes. Then planar-dissolve consolidates
# each panel + keeps the creases, and triangulate. Industrial, not sculptural.
import bpy, sys, os, bmesh, math
import numpy as np
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HERE)
import lib_pipeline as P

MASTER = os.path.abspath(os.path.join(HERE, "..", "blend", "master_base.blend"))
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))


def classify(x, y, z, H):
    zn = z / H; ax = abs(x); front = y < 0.0
    if zn > 0.40 and ax > 0.23:
        return "hand" if zn < 0.50 else "forearm" if zn < 0.63 else "upperarm" if zn < 0.80 else "deltoid"
    if zn < 0.075: return "foot"
    if zn < 0.26:  return "shin" if front else "calf"
    if zn < 0.30:  return "knee"
    if zn < 0.48:  return "quad" if front else "ham"
    if zn < 0.57:  return "glute" if (not front and zn > 0.52) else "pelvis"
    if zn > 0.88:  return "head"
    if zn > 0.82:  return "neck"
    if zn > 0.78 and ax > 0.15: return "deltoid"
    if front:
        return "pec" if zn > 0.70 else ("oblique" if ax > 0.13 else "abs")
    return "trap" if zn > 0.75 else ("lat" if ax > 0.11 else "backmid")


def panel_of(x, y, z, H):
    r = classify(x, y, z, H)
    side = "L" if x < -0.006 else ("R" if x > 0.006 else "M")
    if r == "pec":  return f"pec_{side}"
    if r == "abs":
        band = max(0, min(3, int((0.70 - z / H) / 0.045)))
        return f"abs{band}_{side}"
    if r in ("oblique", "deltoid", "upperarm", "forearm", "hand", "quad", "ham",
             "calf", "shin", "knee", "glute", "lat", "trap"):
        return f"{r}_{'L' if x < 0 else 'R'}"
    return r


def planarize(obj, blend, unsub=1):
    if unsub:
        m = obj.modifiers.new("U", 'DECIMATE'); m.decimate_type = 'UNSUBDIV'; m.iterations = unsub
        bpy.context.view_layer.objects.active = obj; obj.select_set(True)
        bpy.ops.object.modifier_apply(modifier="U"); obj.select_set(False)
    me = obj.data; H = obj.dimensions.z
    co = np.array([[v.co.x, v.co.y, v.co.z] for v in me.vertices])
    panels = {}
    for i, v in enumerate(me.vertices):
        panels.setdefault(panel_of(co[i, 0], co[i, 1], co[i, 2], H), []).append(i)
    for name, idx in panels.items():
        if len(idx) < 4:
            continue
        pts = co[idx]; C = pts.mean(axis=0)
        u, s_, vt = np.linalg.svd(pts - C)
        n = vt[2]                                   # plane normal = smallest-variance axis
        for i in idx:
            d = float(np.dot(co[i] - C, n))
            co[i] = co[i] - blend * d * n
    for i, v in enumerate(me.vertices):
        v.co = Vector(co[i])
    me.update()
    # consolidate coplanar + keep creases, then triangulate
    pl = obj.modifiers.new("P", 'DECIMATE'); pl.decimate_type = 'DISSOLVE'
    pl.angle_limit = math.radians(3.0); pl.delimit = {'NORMAL'}
    tr = obj.modifiers.new("T", 'TRIANGULATE'); tr.quad_method = 'BEAUTY'; tr.ngon_method = 'BEAUTY'; tr.min_vertices = 4
    bpy.context.view_layer.objects.active = obj; obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier="P"); bpy.ops.object.modifier_apply(modifier="T")
    obj.select_set(False)


def render_torso(obj, tag):
    for o in bpy.data.objects:
        if o.type == 'MESH': o.hide_render = (o is not obj)
    for mode, fn in (("wire", f"bf_plz_{tag}_wire"), ("clay", f"bf_plz_{tag}_clay")):
        P.setup_render(mode=mode, res=(950, 1250), samples=40, wire_thickness=0.0016)
        cam, cd = P._make_cam(); cd.type = 'ORTHO'; cd.ortho_scale = 0.62
        cam.location = Vector((0, -6, 1.18)); P._aim(cam, Vector((0, 0, 1.18)))
        bpy.context.scene.render.filepath = f"{RENDERS}/{fn}.png"; bpy.ops.render.render(write_still=True)


for blend in (0.6, 0.85):
    bpy.ops.wm.open_mainfile(filepath=MASTER)
    male = bpy.data.objects.get("Body_Male")
    for o in list(bpy.data.objects):
        if o.type == 'MESH' and o is not male: bpy.data.objects.remove(o, do_unlink=True)
    planarize(male, blend)
    print(f"PLZ blend={blend}:", P.topology_qa(male)['faces'], "faces")
    render_torso(male, f"b{int(blend*100)}")
print("PLZ_DONE")
