# OONLYONEE TORSO PANEL LANGUAGE v1 — designed boundary network (male torso).
# The panel boundaries are INTENTIONALLY authored from the approved male
# reference (polylines in front-view x,z), NOT inferred from segmentation.
# Panels are broad planar facets meeting at CRISP STEPPED SEAMS. Flat-shaded.
# Deliverables: torso_arch_panel_clay.png / _wire.png / v1.blend + boundary curves.
import bpy, sys, os, bmesh, math
import numpy as np
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HERE)
import lib_pipeline as P

MASTER = os.path.abspath(os.path.join(HERE, "..", "blend", "master_base.blend"))
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))
BLEND_OUT = os.path.abspath(os.path.join(HERE, "..", "blend", "oonlyonee_torso_panel_language_v1.blend"))

# ── designed panels: polygon in (x,z), depth offset (m, +out/-in), priority ────
# authored from the male reference torso (heights z: clavicle~1.44, xiphoid~1.27,
# navel~1.05, pubis~0.98; half-width chest~0.19, waist~0.15).
def rect(x0, x1, z0, z1): return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]

PANELS = []  # (name, poly[(x,z)], offset, priority)  higher priority wins overlaps
# central structural seams (recessed)
PANELS.append(("sternum",  rect(-0.016, 0.016, 1.27, 1.45), -0.011, 100))
PANELS.append(("linea",    rect(-0.012, 0.012, 1.00, 1.27), -0.012, 100))
# rectus inscription strips (recessed thin horizontals) — the 8-pack seams
for zc in (1.185, 1.125, 1.065):
    PANELS.append((f"inscr_{int(zc*1000)}", rect(-0.062, 0.062, zc-0.007, zc+0.007), -0.006, 90))
# pectoral plates (raised) — bounded by clavicle, deltopectoral, lower arc, sternum
PEC_L = [(-0.016,1.30),(-0.016,1.44),(-0.055,1.455),(-0.13,1.45),(-0.178,1.35),
         (-0.155,1.285),(-0.06,1.275),(-0.02,1.29)]
PANELS.append(("pec_L", PEC_L, 0.019, 60))
PANELS.append(("pec_R", [(-x, z) for (x, z) in PEC_L], 0.019, 60))
# clavicle ridges (raised, above pec)
CLAV_L = [(-0.02,1.44),(-0.13,1.45),(-0.16,1.435),(-0.05,1.425)]
PANELS.append(("clav_L", CLAV_L, 0.008, 70))
PANELS.append(("clav_R", [(-x, z) for (x, z) in CLAV_L], 0.008, 70))
# rectus abdominis cells (raised) — two columns, four bands = 8-pack
for i, (z0, z1) in enumerate([(1.192,1.245),(1.132,1.178),(1.072,1.118),(1.005,1.058)]):
    PANELS.append((f"rect_L{i}", rect(-0.062, -0.013, z0, z1), 0.010, 50))
    PANELS.append((f"rect_R{i}", rect(0.013, 0.062, z0, z1), 0.010, 50))
# external oblique diagonal side planes (slightly recessed, side-facing)
OBL_L = [(-0.062,1.00),(-0.062,1.235),(-0.135,1.255),(-0.182,1.18),(-0.172,1.045),(-0.10,0.985)]
PANELS.append(("obl_L", OBL_L, -0.002, 40))
PANELS.append(("obl_R", [(-x, z) for (x, z) in OBL_L], -0.002, 40))
# serratus digitations (raised, interlocking upper-lateral)
SERR_L = [(-0.088,1.20),(-0.155,1.285),(-0.185,1.235),(-0.172,1.175),(-0.11,1.185)]
PANELS.append(("serr_L", SERR_L, 0.006, 55))
PANELS.append(("serr_R", [(-x, z) for (x, z) in SERR_L], 0.006, 55))
# inguinal / pelvic V (recessed)
PELV_L = [(-0.02,1.00),(-0.10,1.02),(-0.145,0.985),(-0.085,0.935),(-0.02,0.955)]
PANELS.append(("pelv_L", PELV_L, -0.004, 45))
PANELS.append(("pelv_R", [(-x, z) for (x, z) in PELV_L], -0.004, 45))


def pip(pt, poly):
    x, z = pt; inside = False; n = len(poly); j = n - 1
    for i in range(n):
        xi, zi = poly[i]; xj, zj = poly[j]
        if ((zi > z) != (zj > z)) and (x < (xj - xi) * (z - zi) / (zj - zi + 1e-12) + xi):
            inside = not inside
        j = i
    return inside


def assign(cx, cz, front):
    best = None; bestp = -1
    for name, poly, off, pr in PANELS:
        if pr > bestp and pip((cx, cz), poly):
            best = (name, off); bestp = pr
    return best  # or None


