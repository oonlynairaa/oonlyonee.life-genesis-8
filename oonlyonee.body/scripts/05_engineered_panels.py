# oonlyonee.body — Phase 2b: ENGINEERED PANELS.
# Not procedural triangulation — a panel network. Symmetric collapse holds the
# muscle form and gives mirror-symmetric topology; a PLANAR dissolve then merges
# near-coplanar faces into flat panels bounded by the muscle-crease edges. In the
# viewer, THREE.EdgesGeometry draws only those panel boundaries → clean, engineered
# edge flow. Renders flat clay so the panel structure reads before we commit.
import bpy, os, math
from mathutils import Vector

HERE    = os.path.dirname(os.path.abspath(__file__))
BLEND   = os.path.abspath(os.path.join(HERE, "..", "blend", "oonlyonee_base.blend"))
OUT     = os.path.abspath(os.path.join(HERE, "..", "blend", "oonlyonee_panels.blend"))
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))
EXPORTS = os.path.abspath(os.path.join(HERE, "..", "exports"))
os.makedirs(RENDERS, exist_ok=True); os.makedirs(EXPORTS, exist_ok=True)

COLLAPSE_RATIO = 0.045                # reduce density but keep the muscle form
DISSOLVE_ANGLE = math.radians(20.0)   # merge faces within this angle → fewer, LARGER flat panels


def sel_only(o):
    for x in bpy.data.objects:
        x.select_set(False)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)


def make_panels(orig_name, out_name):
    orig = bpy.data.objects[orig_name]
    sel_only(orig)
    bpy.ops.object.duplicate()
    o = bpy.context.active_object
    o.name = out_name

    # 1) symmetric collapse — mirror-symmetric topology, keeps the form
    d1 = o.modifiers.new("collapse", "DECIMATE")
    d1.decimate_type = "COLLAPSE"; d1.ratio = COLLAPSE_RATIO
    d1.use_symmetry = True; d1.symmetry_axis = "X"
    sel_only(o); bpy.ops.object.modifier_apply(modifier=d1.name)

    # 2) planar dissolve — merge near-coplanar faces into flat PANELS
    d2 = o.modifiers.new("panels", "DECIMATE")
    d2.decimate_type = "DISSOLVE"; d2.angle_limit = DISSOLVE_ANGLE
    bpy.ops.object.modifier_apply(modifier=d2.name)

    # 2b) planarise each panel so its internal triangulation is exactly coplanar
    #     → the viewer's EdgesGeometry then draws ONLY the panel boundaries
    sel_only(o)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.face_make_planar(factor=1.0, repeat=12)
    bpy.ops.object.mode_set(mode="OBJECT")

    # 3) triangulate for glTF (flat panels → coplanar tris the viewer hides)
    d3 = o.modifiers.new("tri", "TRIANGULATE"); d3.min_vertices = 4
    bpy.ops.object.modifier_apply(modifier=d3.name)

    for p in o.data.polygons:
        p.use_smooth = False
    print("PANELS %-12s verts=%6d  tris=%6d" % (out_name, len(o.data.vertices), len(o.data.polygons)))
    orig.hide_set(True); orig.hide_render = True
    return o


bpy.ops.wm.open_mainfile(filepath=BLEND)
male   = make_panels("oonlyonee_male", "male_panels")
female = make_panels("oonlyonee_female", "female_panels")
figs = {"male": male, "female": female}

# ── render flat clay (panels read via flat shading + cavity) ──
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

view("panels_male_front.png",   male,   (0, -1, 0))
view("panels_male_side.png",    male,   (1, 0, 0))
view("panels_female_front.png", female, (0, -1, 0))

# ── export .glb ──
def export_glb(o, fname):
    for x in figs.values():
        x.hide_set(False); x.hide_render = False
    sel_only(o)
    path = os.path.join(EXPORTS, fname)
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format="GLB", export_apply=True)
    print("EXPORTED", path)

export_glb(male,   "oonlyonee_male_panels.glb")
export_glb(female, "oonlyonee_female_panels.glb")

bpy.ops.wm.save_as_mainfile(filepath=OUT)
print("SAVED", OUT)
