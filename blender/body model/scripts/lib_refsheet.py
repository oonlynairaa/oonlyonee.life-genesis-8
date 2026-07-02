# ─── Reference-matching harness ───────────────────────────────────────────────
# Renders the model in the SAME camera set as the approved OonlyOnee reference
# sheets and tiles them into a contact sheet, so the reconstruction can be laid
# directly beside the approved reference and MEASURED (never compared from
# memory). Wireframe-on-black to match the reference aesthetic.

import bpy, math
import numpy as np
from mathutils import Vector
import lib_pipeline as P

# whole-body views — azimuth (deg, 0=front, +=turn right), elevation, ortho?
# ordering mirrors the reference sheet's first two rows.
WHOLE_VIEWS = [
    ("1 FRONT",        0,   0,  True),
    ("2 BACK",         180, 0,  True),
    ("3 LEFT",         -90, 0,  True),
    ("4 RIGHT",        90,  0,  True),
    ("5 FRONT 3/4 L", -45,  0,  True),
    ("6 FRONT 3/4 R",  45,  0,  True),
    ("7 BACK 3/4 L",  -135, 0,  True),
    ("8 BACK 3/4 R",   135, 0,  True),
    ("9 TOP",          0,   89, True),
    ("10 BOTTOM",      0,  -89, True),
    ("15 HIGH PERSP",  18,  32, False),
    ("16 LOW PERSP",   0,  -22, False),
]


def _cam_pos(center, dist, az_deg, el_deg):
    az, el = math.radians(az_deg), math.radians(el_deg)
    x = math.sin(az) * math.cos(el) * dist
    y = -math.cos(az) * math.cos(el) * dist
    z = math.sin(el) * dist
    return center + Vector((x, y, z))


def _render_tile(path, center, dist, az, el, ortho, ortho_scale, tile):
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = tile
    cam, cd = P._make_cam()
    cd.type = 'ORTHO' if ortho else 'PERSP'
    cd.ortho_scale = ortho_scale
    cd.lens = 58
    cam.location = _cam_pos(center, dist, az, el)
    P._aim(cam, center)
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(path)
    w, h = img.size
    buf = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(buf)
    bpy.data.images.remove(img)
    return buf.reshape(h, w, 4)


def render_ref_sheet(out_dir, name, cols=6, tile=(360, 480), dist=6.0):
    """Contact sheet of the whole-body reference views (wireframe)."""
    center, _ = P.frame_all()
    lo, hi = P.world_bbox()
    body_h = (hi - lo).z
    body_w = max((hi - lo).x, (hi - lo).y)
    tiles = []
    for i, (lbl, az, el, ortho) in enumerate(WHOLE_VIEWS):
        # top/bottom frame the footprint (x/y), the rest frame height
        os = body_w * 1.25 if abs(el) > 60 else body_h * 1.12
        arr = _render_tile(f"{out_dir}/_rs_{i:02d}.png", center, dist, az, el,
                           ortho, os, tile)
        tiles.append(arr)
    # pad to a full grid, tile rows
    while len(tiles) % cols:
        tiles.append(np.zeros_like(tiles[0]))
    rows = [np.hstack(tiles[r:r+cols]) for r in range(0, len(tiles), cols)]
    sheet = np.vstack(rows)
    H, W = sheet.shape[0], sheet.shape[1]
    out = bpy.data.images.new(name + "_sheet", W, H)
    out.pixels.foreach_set(sheet.reshape(-1))
    out.filepath_raw = f"{out_dir}/{name}_refsheet.png"
    out.file_format = 'PNG'
    out.save()
    return out.filepath_raw
