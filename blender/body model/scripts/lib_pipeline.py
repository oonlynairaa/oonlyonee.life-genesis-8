# ─── OonlyOnee Anatomy Asset — pipeline library ──────────────────────────────
# Headless-first Blender helpers for the master anatomical asset. Everything is
# reproducible from a script (build → render → QA → export) so the definitive
# asset can be iterated and version-controlled for years.
#
#   · LAYER SYSTEM  — a collection per future anatomical layer, up front.
#   · RENDER STYLES — CLAY (lit matte, for evaluating anatomical FORM) and
#                     WIRE (hollow emissive edges on near-black, the OonlyOnee
#                     visual language, for evaluating TOPOLOGY).
#   · VIEW LANGUAGE — canonical front / back / left / right / perspective, plus
#                     a 360° turntable, rendered identically every iteration.
#   · TOPOLOGY QA   — quad %, poles, non-manifold, symmetry — objective quality.
#
# Blender 5.1 / Python 3.13.

import bpy
import bmesh
import math
from mathutils import Vector
from mathutils.kdtree import KDTree

LAYERS = ["Skin", "Muscles", "Skeleton", "Tendons",
          "Ligaments", "Organs", "Nervous", "Vessels"]


# ── scene / collections ──────────────────────────────────────────────────────
def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def ensure_layers():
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


def snap_symmetry(obj, tol=0.02):
    """Enforce EXACT bilateral symmetry across local X=0 by averaging each vertex
    with its mirror partner — WITHOUT changing topology (unlike mesh.symmetrize,
    which re-topologises the seam). Ideal for an already near-symmetric base."""
    me = obj.data
    bm = bmesh.new(); bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    snap = [v.co.copy() for v in bm.verts]
    kd = KDTree(len(snap))
    for i, c in enumerate(snap):
        kd.insert(c, i)
    kd.balance()
    done = set()
    for i, v in enumerate(bm.verts):
        if i in done:
            continue
        c = snap[i]
        _, j, dist = kd.find(Vector((-c.x, c.y, c.z)))
        if j == i or (j is not None and abs(snap[j].x + c.x) < 1e-5 and abs(c.x) < tol * 0.3):
            v.co.x = 0.0                      # centre-seam vertex
            done.add(i); continue
        if j is None or j in done or dist > tol:
            continue
        p = bm.verts[j]; pc = snap[j]
        nx = (c.x - pc.x) / 2.0
        ny = (c.y + pc.y) / 2.0
        nz = (c.z + pc.z) / 2.0
        v.co = Vector((nx, ny, nz))
        p.co = Vector((-nx, ny, nz))
        done.add(i); done.add(j)
    bm.to_mesh(me); bm.free(); me.update()


# ── framing ──────────────────────────────────────────────────────────────────
def world_bbox(objs=None):
    if objs is None:
        objs = [o for o in bpy.context.scene.objects
                if o.type == 'MESH' and not o.hide_render]
    lo = Vector((1e9, 1e9, 1e9)); hi = Vector((-1e9, -1e9, -1e9))
    for o in objs:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            lo = Vector((min(lo.x, w.x), min(lo.y, w.y), min(lo.z, w.z)))
            hi = Vector((max(hi.x, w.x), max(hi.y, w.y), max(hi.z, w.z)))
    return lo, hi


def frame_all(objs=None, margin=1.12):
    lo, hi = world_bbox(objs)
    center = (lo + hi) * 0.5
    extent = max((hi - lo).x, (hi - lo).z)
    return center, extent * margin


# ── materials ────────────────────────────────────────────────────────────────
def wire_material(name="WireGlow", color=(0.82, 0.80, 1.0), strength=2.6):
    mat = bpy.data.materials.new(name); mat.use_nodes = True
    nt = mat.node_tree; nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emi = nt.nodes.new("ShaderNodeEmission")
    emi.inputs["Color"].default_value = (*color, 1.0)
    emi.inputs["Strength"].default_value = strength
    nt.links.new(emi.outputs["Emission"], out.inputs["Surface"])
    return mat


def clay_material(name="Clay", color=(0.62, 0.63, 0.68)):
    """Matte neutral clay — reads anatomical form honestly without distraction."""
    mat = bpy.data.materials.new(name); mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.62
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.25
    return mat


