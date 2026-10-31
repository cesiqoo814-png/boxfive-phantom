# Cloth-simulated props: the dust sheet over the chandelier (local frame: top at 0, body down to -4.2, Y-up after export)
import bpy, bmesh, math, sys, os
from mathutils import Vector
OUT = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
def lathe(prof, seg=48, name='col'):
    bm = bmesh.new(); rings = []
    for r, z in prof:
        rings.append([bm.verts.new((math.cos(2*math.pi*i/seg)*r, math.sin(2*math.pi*i/seg)*r, z)) for i in range(seg)])
    for j in range(len(rings)-1):
        for i in range(seg): bm.faces.new((rings[j][i], rings[j][(i+1)%seg], rings[j+1][(i+1)%seg], rings[j+1][i]))
    bmesh.ops.convex_hull(bm, input=bm.verts[:], use_existing_faces=False)
    for f in [f for f in bm.faces if not f.is_valid]: pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); return ob
# collider: crown, three tiers with arm tips poking out, cascade bowl
col = lathe([(0.08, 0.5), (0.3, 0.0), (1.05, -0.5), (1.9, -1.15), (2.6, -1.95), (2.5, -2.3), (1.9, -2.85), (1.2, -3.3), (0.4, -3.85), (0.05, -4.15)], 64)
cm = col.modifiers.new('c', 'COLLISION'); col.collision.thickness_outer = 0.06; col.collision.cloth_friction = 15
spikes = []
for k, (r, z, n) in enumerate([(1.9, -1.1, 18), (2.65, -1.9, 26), (1.75, -2.75, 16)]):
    for i in range(n):
        a = 2 * math.pi * i / n + k * 0.3
        bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.09, radius2=0.02, depth=0.3, location=(math.cos(a) * r, math.sin(a) * r, z + 0.1))
        o = bpy.context.active_object; o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = 0.02; spikes.append(o)
# the sheet
bpy.ops.mesh.primitive_grid_add(x_subdivisions=96, y_subdivisions=96, size=7.6, location=(0.3, -0.2, 0.9))
sh = bpy.context.active_object; sh.name = 'sheet'
cl = sh.modifiers.new('cloth', 'CLOTH'); s = cl.settings
s.quality = 6; s.mass = 0.3; s.tension_stiffness = 8; s.compression_stiffness = 8; s.bending_stiffness = 0.15; s.air_damping = 2
cl.collision_settings.distance_min = 0.035; cl.collision_settings.collision_quality = 5; cl.collision_settings.use_self_collision = True; cl.collision_settings.self_distance_min = 0.015
cl.point_cache.frame_end = 140; sc.frame_end = 140
for f in range(1, 141): sc.frame_set(f)
bpy.context.view_layer.objects.active = sh; bpy.ops.object.modifier_apply(modifier='cloth')
sh.modifiers.new('t', 'SOLIDIFY').thickness = 0.01
sh.modifiers.new('sub', 'SUBSURF').levels = 1
for p in sh.data.polygons: p.use_smooth = True
m = bpy.data.materials.new('sheet'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.62, 0.6, 0.56, 1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.95
sh.data.materials.append(m)
bpy.ops.object.select_all(action='DESELECT'); sh.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'dustsheet.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True)
print('EXPORTED dustsheet')
