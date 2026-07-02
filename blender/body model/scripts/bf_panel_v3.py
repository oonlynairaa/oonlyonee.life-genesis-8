# OONLYONEE TORSO PANEL LANGUAGE v3 — authoritative reference pack.
# Uses 02_landmark_ratios (proportions), 05_depth_relief_map (per-panel depth),
# 07_density (large calm facets on chest/abs). Confident LARGE plates (full
# interior flatten + high-angle dissolve kills the square-grid heritage),
# smooth silhouette (front-weighted), crisp stepped seams, flat-shaded.
import bpy, sys, os, math
import numpy as np
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HERE)
import lib_pipeline as P

MASTER = os.path.abspath(os.path.join(HERE, "..", "blend", "master_base.blend"))
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))
BLEND_OUT = os.path.abspath(os.path.join(HERE, "..", "blend", "oonlyonee_torso_panel_language_v1.blend"))

Hh = 1.8                    # male height
AMP = 0.024                 # depth per unit of relative-depth (05)
# landmark z (02 × H)
Z_CLAV, Z_NIP, Z_NAVEL, Z_CROTCH = 0.820*Hh, 0.720*Hh, 0.565*Hh, 0.475*Hh
Z_LOWPEC = 1.245
Z_I1, Z_I2, Z_I3 = 1.175, 1.100, Z_NAVEL          # inscriptions

def rect(x0, x1, z0, z1): return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]

# panel: (name, poly[(x,z)], relative_depth (from 05), priority)
PANELS = []
PANELS.append(("sternum", rect(-0.018, 0.018, Z_LOWPEC, Z_CLAV), -1.0, 100))
PANELS.append(("linea",   rect(-0.014, 0.014, 0.92, Z_LOWPEC),   -1.0, 100))
for zc in (Z_I1, Z_I2, Z_I3):
    PANELS.append((f"inscr_{int(zc*1000)}", rect(-0.066, 0.066, zc-0.008, zc+0.008), -0.7, 90))
PEC_L = [(-0.018,1.30),(-0.018,Z_CLAV),(-0.058,1.485),(-0.135,1.475),(-0.180,1.36),
         (-0.158,1.255),(-0.06,1.248),(-0.024,1.27)]
PANELS.append(("pec_L", PEC_L, 1.0, 60))
PANELS.append(("pec_R", [(-x, z) for (x, z) in PEC_L], 1.0, 60))
LOWARC_L = [(-0.024,1.255),(-0.15,1.255),(-0.145,1.232),(-0.024,1.235)]
PANELS.append(("lowpec_L", LOWARC_L, -0.5, 80))
PANELS.append(("lowpec_R", [(-x, z) for (x, z) in LOWARC_L], -0.5, 80))
CLAV_L = [(-0.022,1.47),(-0.135,1.482),(-0.165,1.462),(-0.055,1.452)]
PANELS.append(("clav_L", CLAV_L, 0.5, 70))
PANELS.append(("clav_R", [(-x, z) for (x, z) in CLAV_L], 0.5, 70))
for i, (z0, z1) in enumerate([(Z_I1,Z_LOWPEC),(Z_I2,Z_I1),(Z_I3,Z_I2),(0.925,Z_I3)]):
    PANELS.append((f"rect_L{i}", rect(-0.066, -0.014, z0, z1), 0.6, 50))
    PANELS.append((f"rect_R{i}", rect(0.014, 0.066, z0, z1), 0.6, 50))
OBL_L = [(-0.066,0.95),(-0.066,1.24),(-0.14,1.255),(-0.185,1.17),(-0.175,1.02),(-0.105,0.945)]
PANELS.append(("obl_L", OBL_L, 0.3, 40))
PANELS.append(("obl_R", [(-x, z) for (x, z) in OBL_L], 0.3, 40))
SERR_L = [(-0.09,1.195),(-0.158,1.29),(-0.188,1.235),(-0.175,1.17),(-0.112,1.18)]
PANELS.append(("serr_L", SERR_L, 0.2, 55))
PANELS.append(("serr_R", [(-x, z) for (x, z) in SERR_L], 0.2, 55))
PELV_L = [(-0.022,0.95),(-0.105,0.975),(-0.15,0.94),(-0.088,0.89),(-0.022,0.91)]
PANELS.append(("pelv_L", PELV_L, -0.7, 45))
PANELS.append(("pelv_R", [(-x, z) for (x, z) in PELV_L], -0.7, 45))
POFF = {n: rel * AMP for (n, poly, rel, pr) in PANELS}; POFF["torso"] = 0.0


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
    for name, poly, rel, pr in PANELS:
        if pr > bp and pip((x, z), poly): best, bp = name, pr
    return best


bpy.ops.wm.open_mainfile(filepath=MASTER)
male = bpy.data.objects.get("Body_Male")
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o is not male: bpy.data.objects.remove(o, do_unlink=True)
me = male.data
co = np.array([[v.co.x, v.co.y, v.co.z] for v in me.vertices])
nrm = np.array([[v.normal.x, v.normal.y, v.normal.z] for v in me.vertices])

def front_w(i):
    x, y, z = co[i]; ny = nrm[i][1]
    if not (0.88 < z < 1.50 and abs(x) < 0.205): return 0.0
    return max(0.0, min(1.0, (-ny - 0.30) / 0.42))

groups = {}
for i in range(len(co)):
    if front_w(i) > 0.0:
        groups.setdefault(assign(co[i][0], co[i][2]), []).append(i)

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
        co[i] = co[i] - 1.0 * w * d * n + off * w * n     # FULL flatten interior
for i, v in enumerate(me.vertices): v.co = Vector(co[i])
me.update()

# LARGE confident plates: aggressive coplanar dissolve then minimal beauty-tri
pl = male.modifiers.new("P", 'DECIMATE'); pl.decimate_type = 'DISSOLVE'
pl.angle_limit = math.radians(7.0); pl.delimit = {'NORMAL'}
tr = male.modifiers.new("T", 'TRIANGULATE'); tr.quad_method = 'BEAUTY'; tr.ngon_method = 'BEAUTY'; tr.min_vertices = 5
bpy.context.view_layer.objects.active = male; male.select_set(True)
bpy.ops.object.modifier_apply(modifier="P"); bpy.ops.object.modifier_apply(modifier="T")
male.select_set(False)
for p in male.data.polygons: p.use_smooth = False
print("v3 faces:", P.topology_qa(male)['faces'])

cc = bpy.data.collections.new("BoundaryNetwork"); bpy.context.scene.collection.children.link(cc)
for name, poly, rel, pr in PANELS:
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
    P.setup_render(mode=mode, res=(1000, 1300), samples=48, wire_thickness=0.0017)
    if mode == 'clay':
        for p in male.data.polygons: p.use_smooth = False
    cam, cd = P._make_cam(); cd.type = 'ORTHO'; cd.ortho_scale = 0.62
    cam.location = Vector((0, -6, 1.19)); P._aim(cam, Vector((0, 0, 1.19)))
    bpy.context.scene.render.filepath = out; bpy.ops.render.render(write_still=True)
rend('clay', f"{RENDERS}/torso_arch_panel_clay.png")
rend('wire', f"{RENDERS}/torso_arch_panel_wire.png")
print("V3_DONE")
