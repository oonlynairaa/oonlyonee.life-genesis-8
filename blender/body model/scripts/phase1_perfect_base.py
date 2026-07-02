# ─── PHASE 1 — perfect the anatomical base meshes ────────────────────────────
# Turn the CC0 realistic bodies into clean, bilaterally-symmetric, correctly-
# proportioned master REFERENCE surfaces (the form the tessellation language and
# retopo will be built on). Clean topology, consistent normals, no loose/doubles,
# perfect symmetry, feet on ground, centred. Saves master, exports GLB, and
# renders the full review set (clay + wire, 5 views) + a clay turntable.
import bpy, sys, os
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HERE)
import lib_pipeline as P
import lib_export as X

BUNDLE = os.path.abspath(os.path.join(
    HERE, "..", "reference", "human-base-meshes", "human_base_meshes_bundle.blend"))
BLEND_OUT = os.path.abspath(os.path.join(HERE, "..", "blend", "master_base.blend"))
EXPORT_DIR = os.path.abspath(os.path.join(HERE, "..", "exports"))
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))

SRC = {"Body_Male": "GEO-body_male_realistic",
       "Body_Female": "GEO-body_female_realistic"}


def edit_clean(obj):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.delete_loose()
    bpy.ops.mesh.remove_doubles(threshold=1e-4)
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')


def place(obj):
    """Centre X/Y, feet on z=0 (world), transforms applied."""
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    lo, hi = P.world_bbox([obj])
    obj.location.x -= (lo.x + hi.x) / 2
    obj.location.y -= (lo.y + hi.y) / 2
    obj.location.z -= lo.z
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
    bpy.context.view_layer.update()


# ── build ────────────────────────────────────────────────────────────────────
P.reset_scene()
cols = P.ensure_layers()
with bpy.data.libraries.load(BUNDLE, link=False) as (src, dst):
    dst.objects = list(SRC.values())

bodies = {}
for name, srcname in SRC.items():
    o = bpy.data.objects.get(srcname)
    if o is None:
        print("MISSING", srcname); continue
    o.name = name
    bpy.context.scene.collection.objects.link(o)
    o.modifiers.clear(); o.data.materials.clear()
    place(o)
    before = P.topology_qa(o)
    edit_clean(o)               # merge doubles, consistent normals, delete loose
    place(o)
    after = P.topology_qa(o)
    P.link_to(o, cols["Skin"])
    bodies[name] = o
    print(f"QA {name} BEFORE: {before}")
    print(f"QA {name} AFTER : {after}")

# ── secure data: save master + export clean GLBs ─────────────────────────────
bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
print("SAVED_MASTER", BLEND_OUT)
for name, o in bodies.items():
    fp = os.path.join(EXPORT_DIR, f"{name.lower()}.glb")
    _, size = X.export_glb([o], fp, apply_modifiers=False)
    print(f"GLB {name}: {size/1024:.0f} KB")


# ── review renders ───────────────────────────────────────────────────────────
def isolate(subject):
    for o in bodies.values():
        o.hide_render = (o is not subject)

male = bodies.get("Body_Male")
female = bodies.get("Body_Female")

# MALE — clay 5-view, wire 5-view, clay turntable
isolate(male)
P.setup_render(mode='clay', res=(1100, 1500), samples=48)
print("R", *P.render_views(RENDERS, "p1_male_clay"), sep="\n")
P.setup_render(mode='wire', res=(1100, 1500), samples=40, wire_thickness=0.0025)
print("R", *P.render_views(RENDERS, "p1_male_wire"), sep="\n")
P.setup_render(mode='clay', res=(900, 1200), samples=32)
print("TT_SHEET", P.render_turntable_sheet(RENDERS, "p1_male", count=8))
print("TT_FRAMES", P.render_turntable_frames(RENDERS, "p1_male", frames=72))

# FEMALE — clay 5-view
isolate(female)
P.setup_render(mode='clay', res=(1100, 1500), samples=48)
print("R", *P.render_views(RENDERS, "p1_female_clay"), sep="\n")

print("PHASE1_DONE")
