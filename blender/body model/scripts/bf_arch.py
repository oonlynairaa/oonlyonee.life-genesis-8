# ARCHITECTURAL PANELS v3 — planarize + per-panel DEPTH STEP.
# Each panel is flattened to its plane AND offset along its outward normal by a
# small per-panel amount, so neighbouring flat panels meet at CRISP STEP EDGES
# (structural boundaries = changes in surface direction) instead of merging.
# Broad flat planes, hard boundaries, industrial — not soft muscle bulges.
import bpy, sys, os, math
import numpy as np
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HERE)
import lib_pipeline as P

MASTER = os.path.abspath(os.path.join(HERE, "..", "blend", "master_base.blend"))
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))
BLEND_OUT = os.path.abspath(os.path.join(HERE, "..", "blend", "arch_torso.blend"))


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
    side = "L" if x < -0.010 else ("R" if x > 0.010 else "M")
    if r == "pec":  return f"pec_{side}"
    if r == "abs":
        band = max(0, min(3, int((0.70 - z / H) / 0.045)))
        return f"abs{band}_{side}"
    if r in ("oblique", "deltoid", "upperarm", "forearm", "hand", "quad", "ham",
             "calf", "shin", "knee", "glute", "lat", "trap"):
        return f"{r}_{'L' if x < 0 else 'R'}"
    return r


def offset_for(panel):
    if panel.startswith("pec_M"):                    return -0.008   # sternum groove
    if panel.startswith("abs") and panel.endswith("_M"): return -0.010  # linea alba
    if panel.startswith("abs"):                      return 0.011    # ab cells raised
    if panel.startswith("pec"):                      return 0.018    # pec plates
    if panel.startswith("deltoid"):                  return 0.013
    if panel.startswith("trap"):                     return 0.011
    if panel.startswith("lat"):                      return 0.007
    if panel.startswith("oblique"):                  return -0.004
    return 0.0


def build(obj, blend=0.7, unsub=1):
    m = obj.modifiers.new("U", 'DECIMATE'); m.decimate_type = 'UNSUBDIV'; m.iterations = unsub
    bpy.context.view_layer.objects.active = obj; obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier="U"); obj.select_set(False)
    me = obj.data; H = obj.dimensions.z
    co = np.array([[v.co.x, v.co.y, v.co.z] for v in me.vertices])
    panels = {}
    for i in range(len(co)):
        panels.setdefault(panel_of(co[i, 0], co[i, 1], co[i, 2], H), []).append(i)
    for name, idx in panels.items():
        if len(idx) < 4:
            continue
        pts = co[idx]; C = pts.mean(axis=0)
        _, _, vt = np.linalg.svd(pts - C)
        n = vt[2]
        outward = np.array([C[0], C[1], 0.0])
        if np.linalg.norm(outward) > 1e-6 and np.dot(n, outward) < 0:
            n = -n
        off = offset_for(name)
        for i in idx:
            d = float(np.dot(co[i] - C, n))
            co[i] = co[i] - blend * d * n + off * n
    for i, v in enumerate(me.vertices):
        v.co = Vector(co[i])
    me.update()
    pl = obj.modifiers.new("P", 'DECIMATE'); pl.decimate_type = 'DISSOLVE'
    pl.angle_limit = math.radians(2.0); pl.delimit = {'NORMAL'}
    tr = obj.modifiers.new("T", 'TRIANGULATE'); tr.quad_method = 'BEAUTY'; tr.ngon_method = 'BEAUTY'; tr.min_vertices = 4
    bpy.context.view_layer.objects.active = obj; obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier="P"); bpy.ops.object.modifier_apply(modifier="T")
    obj.select_set(False)


bpy.ops.wm.open_mainfile(filepath=MASTER)
male = bpy.data.objects.get("Body_Male")
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o is not male: bpy.data.objects.remove(o, do_unlink=True)
build(male)
print("ARCH:", P.topology_qa(male))
bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)

for o in bpy.data.objects:
    if o.type == 'MESH': o.hide_render = (o is not male)
for mode, fn in (("wire", "bf_arch_torso_wire"), ("clay", "bf_arch_torso_clay")):
    P.setup_render(mode=mode, res=(950, 1250), samples=44, wire_thickness=0.0016)
    cam, cd = P._make_cam(); cd.type = 'ORTHO'; cd.ortho_scale = 0.62
    cam.location = Vector((0, -6, 1.18)); P._aim(cam, Vector((0, 0, 1.18)))
    bpy.context.scene.render.filepath = f"{RENDERS}/{fn}.png"; bpy.ops.render.render(write_still=True)
print("ARCH_DONE")
