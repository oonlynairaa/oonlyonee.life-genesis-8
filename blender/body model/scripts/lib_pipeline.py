# ─── OonlyOnee Anatomy Asset — pipeline library ──────────────────────────────
# Reusable, headless-first Blender helpers for the master anatomical asset.
# Nothing here is app-specific: this is a standalone R&D pipeline whose job is
# to make every step reproducible from a script (build → wireframe render →
# visual verify) so the asset can be iterated and version-controlled forever.
#
# Design intents baked in from the start (see the project brief):
#   · LAYER SYSTEM   — a collection per future anatomical layer, created up
#                       front so geometry always lands in the right place.
#   · WIREFRAME LANG — a single place that defines the hollow, self-lit
#                       wireframe look (emissive wires on near-black).
#   · VIEW LANGUAGE  — canonical orthographic front/side + a 3/4 perspective,
#                       rendered the same way every time for honest diffs.
#
# Blender 5.1 / Python 3.13.  Import from a build script:
#     import sys; sys.path.append(<scripts dir>)
#     import lib_pipeline as P

import bpy
import math
from mathutils import Vector

# The anatomical layer hierarchy — every future system gets a home now, so no
# rebuild is ever needed to add one (brief: "design base topology with future
# layer compatibility in mind").
LAYERS = [
    "Skin", "Muscles", "Skeleton", "Tendons",
    "Ligaments", "Organs", "Nervous", "Vessels",
]


def reset_scene():
    """Empty factory scene — deterministic starting point for every run."""
    bpy.ops.wm.read_factory_settings(use_empty=True)


def ensure_layers():
    """One collection per anatomical layer, parented under a root collection."""
    scene = bpy.context.scene
    root = bpy.data.collections.new("Anatomy")
    scene.collection.children.link(root)
    cols = {}
    for name in LAYERS:
        c = bpy.data.collections.new(name)
        root.children.link(c)
        cols[name] = c
    return cols


def link_to(obj, collection):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    collection.objects.link(obj)


def wireframe_material(name="WireGlow", color=(0.82, 0.80, 1.0), strength=2.6):
    """Self-lit wire look — emissive so no lights are needed and the wires read
    cleanly from any angle on a near-black world (the app's visual language)."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emi = nt.nodes.new("ShaderNodeEmission")
    emi.inputs["Color"].default_value = (*color, 1.0)
    emi.inputs["Strength"].default_value = strength
    nt.links.new(emi.outputs["Emission"], out.inputs["Surface"])
    return mat


def as_wireframe(obj, thickness=0.004, mat=None):
    """Render an object as a HOLLOW wireframe: a Wireframe modifier replaces the
    faces with wire geometry, carrying an emissive material."""
    mat = mat or wireframe_material()
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    wf = obj.modifiers.new("WireGlow", "WIREFRAME")
    wf.thickness = thickness
    wf.use_replace = True
    wf.use_even_offset = True
    return obj


def _black_world():
    world = bpy.data.worlds.new("Void")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.015, 0.015, 0.02, 1.0)
        bg.inputs["Strength"].default_value = 1.0
    bpy.context.scene.world = world


def _pick_eevee(scene):
    for eng in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE", "BLENDER_WORKBENCH"):
        try:
            scene.render.engine = eng
            return eng
        except TypeError:
            continue
    return scene.render.engine


def setup_render(res=(1000, 1300), samples=32):
    scene = bpy.context.scene
    eng = _pick_eevee(scene)
    scene.render.resolution_x, scene.render.resolution_y = res
    scene.render.film_transparent = False
    try:
        scene.eevee.taa_render_samples = samples
    except AttributeError:
        pass
    _black_world()
    return eng


def _aim(obj, target):
    d = (target - obj.location)
    obj.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


def world_bbox(objs=None):
    """Tight world-space AABB over the given (or all visible) mesh objects."""
    if objs is None:
        objs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    lo = Vector(( 1e9,  1e9,  1e9))
    hi = Vector((-1e9, -1e9, -1e9))
    for o in objs:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            lo = Vector((min(lo.x, w.x), min(lo.y, w.y), min(lo.z, w.z)))
            hi = Vector((max(hi.x, w.x), max(hi.y, w.y), max(hi.z, w.z)))
    return lo, hi


def frame_all(margin=1.12):
    """Auto-fit: true bbox centre + an ortho scale that frames the subject with
    a little margin — so any model, any proportions, is centred every render."""
    lo, hi = world_bbox()
    center = (lo + hi) * 0.5
    extent = max((hi - lo).x, (hi - lo).z)   # ortho spans the larger of width/height
    return center, extent * margin


def render_views(out_dir, name, center=None, ortho_scale=None, dist=6.0):
    """Render the canonical view set (front / side / 3-4) the same way every
    time so successive iterations diff honestly. With no center/scale it
    AUTO-FITS the subject from its world bounding box."""
    scene = bpy.context.scene
    if center is None or ortho_scale is None:
        c, s = frame_all()
        center = center or c
        ortho_scale = ortho_scale or s

    cam_data = bpy.data.cameras.new("Cam")
    cam = bpy.data.objects.new("Cam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam

    views = {
        "front": dict(loc=center + Vector((0, -dist, 0)),      ortho=True),
        "side":  dict(loc=center + Vector((dist, 0, 0)),       ortho=True),
        "3q":    dict(loc=center + Vector((dist*0.7, -dist*0.7, dist*0.28)), ortho=False),
    }
    paths = []
    for vname, v in views.items():
        cam_data.type = 'ORTHO' if v["ortho"] else 'PERSP'
        cam_data.ortho_scale = ortho_scale
        cam_data.lens = 55
        cam.location = v["loc"]
        _aim(cam, center)
        p = f"{out_dir}/{name}_{vname}.png"
        scene.render.filepath = p
        bpy.ops.render.render(write_still=True)
        paths.append(p)
    return paths
