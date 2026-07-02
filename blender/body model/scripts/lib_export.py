# ─── Export pipeline (.glb) ───────────────────────────────────────────────────
# The application will eventually be nothing more than a viewer that LOADS these
# glTF assets — so the export path is a first-class deliverable, not an
# afterthought. glTF/GLB is the target: compact, quads-triangulated on export
# only (source stays quad), carries UVs / normals / vertex-colours / armatures /
# shape-keys, and loads directly in three.js / the web viewer.

import bpy
import os


def export_glb(objects, filepath, apply_modifiers=True):
    """Export the given mesh objects to a single .glb. Keeps it self-contained
    (textures embedded) so the web viewer loads one file. Source topology stays
    quad in .blend; glTF triangulates only in the exported buffer."""
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]

    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format='GLB',
        use_selection=True,
        export_apply=apply_modifiers,      # bake modifiers into the exported mesh
        export_yup=True,                    # glTF is Y-up (three.js convention)
        export_normals=True,
        export_texcoords=True,
        export_vertex_color='MATERIAL',
        export_attributes=True,             # carry custom attrs (region ids etc.)
        export_extras=True,                 # carry custom props for selection meta
        export_skins=True,                  # future rigging
        export_morph=True,                  # future blendshapes / variations
        export_cameras=False,
        export_lights=False,
    )
    size = os.path.getsize(filepath)
    return filepath, size