def as_wireframe(obj, thickness=0.0035, mat=None):
    mat = mat or wire_material()
    obj.data.materials.clear(); obj.data.materials.append(mat)
    wf = obj.modifiers.new("WireGlow", "WIREFRAME")
    wf.thickness = thickness; wf.use_replace = True; wf.use_even_offset = True
    return obj


# ── world / lights ───────────────────────────────────────────────────────────
def _world(color, strength):
    w = bpy.data.worlds.new("W"); w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (*color, 1.0)
    bg.inputs["Strength"].default_value = strength
    bpy.context.scene.world = w


def _area(name, loc, target, energy, size):
    ld = bpy.data.lights.new(name, 'AREA'); ld.energy = energy; ld.size = size
    o = bpy.data.objects.new(name, ld)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    d = (Vector(target) - Vector(loc))
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return o


def studio_lights(center, reach=4.0):
    c = Vector(center)
    _area("Key",  c + Vector((-reach, -reach, reach*0.9)),  c, 900, 4)
    _area("Fill", c + Vector((reach,  -reach*0.7, reach*0.3)), c, 300, 6)
    _area("Rim",  c + Vector((0, reach, reach*1.1)), c, 700, 3)


# ── render config ────────────────────────────────────────────────────────────
def _pick_eevee(scene):
    for eng in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE", "BLENDER_WORKBENCH"):
        try:
            scene.render.engine = eng; return eng
        except TypeError:
            continue
    return scene.render.engine


def apply_style(mode, wire_thickness=0.003):
    """Set materials/modifiers on every mesh for the render mode."""
    # purge stray lights / cameras / pivots so repeated styling never stacks
    for o in [o for o in bpy.context.scene.objects
              if o.type in ('LIGHT', 'CAMERA') or o.name.startswith("Pivot")]:
        bpy.data.objects.remove(o, do_unlink=True)
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    for o in meshes:
        for m in [m for m in o.modifiers if m.type == 'WIREFRAME']:
            o.modifiers.remove(m)
    if mode == 'wire':
        wm = wire_material()
        for o in meshes:
            as_wireframe(o, thickness=wire_thickness, mat=wm)
        _world((0.015, 0.015, 0.02), 1.0)
    else:  # clay
        cm = clay_material()
        for o in meshes:
            o.data.materials.clear(); o.data.materials.append(cm)
            for p in o.data.polygons:
                p.use_smooth = True
        _world((0.05, 0.055, 0.07), 1.0)
        c, _ = frame_all()
        studio_lights(c)


def setup_render(mode='clay', res=(1100, 1500), samples=48, wire_thickness=0.003):
    scene = bpy.context.scene
    _pick_eevee(scene)
    scene.render.resolution_x, scene.render.resolution_y = res
    scene.render.film_transparent = False
    try:
        scene.eevee.taa_render_samples = samples
    except AttributeError:
        pass
    apply_style(mode, wire_thickness)
    return mode


# ── views ────────────────────────────────────────────────────────────────────
def _aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def _make_cam():
    scene = bpy.context.scene
    cam_data = bpy.data.cameras.new("Cam")
    cam = bpy.data.objects.new("Cam", cam_data)
    scene.collection.objects.link(cam); scene.camera = cam
    return cam, cam_data


def render_views(out_dir, name, center=None, ortho_scale=None, dist=6.0):
    """front / back / left / right / persp — auto-fit unless told otherwise."""
    if center is None or ortho_scale is None:
        c, s = frame_all()
        center = center or c; ortho_scale = ortho_scale or s
    cam, cd = _make_cam()
    views = {
        "front": dict(loc=center + Vector((0, -dist, 0)), ortho=True),
        "back":  dict(loc=center + Vector((0,  dist, 0)), ortho=True),
        "right": dict(loc=center + Vector((dist, 0, 0)),  ortho=True),
        "left":  dict(loc=center + Vector((-dist, 0, 0)), ortho=True),
        "persp": dict(loc=center + Vector((dist*0.68, -dist*0.68, dist*0.26)), ortho=False),
    }
    scene = bpy.context.scene
    paths = []
    for vn, v in views.items():
        cd.type = 'ORTHO' if v["ortho"] else 'PERSP'
        cd.ortho_scale = ortho_scale; cd.lens = 60
        cam.location = v["loc"]; _aim(cam, center)
        p = f"{out_dir}/{name}_{vn}.png"
        scene.render.filepath = p
        bpy.ops.render.render(write_still=True)
        paths.append(p)
    return paths


