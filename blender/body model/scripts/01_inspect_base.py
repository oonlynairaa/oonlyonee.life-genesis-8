# Inspect the CC0 Human Base Meshes bundle: list mesh objects, report topology
# quality (quad %, counts), real dimensions (proportion sanity), and render the
# realistic male body in our wireframe language. Read-only recon before retopo.
import bpy, sys, os
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HERE)
import lib_pipeline as P
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))
BUNDLE = os.path.abspath(os.path.join(
    HERE, "..", "reference", "human-base-meshes", "human_base_meshes_bundle.blend"))

# 1. list objects available in the library
with bpy.data.libraries.load(BUNDLE, link=False) as (src, dst):
    obj_names = list(src.objects)
print("=== OBJECTS IN BUNDLE ===")
for n in obj_names:
    print("obj:", n)

def quad_stats(me):
    tri = quad = ngon = 0
    for p in me.polygons:
        c = len(p.vertices)
        if c == 3: tri += 1
        elif c == 4: quad += 1
        else: ngon += 1
    tot = max(1, tri + quad + ngon)
    return dict(verts=len(me.vertices), faces=len(me.polygons),
                tri=tri, quad=quad, ngon=ngon, quad_pct=round(100*quad/tot, 1))

# 2. append the realistic bodies + head, measure
P.reset_scene()
targets = [n for n in obj_names if n.startswith("GEO-") and "realistic" in n.lower()
           and ("body_male" in n.lower() or "body_female" in n.lower()
                or "head_animation" in n.lower())
           and ".eye" not in n.lower() and ".sclera" not in n.lower()
           and ".iris" not in n.lower()]
print("=== APPEND TARGETS ===", targets)
appended = []
with bpy.data.libraries.load(BUNDLE, link=False) as (src, dst):
    dst.objects = [n for n in src.objects if n in targets]
for o in dst.objects:
    if o is None:
        continue
    bpy.context.scene.collection.objects.link(o)
    appended.append(o)
    if o.type == 'MESH':
        s = quad_stats(o.data)
        d = o.dimensions
        print(f"MESH {o.name}: verts={s['verts']} faces={s['faces']} "
              f"quad%={s['quad_pct']} tri={s['tri']} ngon={s['ngon']} "
              f"dims=({d.x:.3f},{d.y:.3f},{d.z:.3f})")

# 3. render the realistic MALE body in the wireframe language
male = next((o for o in appended if o.type == 'MESH' and 'male' in o.name.lower()
             and 'female' not in o.name.lower()), None)
if male is None:
    male = next((o for o in appended if o.type == 'MESH'), None)
print("=== RENDER SUBJECT ===", male.name if male else None)

if male:
    # isolate: hide everything else for a clean render
    for o in list(bpy.context.scene.objects):
        if o is not male and o.type == 'MESH':
            bpy.data.objects.remove(o, do_unlink=True)
    # sit the feet on z=0 and centre
    bpy.context.view_layer.objects.active = male
    male.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    zmin = min((male.matrix_world @ Vector(c)).z for c in male.bound_box)
    male.location.z -= zmin
    bpy.context.view_layer.update()
    height = male.dimensions.z
    print(f"STANDING_HEIGHT_M={height:.3f}")

    P.as_wireframe(male, thickness=0.004)
    P.setup_render(res=(1000, 1400), samples=24)
    center = Vector((0, 0, height / 2))
    paths = P.render_views(RENDERS, "01_base_male", center=center,
                           ortho_scale=height * 1.15)
    print("RENDERED", *paths, sep="\n")

    # save a clean working base for the pipeline
    out = os.path.abspath(os.path.join(HERE, "..", "blend", "base_realistic_male.blend"))
    bpy.ops.wm.save_as_mainfile(filepath=out)
    print("SAVED_BASE", out)
