# Assemble the production MASTER BASE from the CC0 realistic bodies: clean quad
# cages (rigging/clothing-ready), organised into the layer system, saved as the
# master .blend, and exported to .glb. This is the foundation the tessellation
# language and retopo passes build on — NOT a wireframe display file.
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

P.reset_scene()
cols = P.ensure_layers()

SRC = {"Body_Male": "GEO-body_male_realistic",
       "Body_Female": "GEO-body_female_realistic"}

with bpy.data.libraries.load(BUNDLE, link=False) as (src, dst):
    dst.objects = list(SRC.values())

def clean_cage(obj, name):
    """Strip display modifiers → the pure quad cage; centre X/Y; feet on z=0."""
    obj.name = name
    obj.modifiers.clear()                      # drop subsurf/multires — keep the base cage
    obj.data.materials.clear()
    P.link_to(obj, cols["Skin"])               # bodies are the Skin layer for now
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    obj.select_set(False)
    lo, hi = P.world_bbox([obj])
    obj.location.x -= (lo.x + hi.x) / 2
    obj.location.y -= (lo.y + hi.y) / 2
    obj.location.z -= lo.z
    bpy.context.view_layer.update()

made = {}
for name, srcname in SRC.items():
    o = bpy.data.objects.get(srcname)
    if o is None:
        print("MISSING", srcname); continue
    bpy.context.scene.collection.objects.link(o)
    clean_cage(o, name)
    made[name] = o
    q = sum(1 for p in o.data.polygons if len(p.vertices) == 4)
    tot = len(o.data.polygons)
    print(f"CAGE {name}: verts={len(o.data.vertices)} faces={tot} "
          f"quad%={round(100*q/max(1,tot),1)} height={o.dimensions.z:.3f}m")

# save the production master .blend (clean cages, layer collections)
bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
print("SAVED_MASTER", BLEND_OUT)

# export each body to .glb (the format the future viewer loads)
for name, o in made.items():
    fp = os.path.join(EXPORT_DIR, f"{name.lower()}.glb")
    path, size = X.export_glb([o], fp, apply_modifiers=False)
    print(f"GLB {name}: {path}  {size/1024:.0f} KB")
