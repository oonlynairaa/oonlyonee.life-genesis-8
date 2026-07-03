# oonlyonee.body — Phase 2: retopologise the dense écorché into the OonlyOnee
# tessellated wireframe. Quadriflow → even quads following the muscle form →
# shrinkwrap back onto the dense original (recover definition) → triangulate
# (faceted look) → flat shade. Renders flat clay so we can judge the tessellation
# against the spec sheets before committing to a density.
import bpy, os
from mathutils import Vector

HERE    = os.path.dirname(os.path.abspath(__file__))
BLEND   = os.path.abspath(os.path.join(HERE, "..", "blend", "oonlyonee_base.blend"))
OUT     = os.path.abspath(os.path.join(HERE, "..", "blend", "oonlyonee_tess.blend"))
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))
os.makedirs(RENDERS, exist_ok=True)

RATIO = 0.022   # collapse ratio → ~15k tris for the WHOLE figure (first pass)


def sel_only(o):
    for x in bpy.data.objects:
        x.select_set(False)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)


def bounds(o):
    mw = o.matrix_world
    vs = [mw @ v.co for v in o.data.vertices]
    return (Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs))),
            Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs))))


def retopo(orig_name, out_name):
    orig = bpy.data.objects[orig_name]
    sel_only(orig)
    bpy.ops.object.duplicate()
    copy = bpy.context.active_object
    copy.name = out_name
    dec = copy.modifiers.new("dec", "DECIMATE")
    dec.decimate_type = "COLLAPSE"
    dec.ratio = RATIO
    dec.use_symmetry = True          # mirror-symmetric tessellation (matches the specs)
    dec.symmetry_axis = "X"
    sel_only(copy)
    bpy.ops.object.modifier_apply(modifier=dec.name)
    for p in copy.data.polygons:
        p.use_smooth = False
    print("RETOPO %-12s verts=%6d  tris=%6d" % (out_name, len(copy.data.vertices), len(copy.data.polygons)))
    orig.hide_set(True); orig.hide_render = True
    return copy


bpy.ops.wm.open_mainfile(filepath=BLEND)
male   = retopo("oonlyonee_male", "male_tess")
female = retopo("oonlyonee_female", "female_tess")
figs = {"male": male, "female": female}

# ── render flat clay (facets read via flat shading) ──
sc = bpy.context.scene
sc.render.engine = "BLENDER_WORKBENCH"
sc.render.resolution_x = 560; sc.render.resolution_y = 900
sc.display.shading.light = "STUDIO"
sc.display.shading.show_cavity = True
cam_d = bpy.data.cameras.new("c"); cam_d.type = "ORTHO"; cam_d.ortho_scale = 2.0
cam = bpy.data.objects.new("c", cam_d); sc.collection.objects.link(cam); sc.camera = cam
ctr = Vector((0, 0, 0.9))

def view(name, target, offset):
    for o in figs.values():
        o.hide_render = (o is not target)
    cam.location = ctr + Vector(offset).normalized() * 3
    cam.rotation_euler = (ctr - cam.location).to_track_quat("-Z", "Z").to_euler()
    sc.render.filepath = os.path.join(RENDERS, name)
    bpy.ops.render.render(write_still=True)
    print("RENDERED", name)

view("tess_male_front.png",   male,   (0, -1, 0))
view("tess_male_side.png",    male,   (1, 0, 0))
view("tess_female_front.png", female, (0, -1, 0))

# ── export .glb (one figure per file) ──
EXPORTS = os.path.abspath(os.path.join(HERE, "..", "exports"))
os.makedirs(EXPORTS, exist_ok=True)

def export_glb(o, fname):
    for x in figs.values():
        x.hide_set(False); x.hide_render = False
    sel_only(o)
    path = os.path.join(EXPORTS, fname)
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format="GLB", export_apply=True)
    print("EXPORTED", path)

export_glb(male,   "oonlyonee_male.glb")
export_glb(female, "oonlyonee_female.glb")

bpy.ops.wm.save_as_mainfile(filepath=OUT)
print("SAVED", OUT)
