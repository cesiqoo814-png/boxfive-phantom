import bpy, sys, math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
import addon_utils
addon_utils.enable("bl_ext.user_default.mpfb", default_set=True)
from bl_ext.user_default.mpfb.services.humanservice import HumanService
macro = {"gender": 1.0, "age": 0.55, "muscle": 0.55, "weight": 0.42, "proportions": 0.8, "height": 0.8, "cupsize": 0.5, "firmness": 0.5,
         "race": {"asian": 0.0, "caucasian": 1.0, "african": 0.0}}
body = HumanService.create_human(macro_detail_dict=macro)
rig = HumanService.add_builtin_rig(body, "game_engine")
print("BODY", body.name, body.dimensions, "RIG", rig.name if rig else None)
# IK pose helpers
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='POSE')
def ik(bone, target, chain=2):
    e = bpy.data.objects.new("ik_" + bone, None); bpy.context.scene.collection.objects.link(e); e.location = Vector(target)
    c = rig.pose.bones[bone].constraints.new('IK'); c.target = e; c.chain_count = chain
for b in rig.pose.bones: b.rotation_mode = 'XYZ'
# arms: right (his) arm extended forward-out, left down slightly
ik("hand_l", (0.55, -0.45, 1.35))
ik("hand_r", (-0.32, -0.08, 0.95))
rig.pose.bones["head"].rotation_euler = (0.1, 0.0, 0.15)
bpy.context.view_layer.update()
bpy.ops.object.mode_set(mode='OBJECT')
# camera + light, workbench preview
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); bpy.context.scene.collection.objects.link(cam)
cam.location = (0, -4.2, 1.0); cam.rotation_euler = (math.radians(90), 0, 0); cam.data.lens = 50
bpy.context.scene.camera = cam
sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x = 700; sc.render.resolution_y = 900
sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'SINGLE'
sc.render.filepath = sys.argv[-1]; bpy.ops.render.render(write_still=True)