def render_turntable_frames(out_dir, name, frames=72, dist=6.0, tilt=0.10):
    """360° orbit → a PNG sequence (this Blender build has no FFMPEG output, so
    frames are encoded to .mp4 externally by ffmpeg when available)."""
    import os as _os
    scene = bpy.context.scene
    center, _ = frame_all()
    seq_dir = f"{out_dir}/{name}_tt"
    _os.makedirs(seq_dir, exist_ok=True)
    cam, cd = _make_cam(); cd.type = 'PERSP'; cd.lens = 62
    scene.render.image_settings.file_format = 'PNG'
    for i in range(frames):
        a = 2 * math.pi * i / frames
        cam.location = center + Vector((math.sin(a)*dist, -math.cos(a)*dist, dist*tilt))
        _aim(cam, center)
        scene.render.filepath = f"{seq_dir}/f_{i:03d}.png"
        bpy.ops.render.render(write_still=True)
    return seq_dir


def render_turntable_sheet(out_dir, name, count=8, dist=6.0, tilt=0.10, tile=(460, 620)):
    """A viewable turntable CONTACT SHEET: `count` evenly-spaced angles tiled
    left→right into one PNG. Needs no video encoder (uses bundled numpy)."""
    import numpy as np
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = tile
    scene.render.image_settings.file_format = 'PNG'
    center, _ = frame_all()
    cam, cd = _make_cam(); cd.type = 'PERSP'; cd.lens = 62
    tiles = []
    for i in range(count):
        a = 2 * math.pi * i / count
        cam.location = center + Vector((math.sin(a)*dist, -math.cos(a)*dist, dist*tilt))
        _aim(cam, center)
        p = f"{out_dir}/_tt_{i:02d}.png"
        scene.render.filepath = p
        bpy.ops.render.render(write_still=True)
        img = bpy.data.images.load(p)
        w, h = img.size
        buf = np.empty(w*h*4, dtype=np.float32)
        img.pixels.foreach_get(buf)
        tiles.append(buf.reshape(h, w, 4))
        bpy.data.images.remove(img)
    sheet = np.hstack(tiles)
    H, W = sheet.shape[0], sheet.shape[1]
    out_img = bpy.data.images.new(name + "_sheet", W, H)
    out_img.pixels.foreach_set(sheet.reshape(-1))
    out_img.filepath_raw = f"{out_dir}/{name}_turntable_sheet.png"
    out_img.file_format = 'PNG'
    out_img.save()
    return out_img.filepath_raw


# ── topology QA ──────────────────────────────────────────────────────────────
def topology_qa(obj):
    me = obj.data
    bm = bmesh.new(); bm.from_mesh(me)
    tris = quads = ngons = 0
    for f in bm.faces:
        n = len(f.verts)
        tris += n == 3; quads += n == 4; ngons += n > 4
    tot = max(1, len(bm.faces))
    poles = sum(1 for v in bm.verts if len(v.link_edges) not in (3, 4))
    nonman_e = sum(1 for e in bm.edges if not e.is_manifold)
    nonman_v = sum(1 for v in bm.verts if not v.is_manifold)
    co = [v.co.copy() for v in bm.verts]
    kd = KDTree(len(co))
    for i, c in enumerate(co):
        kd.insert(c, i)
    kd.balance()
    maxd = 0.0
    for c in co:
        _, _, d = kd.find(Vector((-c.x, c.y, c.z)))
        if d and d > maxd:
            maxd = d
    bm.free()
    return dict(verts=len(me.vertices), faces=tot,
                quad_pct=round(100*quads/tot, 2), tris=tris, ngons=ngons,
                poles=poles, nonmanifold_edges=nonman_e, nonmanifold_verts=nonman_v,
                symmetry_maxdev=round(maxd, 5),
                dims=tuple(round(d, 3) for d in obj.dimensions))
