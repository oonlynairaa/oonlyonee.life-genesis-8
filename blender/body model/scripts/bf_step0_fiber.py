# BF-PANEL Step 0 — prove the fiber-aligned diagonal rule (the aesthetic driver).
# Triangulate the quad base two ways on identical geometry:
#   A) global BEAUTY  → isotropic facets (v2 look)
#   B) FIBER-DIAGONAL → each quad split along the diagonal best aligned to a
#      local fibre vector (vertical over the torso here) → directional grain.
# If B reads visibly directional where A is isotropic, the driver is validated.
# Deterministic (dot-product choice, no randomness) and mirror-symmetric.
import bpy, sys, os, bmesh
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HERE)
import lib_pipeline as P

MASTER = os.path.abspath(os.path.join(HERE, "..", "blend", "master_base.blend"))
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))


def fiber_at(co):
    # Step-0 test field: vertical along the torso (muscle-fibre proxy for rectus).
    return Vector((0.0, 0.0, 1.0))


def fiber_diagonal_triangulate(obj):
    bm = bmesh.new(); bm.from_mesh(obj.data)
    quads = [f for f in bm.faces if len(f.verts) == 4]
    pairs = []
    for f in quads:
        v = list(f.verts)
        fib = fiber_at(f.calc_center_median())
        fl = fib.length
        if fl < 1e-9:
            pairs.append((v[0], v[2])); continue
        fib = fib / fl
        d1 = v[2].co - v[0].co; d2 = v[3].co - v[1].co
        a1 = abs(d1.normalized().dot(fib)); a2 = abs(d2.normalized().dot(fib))
        pairs.append((v[0], v[2]) if a1 >= a2 else (v[1], v[3]))
    for a, b in pairs:
        try:
            bmesh.ops.connect_verts(bm, verts=[a, b])
        except Exception:
            pass
    # clean any residual non-tri faces (few orifice ngons)
    rem = [f for f in bm.faces if len(f.verts) > 3]
    if rem:
        bmesh.ops.triangulate(bm, faces=rem, quad_method='BEAUTY', ngon_method='BEAUTY')
    bm.to_mesh(obj.data); bm.free(); obj.data.update()


def beauty_triangulate(obj):
    bm = bmesh.new(); bm.from_mesh(obj.data)
    bmesh.ops.triangulate(bm, faces=bm.faces, quad_method='BEAUTY', ngon_method='BEAUTY')
    bm.to_mesh(obj.data); bm.free(); obj.data.update()


def unsubdiv(obj, iters=2):
    m = obj.modifiers.new("U", 'DECIMATE'); m.decimate_type = 'UNSUBDIV'; m.iterations = iters
    bpy.context.view_layer.objects.active = obj; obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier="U"); obj.select_set(False)


bpy.ops.wm.open_mainfile(filepath=MASTER)
male = bpy.data.objects.get("Body_Male")
female = bpy.data.objects.get("Body_Female")
if female: bpy.data.objects.remove(female, do_unlink=True)

unsubdiv(male, 2)
# two copies of identical geometry
objB = male; objB.name = "Fiber"
objA = objB.copy(); objA.data = objB.data.copy(); objA.name = "Beauty"
bpy.context.scene.collection.objects.link(objA)

beauty_triangulate(objA)
fiber_diagonal_triangulate(objB)
print("A_beauty:", P.topology_qa(objA)['faces'], "  B_fiber:", P.topology_qa(objB)['faces'])

# render each isolated: full front + torso close-up (wireframe)
def render_pair(obj, tag):
    for o in (objA, objB):
        o.hide_render = (o is not obj)
    P.setup_render(mode='wire', res=(900, 1200), samples=40, wire_thickness=0.0016)
    scene = bpy.context.scene
    cam, cd = P._make_cam(); cd.type = 'ORTHO'
    for vn, (cz, osc) in {"full": (0.95, 1.95), "torso": (1.18, 0.62)}.items():
        cd.ortho_scale = osc
        cam.location = Vector((0, -6, cz)); P._aim(cam, Vector((0, 0, cz)))
        scene.render.filepath = f"{RENDERS}/bf0_{tag}_{vn}.png"
        bpy.ops.render.render(write_still=True)

render_pair(objA, "beauty")
render_pair(objB, "fiber")
print("BF0_DONE")
