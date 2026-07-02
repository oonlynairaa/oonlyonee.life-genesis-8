# Torso overlay — my v3 clay beside the canonical reference male FRONT figure.
import bpy, sys, os
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))
REF = os.path.abspath(os.path.join(HERE, "..", "reference", "ref_male.png"))
MINE = f"{RENDERS}/torso_arch_panel_clay.png"


def load(path):
    im = bpy.data.images.load(path); w, h = im.size
    b = np.empty(w*h*4, dtype=np.float32); im.pixels.foreach_get(b)
    bpy.data.images.remove(im)
    return b.reshape(h, w, 4)[::-1]              # flip to top-down


def save(arr, path):
    a = arr[::-1]                                 # back to bottom-up
    h, w = a.shape[:2]
    im = bpy.data.images.new(os.path.basename(path), w, h)
    im.pixels.foreach_set(np.ascontiguousarray(a, np.float32).reshape(-1))
    im.filepath_raw = path; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)


def resize(a, tw, th):
    h, w = a.shape[:2]
    ys = np.clip((np.arange(th)*h/th).astype(int), 0, h-1)
    xs = np.clip((np.arange(tw)*w/tw).astype(int), 0, w-1)
    return a[ys][:, xs]


ref = load(REF)              # top-down now
H, W = ref.shape[:2]
# FRONT figure = panel 1, top-left. crop it (fractions of the sheet, top-down).
cx0, cx1, cy0, cy1 = int(0.020*W), int(0.150*W), int(0.045*H), int(0.360*H)
ref_front = ref[cy0:cy1, cx0:cx1]

mine = load(MINE)
th = ref_front.shape[0]
mw = int(mine.shape[1]*th/mine.shape[0])
mine_r = resize(mine, mw, th)
rw = int(ref_front.shape[1]*th/ref_front.shape[0])
ref_r = resize(ref_front, rw, th)
gap = np.tile(np.array([0.1,0.1,0.12,1], np.float32), (th, 24, 1))
combo = np.concatenate([mine_r, gap, ref_r], axis=1)
save(combo, f"{RENDERS}/overlay_torso_compare.png")
print("OVERLAY", f"{RENDERS}/overlay_torso_compare.png", "refsheet", W, H)
