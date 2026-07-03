# oonlyonee.body — Phase 1: import the écorché, split the two figures, normalise.
#
# The source is ONE 602k-vert mesh holding BOTH figures stacked front-to-back
# along Y (the top view shows a clear gap between them). We find that gap, split
# there, then orient each figure Z-up, scale to 1.8 m and centre it (feet on the
# ground). The source .blend is never modified — result saved to a new file.
import bpy, bmesh, math, os
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
SRC  = r"C:\oonlynairaa - pc\oonlyonee.life\new model\uploads_files_6489289_Écorché+Musclenames+Male+&+Female+Anatomy.blend"
OUT  = os.path.abspath(os.path.join(HERE, "..", "blend", "oonlyonee_base.blend"))


def sel_only(o):
    for x in bpy.data.objects:
        x.select_set(False)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)


def apply_xf(o):
    sel_only(o)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def world_bounds(o):
    mw = o.matrix_world
    vs = [mw @ v.co for v in o.data.vertices]
    return (Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs))),
            Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs))))


bpy.ops.wm.open_mainfile(filepath=SRC)
obj = [o for o in bpy.data.objects if o.type == "MESH"][0]
apply_xf(obj)
me = obj.data

# ── analyse the Y distribution → the valley is the gap between the two figures ──
ys = [v.co.y for v in me.vertices]
ymin, ymax = min(ys), max(ys)
NB = 80
bins = [0] * NB
span = (ymax - ymin) or 1.0
for y in ys:
    bins[min(NB - 1, int((y - ymin) / span * NB))] += 1
lo, hi = NB // 4, 3 * NB // 4
valley = min(range(lo, hi), key=lambda i: bins[i])
split_y = ymin + (valley + 0.5) / NB * span
print("=== ANALYSIS (Y) ===")
print("verts=%d  Y range %.3f .. %.3f  split_y=%.3f  valley_count=%d" % (len(ys), ymin, ymax, split_y, bins[valley]))
print("HIST", " ".join(str(b) for b in bins))

# ── split at the gap (deterministic bmesh partition — headless-safe) ───────────
src_bm = bmesh.new()
src_bm.from_mesh(me)

def extract(front_side):
    nbm = bmesh.new()
    vmap = {}
    for v in src_bm.verts:
        if (v.co.y < split_y) == front_side:
            vmap[v] = nbm.verts.new(v.co)
    for f in src_bm.faces:
        if all(v in vmap for v in f.verts):
            try:
                nbm.faces.new([vmap[v] for v in f.verts])
            except ValueError:
                pass
    m = bpy.data.meshes.new("part")
    nbm.to_mesh(m); nbm.free()
    o = bpy.data.objects.new("part", m)
    bpy.context.scene.collection.objects.link(o)
    return o

front = extract(True)
back  = extract(False)
src_bm.free()
bpy.data.objects.remove(obj, do_unlink=True)
parts = sorted([front, back], key=lambda o: world_bounds(o)[0].y)   # front figure (lower Y) first
print("PARTS", [(o.name, len(o.data.vertices)) for o in parts])

# ── normalise each: scale to 1.8 m, centre, feet on ground (already Z-up).
# The two figures are back-to-back; the front one (male) faces -Y, the back one
# (female) faces +Y, so she gets a 180° flip to face front like the male. ───────
def normalize(o, name, flip=False):
    o.name = name
    if flip:
        o.rotation_euler = (0, 0, math.radians(180))
        apply_xf(o)
    mn, mx = world_bounds(o)
    h = (mx.z - mn.z) or 1.0
    o.scale = (1.8 / h,) * 3
    apply_xf(o)
    mn, mx = world_bounds(o)
    o.location = (-(mn.x + mx.x) / 2, -(mn.y + mx.y) / 2, -mn.z)
    apply_xf(o)
    mn, mx = world_bounds(o)
    print("NORM %-22s verts=%7d  dim=(%.3f, %.3f, %.3f)" % (name, len(o.data.vertices), mx.x - mn.x, mx.y - mn.y, mx.z - mn.z))

normalize(parts[0], "oonlyonee_male")                 # front figure, faces -Y
normalize(parts[1], "oonlyonee_female", flip=True)    # back figure, flip to face -Y

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUT)
print("SAVED", OUT, "objects:", [o.name for o in bpy.data.objects if o.type == "MESH"])