# ── isolate torso, panelize ────────────────────────────────────────────────────
bpy.ops.wm.open_mainfile(filepath=MASTER)
male = bpy.data.objects.get("Body_Male")
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o is not male: bpy.data.objects.remove(o, do_unlink=True)

# subdivide once for boundary resolution, then isolate the trunk
sub = male.modifiers.new("S", 'SUBSURF'); sub.subdivision_type = 'SIMPLE'; sub.levels = 1
bpy.context.view_layer.objects.active = male; male.select_set(True)
bpy.ops.object.modifier_apply(modifier="S"); male.select_set(False)

bm = bmesh.new(); bm.from_mesh(male.data)
bm.faces.ensure_lookup_table()
kill = [f for f in bm.faces if not (0.93 < f.calc_center_median().z < 1.52
                                    and abs(f.calc_center_median().x) < 0.205)]
bmesh.ops.delete(bm, geom=kill, context='FACES')
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')

# assign each face → panel; store offset per vert (max-priority panel touching it)
face_panel = {}
for f in bm.faces:
    c = f.calc_center_median()
    a = assign(c.x, c.z, c.y < 0)
    face_panel[f.index] = a[0] if a else "torso"
poff = {name: off for (name, poly, off, pr) in PANELS}
poff["torso"] = 0.0

# per-vertex offset = offset of its dominant panel (majority of incident faces)
vpanel = {}
for v in bm.verts:
    from collections import Counter
    cnt = Counter(face_panel[f.index] for f in v.link_faces)
    vpanel[v.index] = cnt.most_common(1)[0][0] if cnt else "torso"

bm.to_mesh(male.data); bm.free()
me = male.data

# planarize each panel to its plane + step along outward normal
co = np.array([[v.co.x, v.co.y, v.co.z] for v in me.vertices])
groups = {}
for i in range(len(co)): groups.setdefault(vpanel[i], []).append(i)
BLEND = 0.82
for name, idx in groups.items():
    if len(idx) < 4: continue
    pts = co[idx]; C = pts.mean(axis=0)
    _, _, vt = np.linalg.svd(pts - C); n = vt[2]
    outward = np.array([C[0], C[1], 0.0])
    if np.linalg.norm(outward) > 1e-6 and np.dot(n, outward) < 0: n = -n
    off = poff.get(name, 0.0)
    for i in idx:
        d = float(np.dot(co[i] - C, n))
        co[i] = co[i] - BLEND * d * n + off * n
for i, v in enumerate(me.vertices): v.co = Vector(co[i])
me.update()

# consolidate coplanar interiors (keep the stepped seams), FLAT shade
pl = male.modifiers.new("P", 'DECIMATE'); pl.decimate_type = 'DISSOLVE'
pl.angle_limit = math.radians(2.5); pl.delimit = {'NORMAL'}
bpy.context.view_layer.objects.active = male; male.select_set(True)
bpy.ops.object.modifier_apply(modifier="P"); male.select_set(False)
for p in male.data.polygons: p.use_smooth = False
print("PANELS:", P.topology_qa(male)['faces'], "faces")

# boundary curves as first-class geometry (front-projected polylines)
curve_col = bpy.data.collections.new("BoundaryNetwork")
bpy.context.scene.collection.children.link(curve_col)
def surf_y(x, z):
    return -0.30  # authored front plane depth (approx torso front)
for name, poly, off, pr in PANELS:
    cu = bpy.data.curves.new(f"bc_{name}", 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('POLY'); sp.points.add(len(poly))
    for k, (x, z) in enumerate(list(poly) + [poly[0]]):
        sp.points[k].co = (x, surf_y(x, z), z, 1.0)
    ob = bpy.data.objects.new(f"bc_{name}", cu); curve_col.objects.link(ob)

bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)

# ── render: FLAT-shaded clay first (acceptance), then wire ──────────────────────
for o in bpy.data.objects:
    if o.type == 'MESH': o.hide_render = (o is not male)
    if o.type == 'CURVE': o.hide_render = True

def torso_render(mode, out):
    P.setup_render(mode=mode, res=(950, 1250), samples=48, wire_thickness=0.0017)
    if mode == 'clay':
        for p in male.data.polygons: p.use_smooth = False
    cam, cd = P._make_cam(); cd.type = 'ORTHO'; cd.ortho_scale = 0.60
    cam.location = Vector((0, -6, 1.20)); P._aim(cam, Vector((0, 0, 1.20)))
    bpy.context.scene.render.filepath = out; bpy.ops.render.render(write_still=True)

torso_render('clay', f"{RENDERS}/torso_arch_panel_clay.png")
torso_render('wire', f"{RENDERS}/torso_arch_panel_wire.png")
print("PANEL_LANG_DONE")
