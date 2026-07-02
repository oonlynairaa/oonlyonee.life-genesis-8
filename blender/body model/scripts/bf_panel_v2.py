# OONLYONEE TORSO PANEL LANGUAGE v2 — plates, smooth silhouette, large planes.
# Think of the torso as separate architectural PLATES meeting perfectly. The
# SILHOUETTE stays smooth/anatomical: planarisation is weighted by how FRONT-
# facing a vertex is, so side/profile verts keep the smooth body form while the
# internal front panels become large confident planes with crisp stepped seams.
import bpy, sys, os, math
import numpy as np
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HERE)
import lib_pipeline as P

MASTER = os.path.abspath(os.path.join(HERE, "..", "blend", "master_base.blend"))
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))
BLEND_OUT = os.path.abspath(os.path.join(HERE, "..", "blend", "oonlyonee_torso_panel_language_v1.blend"))


def rect(x0, x1, z0, z1): return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]

PANELS = []
PANELS.append(("sternum",  rect(-0.017, 0.017, 1.27, 1.45), -0.012, 100))
PANELS.append(("linea",    rect(-0.013, 0.013, 1.00, 1.27), -0.013, 100))
for zc in (1.185, 1.125, 1.065):
    PANELS.append((f"inscr_{int(zc*1000)}", rect(-0.064, 0.064, zc-0.008, zc+0.008), -0.007, 90))
PEC_L = [(-0.017,1.30),(-0.017,1.44),(-0.055,1.455),(-0.13,1.45),(-0.178,1.35),
         (-0.155,1.285),(-0.06,1.275),(-0.02,1.29)]
PANELS.append(("pec_L", PEC_L, 0.020, 60))
PANELS.append(("pec_R", [(-x, z) for (x, z) in PEC_L], 0.020, 60))
CLAV_L = [(-0.02,1.44),(-0.13,1.45),(-0.16,1.435),(-0.05,1.425)]
PANELS.append(("clav_L", CLAV_L, 0.009, 70))
PANELS.append(("clav_R", [(-x, z) for (x, z) in CLAV_L], 0.009, 70))
for i, (z0, z1) in enumerate([(1.192,1.245),(1.132,1.178),(1.072,1.118),(1.005,1.058)]):
    PANELS.append((f"rect_L{i}", rect(-0.064, -0.013, z0, z1), 0.011, 50))
    PANELS.append((f"rect_R{i}", rect(0.013, 0.064, z0, z1), 0.011, 50))
OBL_L = [(-0.064,1.00),(-0.064,1.235),(-0.135,1.255),(-0.182,1.18),(-0.172,1.045),(-0.10,0.985)]
PANELS.append(("obl_L", OBL_L, -0.003, 40))
PANELS.append(("obl_R", [(-x, z) for (x, z) in OBL_L], -0.003, 40))
SERR_L = [(-0.088,1.20),(-0.155,1.285),(-0.185,1.235),(-0.172,1.175),(-0.11,1.185)]
PANELS.append(("serr_L", SERR_L, 0.007, 55))
PANELS.append(("serr_R", [(-x, z) for (x, z) in SERR_L], 0.007, 55))
PELV_L = [(-0.02,1.00),(-0.10,1.02),(-0.145,0.985),(-0.085,0.935),(-0.02,0.955)]
PANELS.append(("pelv_L", PELV_L, -0.005, 45))
PANELS.append(("pelv_R", [(-x, z) for (x, z) in PELV_L], -0.005, 45))
POFF = {n: o for (n, poly, o, pr) in PANELS}; POFF["torso"] = 0.0


def pip(pt, poly):
    x, z = pt; inside = False; n = len(poly); j = n - 1
    for i in range(n):
        xi, zi = poly[i]; xj, zj = poly[j]
        if ((zi > z) != (zj > z)) and (x < (xj - xi) * (z - zi) / (zj - zi + 1e-12) + xi):
            inside = not inside
        j = i
    return inside


def assign(x, z):
    best = "torso"; bp = -1
    for name, poly, off, pr in PANELS:
        if pr > bp and pip((x, z), poly): best, bp = name, pr
    return best


bpy.ops.wm.open_mainfile(filepath=MASTER)
male = bpy.data.objects.get("Body_Male")
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o is not male: bpy.data.objects.remove(o, do_unlink=True)
me = male.data
co = np.array([[v.co.x, v.co.y, v.co.z] for v in me.vertices])
nrm = np.array([[v.normal.x, v.normal.y, v.normal.z] for v in me.vertices])

# front-facing weight: 1 where surface faces front (panels), 0 at sides (keep
# silhouette smooth). torso band only.
def front_w(i):
    x, y, z = co[i]; ny = nrm[i][1]
    if not (0.92 < z < 1.50 and abs(x) < 0.205): return 0.0
    return max(0.0, min(1.0, (-ny - 0.30) / 0.45))

groups = {}
for i in range(len(co)):
    w = front_w(i)
    if w <= 0.0: continue
    groups.setdefault(assign(co[i][0], co[i][2]), []).append(i)

BLEND = 0.9
for name, idx in groups.items():
    if len(idx) < 4: continue
    pts = co[idx]; C = pts.mean(axis=0)
    _, _, vt = np.linalg.svd(pts - C); n = vt[2]
    outward = np.array([C[0], C[1], 0.0])
    if np.linalg.norm(outward) > 1e-6 and np.dot(n, outward) < 0: n = -n
    off = POFF.get(name, 0.0)
    for i in idx:
        w = front_w(i)
        d = float(np.dot(co[i] - C, n))
        co[i] = co[i] - BLEND * w * d * n + off * w * n
for i, v in enumerate(me.vertices): v.co = Vector(co[i])
me.update()

# consolidate coplanar interiors into LARGE plates, keep stepped seams, FLAT shade
pl = male.modifiers.new("P", 'DECIMATE'); pl.decimate_type = 'DISSOLVE'
pl.angle_limit = math.radians(4.0); pl.delimit = {'NORMAL'}
bpy.context.view_layer.objects.active = male; male.select_set(True)
bpy.ops.object.modifier_apply(modifier="P"); male.select_set(False)
for p in male.data.polygons: p.use_smooth = False
print("PANELS v2:", P.topology_qa(male)['faces'], "faces")

# boundary curves (first-class)
cc = bpy.data.collections.new("BoundaryNetwork"); bpy.context.scene.collection.children.link(cc)
for name, poly, off, pr in PANELS:
    cu = bpy.data.curves.new(f"bc_{name}", 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('POLY'); sp.points.add(len(poly))
    for k, (x, z) in enumerate(list(poly) + [poly[0]]):
        sp.points[k].co = (x, -0.28, z, 1.0)
    cc.objects.link(bpy.data.objects.new(f"bc_{name}", cu))
bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)

for o in bpy.data.objects:
    if o.type == 'MESH': o.hide_render = (o is not male)
    if o.type == 'CURVE': o.hide_render = True
def rend(mode, out):
    P.setup_render(mode=mode, res=(950, 1250), samples=48, wire_thickness=0.0017)
    if mode == 'clay':
        for p in male.data.polygons: p.use_smooth = False
    cam, cd = P._make_cam(); cd.type = 'ORTHO'; cd.ortho_scale = 0.60
    cam.location = Vector((0, -6, 1.20)); P._aim(cam, Vector((0, 0, 1.20)))
    bpy.context.scene.render.filepath = out; bpy.ops.render.render(write_still=True)
rend('clay', f"{RENDERS}/torso_arch_panel_clay.png")
rend('wire', f"{RENDERS}/torso_arch_panel_wire.png")
print("V2_DONE")
