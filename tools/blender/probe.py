import bpy, addon_utils
bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable("bl_ext.user_default.mpfb", default_set=True)
from bl_ext.user_default.mpfb.services.humanservice import HumanService
body = HumanService.create_human()
names = [g.name for g in body.vertex_groups]
print("NGROUPS", len(names)); print("GROUPS", [n for n in names if not n.startswith('helper')][:200])
rig = HumanService.add_builtin_rig(body, "game_engine")
for b in ['head','neck_01','upperarm_l','hand_l','spine_03','pelvis']:
    pb = rig.data.bones[b]; print("BONE", b, tuple(round(v,3) for v in pb.head_local), tuple(round(v,3) for v in pb.tail_local))
import mathutils
for g in ['joint-r-eye','joint-l-eye','joint-head','joint-neck','joint-head-2']:
    if g in body.vertex_groups:
        gi = body.vertex_groups[g].index; vs=[v.co for v in body.data.vertices if any(e.group==gi for e in v.groups)]
        c=sum(vs, mathutils.Vector())/len(vs); print("JOINT", g, tuple(round(x,3) for x in c))
