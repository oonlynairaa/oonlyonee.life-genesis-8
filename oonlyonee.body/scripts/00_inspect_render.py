# oonlyonee.body — understand the écorché: orient Z-up, count mesh islands,
# render front + top so we can SEE whether it is one figure or two.
import bpy, bmesh, math, os
from mathutils import Vector

HERE    = os.path.dirname(os.path.abspath(__file__))
SRC     = r"C:\oonlynairaa - pc\oonlyonee.life\new model\uploads_files_6489289_Écorché+Musclenames+Male+&+Female+Anatomy.blend"
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))
os.makedirs(RENDERS, exist_ok=True)


def bounds(o):
    mw = o.matrix_world
    vs = [mw @ v.co for v in o.data.vertices]
    return (Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs))),
            Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs))))


bpy.ops.wm.open_mainfile(filepath=SRC)
obj = [o for o in bpy.data.objects if o.type == "MESH"][0]
for x in bpy.data.objects:
    x.select_set(False)
bpy.context.view_layer.objects.active = obj
obj.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
obj.rotation_euler = (math.radians(-90), 0, 0)   # source Y-up → Z-up
bpy.ops.object.transform_apply(rotation=True)

# island (loose-part) count — an écorché has one island per muscle; two figures ≈ 2×
bm = bmesh.new(); bm.from_mesh(obj.data)
seen = set(); islands = 0
vres = {v: None for v in bm.verts}
for v in bm.verts:
    if vres[v] is not None:
        continue
    islands += 1
    stack = [v]
    while stack:
        cur = stack.pop()
        if vres[cur] is not None:
            continue
        vres[cur] = islands
        for e in cur.link_edges:
            o = e.other_vert(cur)
            if vres[o] is None:
                stack.append(o)
bm.free()
mn, mx = bounds(obj)
print("=== INSPECT ===")
print("verts=%d  islands=%d  dim=(%.3f, %.3f, %.3f)" % (len(obj.data.vertices), islands, mx.x - mn.x, mx.y - mn.y, mx.z - mn.z))

ctr = (mn + mx) / 2
size = max(mx.x - mn.x, mx.y - mn.y, mx.z - mn.z)
sc = bpy.context.scene
sc.render.engine = "BLENDER_WORKBENCH"
sc.render.resolution_x = 700; sc.render.resolution_y = 950
sc.display.shading.light = "MATCAP"
cam_d = bpy.data.cameras.new("c"); cam_d.type = "ORTHO"; cam_d.ortho_scale = size * 1.15
cam = bpy.data.objects.new("c", cam_d); sc.collection.objects.link(cam); sc.camera = cam

def view(name, offset, up="Z"):
    cam.location = ctr + Vector(offset).normalized() * size * 3
    cam.rotation_euler = (ctr - cam.location).to_track_quat("-Z", up).to_euler()
    cam_d.ortho_scale = size * 1.15
    sc.render.filepath = os.path.join(RENDERS, name)
    bpy.ops.render.render(write_still=True)
    print("RENDERED", name)

view("ecorche_front.png", (0, -1, 0))          # looking along +Y
view("ecorche_top.png",  (0, 0, 1), up="Y")    # looking down -Z
