# Render each split figure from the front to confirm a clean split + identify sex.
import bpy, os
from mathutils import Vector

HERE    = os.path.dirname(os.path.abspath(__file__))
BLEND   = os.path.abspath(os.path.join(HERE, "..", "blend", "oonlyonee_base.blend"))
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))

bpy.ops.wm.open_mainfile(filepath=BLEND)
objs = [o for o in bpy.data.objects if o.type == "MESH"]

sc = bpy.context.scene
sc.render.engine = "BLENDER_WORKBENCH"
sc.render.resolution_x = 560; sc.render.resolution_y = 900
sc.display.shading.light = "MATCAP"
cam_d = bpy.data.cameras.new("c"); cam_d.type = "ORTHO"; cam_d.ortho_scale = 2.0
cam = bpy.data.objects.new("c", cam_d); sc.collection.objects.link(cam); sc.camera = cam
ctr = Vector((0, 0, 0.9))
cam.location = ctr + Vector((0, -3, 0))
cam.rotation_euler = (ctr - cam.location).to_track_quat("-Z", "Z").to_euler()

for target in objs:
    for o in objs:
        o.hide_render = (o is not target)
    sc.render.filepath = os.path.join(RENDERS, "verify_%s.png" % target.name)
    bpy.ops.render.render(write_still=True)
    print("RENDERED", target.name)
