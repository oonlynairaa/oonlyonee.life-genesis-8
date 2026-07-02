# PHASE 2 — baseline: render the CURRENT base in the reference-sheet view set so
# the reconstruction gap vs the approved references can be measured directly.
import bpy, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HERE)
import lib_pipeline as P
import lib_refsheet as R

MASTER = os.path.abspath(os.path.join(HERE, "..", "blend", "master_base.blend"))
RENDERS = os.path.abspath(os.path.join(HERE, "..", "renders"))

bpy.ops.wm.open_mainfile(filepath=MASTER)

male = bpy.data.objects.get("Body_Male")
female = bpy.data.objects.get("Body_Female")

# MALE baseline sheet (wireframe, reference aesthetic)
for o in (male, female):
    if o:
        o.hide_render = (o is not male)
P.setup_render(mode='wire', res=(360, 480), samples=32, wire_thickness=0.0018)
print("MALE_SHEET", R.render_ref_sheet(RENDERS, "p2_baseline_male"))

# FEMALE baseline sheet
for o in (male, female):
    if o:
        o.hide_render = (o is not female)
P.setup_render(mode='wire', res=(360, 480), samples=32, wire_thickness=0.0018)
print("FEMALE_SHEET", R.render_ref_sheet(RENDERS, "p2_baseline_female"))
print("BASELINE_DONE")
