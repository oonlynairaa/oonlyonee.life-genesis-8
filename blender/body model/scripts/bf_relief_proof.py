# BF-PANEL relief PROOF (Step 2 thesis test): does REAL geometric relief make the
# muscle panels READ? Using the muscle segmentation, build a scalar "belly" field
# (1 in each muscle interior, 0 at intermuscular boundaries via pinned Laplacian
# diffusion), then displace along the surface normal so bellies bulge out and
# grooves recess as true geometry. Triangulate + render wire AND shaded clay.
import bpy, sys, os, bmesh
import numpy as np
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HERE)
import lib_pipeline as P

MASTER = os.path.abspath(os.path.join(HERE, "..", "blend", "master_base.blend"))
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))
BLEND_OUT = os.path.abspath(os.path.join(HERE, "..", "blend", "relief_proof.blend"))


def classify(x, y, z, H):
    zn = z / H; ax = abs(x); front = y < 0.0
    if zn > 0.40 and ax > 0.23:
        if zn < 0.50:  return "hand"
        if zn < 0.63:  return "forearm"
        if zn < 0.80:  return "upperarm"
        return "deltoid"
    if zn < 0.075: return "foot"
    if zn < 0.26:  return "shin" if front else "calf"
    if zn < 0.30:  return "knee"
    if zn < 0.48:  return "quad" if front else "ham"
    if zn < 0.57:
        if (not front) and zn > 0.52: return "glute"
        return "pelvis"
    if zn > 0.88:  return "head"
    if zn > 0.82:  return "neck"
    if zn > 0.78 and ax > 0.15: return "deltoid"
    if front:
        if zn > 0.70:  return "pec"
        if ax > 0.13:  return "oblique"
        return "abs"
    else:
        if zn > 0.75:  return "trap"
        if ax > 0.11:  return "lat"
        return "backmid"


# also split the ab column into stacked cells + linea alba so the 8-pack reads
def sub_region(region, x, y, z, H):
    if region == "abs":
        zn = z / H
        band = int((0.70 - zn) / 0.045)          # horizontal ab bands
        col = "L" if x < -0.012 else ("R" if x > 0.012 else "M")  # linea alba = M
        return f"abs_{band}_{col}"
    if region == "pec":
        return "pec_L" if x < 0 else "pec_R"
    return region


bpy.ops.wm.open_mainfile(filepath=MASTER)
male = bpy.data.objects.get("Body_Male")
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o is not male:
        bpy.data.objects.remove(o, do_unlink=True)

me = male.data
H = male.dimensions.z
N = len(me.vertices)
mw = male.matrix_world
wco = [mw @ v.co for v in me.vertices]
reg = [sub_region(classify(w.x, w.y, w.z, H), w.x, w.y, w.z, H) for w in wco]

# adjacency
adj = [[] for _ in range(N)]
for e in me.edges:
    a, b = e.vertices
    adj[a].append(b); adj[b].append(a)

# boundary = vert touching a different sub-region; linea-alba midline forced groove
boundary = np.zeros(N, dtype=bool)
for i in range(N):
    for n in adj[i]:
        if reg[n] != reg[i]:
            boundary[i] = True; break

s = np.ones(N, dtype=np.float64)
s[boundary] = 0.0
interior = ~boundary
for _ in range(9):
    ns = s.copy()
    for i in range(N):
        if interior[i] and adj[i]:
            ns[i] = sum(s[n] for n in adj[i]) / len(adj[i])
    ns[boundary] = 0.0
    s = ns
s = np.clip(s, 0, 1)

# displace along normal: bellies out, grooves recessed
me.calc_normals_split() if hasattr(me, "calc_normals_split") else None
normals = [v.normal.copy() for v in me.vertices]
AMP = 0.045
for i, v in enumerate(me.vertices):
    v.co = v.co + normals[i] * (AMP * (s[i] ** 0.6 - 0.40))
me.update()

# coarsen the relief cage to BOLD facets so the wireframe reads as faceted
# PANELS (not a fine mesh) — structured un-subdivide preserves flow + relief
usm = male.modifiers.new("U", 'DECIMATE'); usm.decimate_type = 'UNSUBDIV'; usm.iterations = 2
bpy.context.view_layer.objects.active = male; male.select_set(True)
bpy.ops.object.modifier_apply(modifier="U"); male.select_set(False)
me = male.data

# fibre-vertical diagonal triangulation (display layer)
bm = bmesh.new(); bm.from_mesh(me)
pairs = []
for f in [f for f in bm.faces if len(f.verts) == 4]:
    vv = list(f.verts)
    d1 = vv[2].co - vv[0].co; d2 = vv[3].co - vv[1].co
    a1 = abs(d1.normalized().z); a2 = abs(d2.normalized().z)
    pairs.append((vv[0], vv[2]) if a1 >= a2 else (vv[1], vv[3]))
for a, b in pairs:
    try: bmesh.ops.connect_verts(bm, verts=[a, b])
    except Exception: pass
rem = [f for f in bm.faces if len(f.verts) > 3]
if rem: bmesh.ops.triangulate(bm, faces=rem, quad_method='BEAUTY', ngon_method='BEAUTY')
bm.to_mesh(me); bm.free(); me.update()
bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
print("QA:", P.topology_qa(male))

# render torso: wireframe + shaded clay (to prove relief is real form)
def torso_cam(mode, cz=1.18, osc=0.62):
    P.setup_render(mode=mode, res=(950, 1250), samples=48, wire_thickness=0.0016)
    cam, cd = P._make_cam(); cd.type = 'ORTHO'; cd.ortho_scale = osc
    cam.location = Vector((0, -6, cz)); P._aim(cam, Vector((0, 0, cz)))

torso_cam('wire'); bpy.context.scene.render.filepath = f"{RENDERS}/bf_relief_torso_wire.png"; bpy.ops.render.render(write_still=True)
torso_cam('clay'); bpy.context.scene.render.filepath = f"{RENDERS}/bf_relief_torso_clay.png"; bpy.ops.render.render(write_still=True)
print("RELIEF_DONE")
