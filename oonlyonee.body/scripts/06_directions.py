# oonlyonee.body — ENGINEERED PANELS: five premium design directions.
# A refinement pass, not a coin-flip. Each direction is a DISTINCT panel language
# built from the same disciplined pipeline so the result reads as a manufactured
# shell, never procedural triangulation:
#   voxel remesh (UNIFORM density) → smooth (tame the voxel steps) → symmetrize X
#   (perfect BILATERAL symmetry) → planar dissolve (flat PLATES) → triangulate.
# The viewer's EdgesGeometry then draws only the plate seams. Renders a flat-clay
# front + a wire front for each so the panel network can be judged against the specs.
import bpy, os, math
from mathutils import Vector

HERE    = os.path.dirname(os.path.abspath(__file__))
BLEND   = os.path.abspath(os.path.join(HERE, "..", "blend", "oonlyonee_base.blend"))
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders", "directions"))
EXPORTS = os.path.abspath(os.path.join(HERE, "..", "exports", "directions"))
os.makedirs(RENDERS, exist_ok=True); os.makedirs(EXPORTS, exist_ok=True)

SRC = "oonlyonee_male"     # design on the male; the winner gets a matching female later

# five directions — (key, voxel factor · height, smooth iters, planar angle°)
#   voxel factor smaller → more/finer plates · planar angle larger → fewer, flatter plates
# fine voxels everywhere → UNIFORM plate density; moderate planar (<=10°) so flat
# regions never over-merge into giant facets while limbs stay fine (the density
# inconsistency). Distinctness comes from smoothing + planar angle + anisotropy.
DIRECTIONS = [
    ("1_biomech_armour",   0.022, 2, 8.0),    # interlocking medium plates
    ("2_apple_industrial", 0.026, 4, 6.0),    # softer, fewer seams (unibody feel)
    ("3_supercar_panels",  0.022, 2, 7.0),    # flowing panels (vertical anisotropy, below)
    ("4_medical_exo",      0.018, 1, 9.0),     # finer segmented functional plates
    ("5_cybernetic_shell", 0.020, 0, 10.0),   # crisp geometric facets, no smoothing
]
ANISO = {"3_supercar_panels": 1.6}            # pre-stretch Z so plates run along the body


def sel_only(o):
    for x in bpy.data.objects:
        x.select_set(False)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)


bpy.ops.wm.open_mainfile(filepath=BLEND)
src = bpy.data.objects[SRC]
src.hide_set(True); src.hide_render = True
zmin = min((src.matrix_world @ v.co).z for v in src.data.vertices)
zmax = max((src.matrix_world @ v.co).z for v in src.data.vertices)
H = zmax - zmin


def build(key, vfac, smooth_it, planar_deg):
    sel_only(src); src.hide_set(False)
    bpy.ops.object.duplicate()
    o = bpy.context.active_object; o.name = key; src.hide_set(True)

    aniso = ANISO.get(key)
    if aniso:                                   # stretch → remesh → unstretch = directional plates
        o.scale.z = aniso; bpy.ops.object.transform_apply(scale=True)

    rm = o.modifiers.new("voxel", "REMESH")     # 1) UNIFORM volumetric shell
    rm.mode = "VOXEL"; rm.voxel_size = max(0.006, H * vfac); rm.use_smooth_shade = False
    bpy.ops.object.modifier_apply(modifier=rm.name)

    if smooth_it:                               # 2) tame the voxel stair-steps
        sm = o.modifiers.new("smooth", "SMOOTH"); sm.iterations = smooth_it; sm.factor = 0.6
        bpy.ops.object.modifier_apply(modifier=sm.name)

    if aniso:
        o.scale.z = 1.0 / aniso; bpy.ops.object.transform_apply(scale=True)

    sel_only(o)                                 # 3) perfect BILATERAL symmetry
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.symmetrize(direction="POSITIVE_X")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.dissolve_limited(angle_limit=math.radians(planar_deg))   # 4) flat PLATES
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.quads_convert_to_tris()        # 5) glTF tris (coplanar → hidden by EdgesGeometry)
    bpy.ops.object.mode_set(mode="OBJECT")
    for p in o.data.polygons:
        p.use_smooth = False
    print("DIR %-20s verts=%6d tris=%6d" % (key, len(o.data.vertices), len(o.data.polygons)))
    return o


# ── render setup (flat clay + wire overlay) ──
sc = bpy.context.scene
sc.render.engine = "BLENDER_WORKBENCH"
sc.render.resolution_x = 520; sc.render.resolution_y = 900
sc.render.film_transparent = True
sc.display.shading.light = "STUDIO"; sc.display.shading.show_cavity = True
cam_d = bpy.data.cameras.new("c"); cam_d.type = "ORTHO"; cam_d.ortho_scale = 2.0
cam = bpy.data.objects.new("c", cam_d); sc.collection.objects.link(cam); sc.camera = cam
ctr = Vector((0, 0, (zmin + zmax) / 2))
cam.location = ctr + Vector((0, -3, 0))
cam.rotation_euler = (ctr - cam.location).to_track_quat("-Z", "Z").to_euler()

built = []
for key, vfac, smooth_it, planar_deg in DIRECTIONS:
    o = build(key, vfac, smooth_it, planar_deg)
    built.append(o)
    # hide the rest, render flat clay (the plate seams read via flat shading + cavity)
    for b in built:
        b.hide_render = (b is not o)
    sc.render.filepath = os.path.join(RENDERS, key + "_clay.png")
    bpy.ops.render.render(write_still=True)
    # export glb
    for b in built:
        b.hide_set(False); b.hide_render = False
    sel_only(o)
    bpy.ops.export_scene.gltf(filepath=os.path.join(EXPORTS, key + ".glb"),
                              use_selection=True, export_format="GLB", export_apply=True)
    print("RENDERED+EXPORTED", key)

print("DONE", len(built), "directions")
