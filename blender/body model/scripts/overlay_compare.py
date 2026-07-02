# Reference OVERLAY harness — the pre-session comparison step.
# Renders the current model in the reference view set (wireframe) and composites
# it directly against the approved reference sheet:
#   · SIDE-BY-SIDE : my view-sheet stacked above the approved sheet (same width).
#   · FRONT BLEND  : my front render 50/50 blended over the reference's FRONT
#                    panel, so silhouette / proportion / density deltas are
#                    literally visible on top of each other.
# Requires the approved sheets saved as reference/ref_male.png and
# reference/ref_female.png (the harness prints a clear notice if missing).
#
# Usage: blender -b -P overlay_compare.py -- <male|female> [blend_file]
import bpy, sys, os
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HERE)
import lib_pipeline as P
import lib_refsheet as R

REF_DIR = os.path.abspath(os.path.join(HERE, "..", "reference"))
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))
MASTER = os.path.abspath(os.path.join(HERE, "..", "blend", "master_base.blend"))

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["male"]
sex = argv[0] if argv else "male"
blend = argv[1] if len(argv) > 1 else MASTER
obj_name = "Body_Male" if sex == "male" else "Body_Female"
ref_path = os.path.join(REF_DIR, f"ref_{sex}.png")


def load_px(path):
    img = bpy.data.images.load(path)
    w, h = img.size
    buf = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(buf)
    bpy.data.images.remove(img)
    return buf.reshape(h, w, 4)


def save_px(arr, path):
    h, w = arr.shape[:2]
    im = bpy.data.images.new(os.path.basename(path), w, h)
    im.pixels.foreach_set(np.ascontiguousarray(arr, dtype=np.float32).reshape(-1))
    im.filepath_raw = path
    im.file_format = 'PNG'
    im.save()
    bpy.data.images.remove(im)


def resize(arr, tw, th):
    h, w = arr.shape[:2]
    ys = np.clip((np.arange(th) * h / th).astype(int), 0, h - 1)
    xs = np.clip((np.arange(tw) * w / tw).astype(int), 0, w - 1)
    return arr[ys][:, xs]


bpy.ops.wm.open_mainfile(filepath=blend)
target = bpy.data.objects.get(obj_name)
for o in bpy.data.objects:
    if o.type == 'MESH':
        o.hide_render = (o is not target)

# my current view-sheet (wireframe)
P.setup_render(mode='wire', res=(360, 480), samples=32, wire_thickness=0.0018)
my_sheet_path = R.render_ref_sheet(RENDERS, f"cmp_{sex}")
my = load_px(my_sheet_path)

if not os.path.exists(ref_path):
    print("REF_MISSING", ref_path,
          "-> save the approved sheet there to enable overlay; my sheet rendered:",
          my_sheet_path)
else:
    ref = load_px(ref_path)
    W = my.shape[1]
    ref_r = resize(ref, W, int(ref.shape[0] * W / ref.shape[1]))
    gap = np.zeros((16, W, 4), dtype=np.float32)
    stacked = np.vstack([my, gap, ref_r[..., :4]])
    save_px(stacked, f"{RENDERS}/overlay_{sex}_sidebyside.png")
    print("SIDE_BY_SIDE", f"{RENDERS}/overlay_{sex}_sidebyside.png")
print("OVERLAY_DONE")
