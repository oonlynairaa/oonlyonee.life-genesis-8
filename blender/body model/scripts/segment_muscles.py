# Anatomical muscle-group segmentation of the scaffold. Labels every vertex with
# a muscle-region id (by anatomical position), stores it as a POINT colour
# attribute + integer attribute + per-region vertex groups, and renders a flat
# colour MAP so the segmentation can be verified against anatomy. This is the
# foundation the topology language keys off (panels / flow / density).
import bpy, sys, os
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HERE)
import lib_pipeline as P

MASTER = os.path.abspath(os.path.join(HERE, "..", "blend", "master_base.blend"))
BLEND_OUT = os.path.abspath(os.path.join(HERE, "..", "blend", "segmented.blend"))
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))

# region -> RGB (distinct, anatomically grouped hues)
REGIONS = {
    "head":     (0.85, 0.80, 0.55), "neck": (0.70, 0.65, 0.40),
    "trap":     (0.30, 0.55, 0.85), "deltoid": (0.95, 0.55, 0.20),
    "pec":      (0.90, 0.30, 0.35), "abs": (0.95, 0.75, 0.30),
    "oblique":  (0.80, 0.45, 0.55), "serratus": (0.75, 0.35, 0.45),
    "lat":      (0.35, 0.70, 0.65), "backmid": (0.25, 0.45, 0.60),
    "upperarm": (0.60, 0.35, 0.80), "forearm": (0.45, 0.30, 0.70),
    "hand":     (0.55, 0.55, 0.90), "pelvis": (0.60, 0.60, 0.60),
    "glute":    (0.85, 0.40, 0.65), "quad": (0.40, 0.80, 0.40),
    "ham":      (0.30, 0.60, 0.35), "knee": (0.90, 0.90, 0.95),
    "shin":     (0.55, 0.80, 0.75), "calf": (0.35, 0.65, 0.55),
    "foot":     (0.80, 0.75, 0.70),
}


def classify(x, y, z, H):
    zn = z / H            # normalise by body height → fits male AND female
    ax = abs(x); front = y < 0.0
    # ARM/HAND first: laterally beyond the torso/leg envelope, within arm span.
    if zn > 0.40 and ax > 0.23:
        if zn < 0.50:  return "hand"
        if zn < 0.63:  return "forearm"
        if zn < 0.80:  return "upperarm"
        return "deltoid"
    # lower body
    if zn < 0.075: return "foot"
    if zn < 0.26:  return "shin" if front else "calf"
    if zn < 0.30:  return "knee"
    if zn < 0.48:  return "quad" if front else "ham"
    if zn < 0.57:
        if (not front) and zn > 0.52: return "glute"
        return "pelvis"
    # upper-body core
    if zn > 0.88:  return "head"
    if zn > 0.82:  return "neck"
    if zn > 0.78 and ax > 0.15: return "deltoid"
    if front:
        if zn > 0.70:  return "pec"
        if ax > 0.13:  return "oblique"
        return "abs"
    else:
        if zn > 0.75:  return "trap"
        if ax > 0.11:  return "lat"
        return "backmid"


bpy.ops.wm.open_mainfile(filepath=MASTER)

for name in ("Body_Male", "Body_Female"):
    obj = bpy.data.objects.get(name)
    if not obj:
        continue
    me = obj.data
    H = obj.dimensions.z
    col = me.color_attributes.new(name="muscle", type='FLOAT_COLOR', domain='POINT')
    groups = {r: obj.vertex_groups.new(name=f"m_{r}") for r in REGIONS}
    counts = {r: 0 for r in REGIONS}
    for v in me.vertices:
        w = obj.matrix_world @ v.co
        r = classify(w.x, w.y, w.z, H)
        rgb = REGIONS[r]
        col.data[v.index].color = (rgb[0], rgb[1], rgb[2], 1.0)
        groups[r].add([v.index], 1.0, 'REPLACE')
        counts[r] += 1
    print(f"SEG {name}:", {k: v for k, v in counts.items() if v})

bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
print("SAVED", BLEND_OUT)

# flat colour-map material + render front/back/persp for the MALE
male = bpy.data.objects.get("Body_Male")
female = bpy.data.objects.get("Body_Female")
mat = bpy.data.materials.new("SegMap"); mat.use_nodes = True
nt = mat.node_tree; nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputMaterial")
emi = nt.nodes.new("ShaderNodeEmission")
att = nt.nodes.new("ShaderNodeAttribute"); att.attribute_type = 'GEOMETRY'; att.attribute_name = "muscle"
nt.links.new(att.outputs["Color"], emi.inputs["Color"])
nt.links.new(emi.outputs["Emission"], out.inputs["Surface"])
for o in (male, female):
    if o:
        o.hide_render = (o is not male)
        o.data.materials.clear(); o.data.materials.append(mat)
P._pick_eevee(bpy.context.scene)
bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y = (1100, 1500)
P._world((0.01, 0.01, 0.012), 1.0)
# override apply_style by rendering directly with the seg material (no wire mods)
center, ortho = P.frame_all()
cam, cd = P._make_cam(); cd.type = 'ORTHO'; cd.ortho_scale = ortho
from mathutils import Vector as V
for vn, loc in {"front": V((0, -6, center.z)), "back": V((0, 6, center.z)),
                "persp": V((4, -4, center.z + 1.4))}.items():
    cd.type = 'PERSP' if vn == "persp" else 'ORTHO'
    cam.location = center * 0 + V((loc.x, loc.y, loc.z)); cam.location.z = loc.z
    cam.location.x = loc.x; cam.location.y = loc.y
    P._aim(cam, center)
    bpy.context.scene.render.filepath = f"{RENDERS}/seg_male_{vn}.png"
    bpy.ops.render.render(write_still=True)
print("SEG_RENDER_DONE")
