# Build posed, costumed MakeHuman (MPFB, CC0) characters and export static GLBs for the web piece.
# usage: blender -b --python build_char.py -- <character> <out_dir> [pose ...]
import bpy, bmesh, sys, os, math, glob, json, random
from mathutils import Vector, Matrix, Euler
import addon_utils

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
CHAR, OUT = ARGS[0], ARGS[1]
POSES = ARGS[2:]
ASSET_ROOT = os.path.expanduser('~/Documents/phantom/dl/mh/x')
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable("bl_ext.user_default.mpfb", default_set=True)
from bl_ext.user_default.mpfb.services.humanservice import HumanService

def find(name, ext='.mhclo'):
    f = glob.glob(f'{ASSET_ROOT}/**/{name}{ext}', recursive=True)
    if not f: raise FileNotFoundError(name)
    return f[0]

def read_mhmat(path):
    d, base = {}, os.path.dirname(path)
    for line in open(path, encoding='utf-8', errors='ignore'):
        p = line.strip().split(None, 1)
        if len(p) == 2: d[p[0]] = p[1].strip()
    for k in ['diffuseTexture', 'normalmapTexture', 'transparencyMapTexture', 'specularmapTexture']:
        if k in d:
            cand = [os.path.join(base, d[k]), os.path.join(base, os.path.basename(d[k]))]
            d[k] = next((c for c in cand if os.path.isfile(c)), None)
    return d

def principled(name, color=(0.8, 0.8, 0.8, 1), tex=None, normal=None, rough=0.6, metal=0.0, alpha=False, tint=None, sheen=0.0, emit=None, spec=0.5):
    m = bpy.data.materials.new(name); m.use_nodes = True; m.use_fake_user = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = color; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if 'Sheen Weight' in b.inputs: b.inputs['Sheen Weight'].default_value = sheen
    if 'Specular IOR Level' in b.inputs: b.inputs['Specular IOR Level'].default_value = spec
    if tex:
        im = bpy.data.images.load(tex, check_existing=True)
        tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = im
        if tint:
            mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1.0
            mix.inputs[7].default_value = tint
            nt.links.new(tn.outputs['Color'], mix.inputs[6]); nt.links.new(mix.outputs[2], b.inputs['Base Color'])
        else:
            nt.links.new(tn.outputs['Color'], b.inputs['Base Color'])
        if alpha:
            nt.links.new(tn.outputs['Alpha'], b.inputs['Alpha'])
            m.surface_render_method = 'DITHERED'
    if normal:
        im = bpy.data.images.load(normal, check_existing=True); im.colorspace_settings.name = 'Non-Color'
        tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = im
        nm = nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = 0.8
        nt.links.new(tn.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    if emit:
        b.inputs['Emission Color'].default_value = emit[:3] + (1,); b.inputs['Emission Strength'].default_value = emit[3]
    return m

def set_mat(obj, m):
    obj.data.materials.clear(); obj.data.materials.append(m)

def add(name, body, kind='Clothes', mat=None, mhmat=None, **mk):
    f = find(name)
    obj = HumanService.add_mhclo_asset(f, body, asset_type=kind, subdiv_levels=0, material_type='MAKESKIN')
    mm = [find(mhmat, '.mhmat')] if mhmat else glob.glob(os.path.join(os.path.dirname(f), '*.mhmat'))
    d = read_mhmat(mm[0]) if mm else {}
    if mat is None:
        mat = principled(name, tex=d.get('diffuseTexture'), normal=d.get('normalmapTexture') if mk.get('normal', True) else None,
                         alpha=kind in ('Hair', 'Eyebrows', 'Eyelashes') or mk.get('alpha', False), tint=mk.get('tint'), rough=mk.get('rough', 0.7), sheen=mk.get('sheen', 0.0))
    set_mat(obj, mat)
    obj.name = name
    return obj

def skin(body, name):
    f = find(name, '.mhmat'); d = read_mhmat(f)
    set_mat(body, principled('skin', tex=d.get('diffuseTexture'), normal=d.get('normalmapTexture'), rough=0.55, spec=0.35))

# ---------------- posing ----------------
def pose(rig, spec):
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='POSE')
    for pb in rig.pose.bones:
        pb.rotation_mode = 'XYZ'; pb.rotation_euler = (0, 0, 0); pb.location = (0, 0, 0)
        for c in list(pb.constraints): pb.constraints.remove(c)
    for e in [o for o in bpy.data.objects if o.name.startswith('ik_')]: bpy.data.objects.remove(e)
    for bone, rot in spec.get('rot', {}).items():
        rig.pose.bones[bone].rotation_euler = Euler([math.radians(a) for a in rot], 'XYZ')
    for bone, loc in spec.get('loc', {}).items():
        rig.pose.bones[bone].location = loc
    for bone, (target, chain, pole) in spec.get('ik', {}).items():
        e = bpy.data.objects.new('ik_' + bone, None); bpy.context.scene.collection.objects.link(e); e.location = Vector(target)
        b = {'hand_l': 'lowerarm_l', 'hand_r': 'lowerarm_r', 'foot_l': 'calf_l', 'foot_r': 'calf_r'}.get(bone, bone)
        c = rig.pose.bones[b].constraints.new('IK'); c.target = e; c.chain_count = chain
        if pole:
            p = bpy.data.objects.new('ik_pole_' + bone, None); bpy.context.scene.collection.objects.link(p); p.location = Vector(pole)
            c.pole_target = p; c.pole_angle = math.radians(-90)
    bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode='OBJECT')
    bpy.context.view_layer.update()

# ---------------- custom pieces ----------------
def joint(body, g, posed=False):
    """Centre of a MakeHuman joint helper, using shape keys (macros) and optionally the current pose."""
    state = [(m, m.show_viewport) for m in body.modifiers]
    for m, _ in state: m.show_viewport = (posed and m.type == 'ARMATURE')
    dg = bpy.context.evaluated_depsgraph_get(); ev = body.evaluated_get(dg); me = ev.to_mesh()
    gi = body.vertex_groups[g].index
    vs = [me.vertices[v.index].co.copy() for v in body.data.vertices if any(e.group == gi for e in v.groups)]
    ev.to_mesh_clear()
    for m, v in state: m.show_viewport = v
    return body.matrix_world @ (sum(vs, Vector()) / len(vs))

def half_mask(body, rig):
    """Porcelain half mask (his right side, −X): a clean 2D outline projected onto the wearer's own face."""
    E = joint(body, 'joint-r-eye')
    # target: the face with the macro shape keys, no rig
    state = [(m, m.show_viewport) for m in body.modifiers]
    for m, _ in state: m.show_viewport = (m.type == 'MASK')
    dg = bpy.context.evaluated_depsgraph_get(); ev = body.evaluated_get(dg)
    tme = bpy.data.meshes.new_from_object(ev); tgt = bpy.data.objects.new('face_target', tme); bpy.context.scene.collection.objects.link(tgt); tgt.matrix_world = body.matrix_world.copy()
    for m, v in state: m.show_viewport = v
    def region(u, dz):
        inside = ((u + 0.033) / 0.058) ** 2 + ((dz - 0.014) / 0.084) ** 2 < 1.0
        lower = dz > -0.034 - 0.036 * min(1, max(0, (-u - 0.006) / 0.05))
        mid = u < 0.005 - max(0.0, -dz - 0.018) * 0.3
        eye = ((u - E.x) / 0.0172) ** 2 + (dz / 0.0102) ** 2 < 1.0
        return inside and lower and mid and not eye
    nx, nz, x0, x1, z0, z1 = 72, 100, -0.095, 0.012, -0.075, 0.105
    bm = bmesh.new(); grid = {}
    for i in range(nx + 1):
        for j in range(nz + 1):
            u = x0 + (x1 - x0) * i / nx; dz = z0 + (z1 - z0) * j / nz
            grid[(i, j)] = bm.verts.new((u, E.y - 0.25, E.z + dz))
    for i in range(nx):
        for j in range(nz):
            c = ((x0 + (x1 - x0) * (i + 0.5) / nx), (z0 + (z1 - z0) * (j + 0.5) / nz))
            if region(*c): bm.faces.new((grid[(i, j)], grid[(i + 1, j)], grid[(i + 1, j + 1)], grid[(i, j + 1)]))
    for v in list(bm.verts):
        if not v.link_faces: bm.verts.remove(v)
    for it in range(24):
        new = {}
        for v in bm.verts:
            if not v.is_boundary: continue
            nb = [e.other_vert(v) for e in v.link_edges if e.is_boundary]
            if len(nb) == 2: new[v] = v.co * 0.4 + (nb[0].co + nb[1].co) * 0.3
        for v, c in new.items(): v.co = c
    me = bpy.data.meshes.new('mask'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('mask', me); bpy.context.scene.collection.objects.link(ob)
    sw = ob.modifiers.new('wrap', 'SHRINKWRAP'); sw.target = tgt; sw.wrap_method = 'PROJECT'; sw.use_project_y = True; sw.use_negative_direction = True; sw.use_positive_direction = True; sw.offset = 0.0035
    sm = ob.modifiers.new('smooth', 'SMOOTH'); sm.factor = 0.5; sm.iterations = 4
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.modifier_apply(modifier='wrap'); ob.select_set(False)
    bm = bmesh.new(); bm.from_mesh(ob.data)
    for v in list(bm.verts):
        if v.co.y < E.y - 0.12: bm.verts.remove(v)      # rays that missed the face
    for v in list(bm.verts):
        if not v.link_faces: bm.verts.remove(v)
    bm.to_mesh(ob.data); bm.free()
    ob.select_set(True); bpy.ops.object.modifier_apply(modifier='smooth'); ob.select_set(False)
    bpy.data.objects.remove(tgt)
    s = ob.modifiers.new('thick', 'SOLIDIFY'); s.thickness = 0.0028; s.offset = 1; s.use_rim = True
    ob.modifiers.new('sub', 'SUBSURF').levels = 1
    for p in ob.data.polygons: p.use_smooth = True
    # follow the head bone
    if rig is not None:
        ob.parent = rig; ob.parent_type = 'BONE'; ob.parent_bone = 'head'
        bone = rig.data.bones['head']
        ob.matrix_parent_inverse = (rig.matrix_world @ Matrix.Translation(bone.tail_local - bone.head_local) @ bone.matrix_local).inverted() @ Matrix.Translation(Vector()) if False else (rig.matrix_world @ bone.matrix_local @ Matrix.Translation((0, bone.length, 0))).inverted()
    set_mat(ob, principled('porcelain', color=(0.93, 0.91, 0.86, 1), rough=0.22, spec=0.7))
    return ob

def collar(center, rx, ry, h, flare, name='collar', mat=None):
    """A wide standing collar ring around the neck."""
    bm = bmesh.new(); N = 48; rows = 6; rings = []
    for j in range(rows):
        t = j / (rows - 1); r = 1 + flare * t * t
        ring = []
        for i in range(N + 1):
            a = math.pi * 0.5 + (i / N) * math.pi * 1.6 - math.pi * 0.8  # open at the front
            ring.append(bm.verts.new((center.x + math.cos(a) * rx * r, center.y + math.sin(a) * ry * r * 1.0, center.z + t * h)))
        rings.append(ring)
    for j in range(rows - 1):
        for i in range(N): bm.faces.new((rings[j][i], rings[j][i + 1], rings[j + 1][i + 1], rings[j + 1][i]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    s = ob.modifiers.new('thick', 'SOLIDIFY'); s.thickness = 0.008
    ob.modifiers.new('sub', 'SUBSURF').levels = 1
    for p in me.polygons: p.use_smooth = True
    if mat: set_mat(ob, mat)
    return ob

def cloak(body_objs, top, rx, ry, length, hem, open_front=0.55, mat=None, name='cloak', frames=70, back_y=0.0):
    """Cloth-simulated cloak pinned around the shoulders; drapes over whatever pose the body is in."""
    bm = bmesh.new(); N = 72; rows = 34; grid = []
    a0 = -math.pi / 2 + open_front / 2; a1 = 3 * math.pi / 2 - open_front / 2
    for j in range(rows):
        t = j / (rows - 1)
        r = 1 + (hem - 1) * t
        row = []
        for i in range(N + 1):
            a = a0 + (a1 - a0) * i / N
            # the cloak's front axis is −Y; angle measured so that −π/2 points to the front
            x = math.cos(a) * rx * r; y = math.sin(a) * ry * r * 1.15 + back_y * t
            row.append(bm.verts.new((top.x + x, top.y + y, top.z - t * length)))
        grid.append(row)
    for j in range(rows - 1):
        for i in range(N): bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    pin = ob.vertex_groups.new(name='pin'); pin.add([v.index for v in me.vertices if abs(v.co.z - top.z) < 1e-4], 1.0, 'REPLACE')
    for o in body_objs:
        if not any(m.type == 'COLLISION' for m in o.modifiers):
            c = o.modifiers.new('col', 'COLLISION'); o.collision.thickness_outer = 0.012; o.collision.cloth_friction = 6
    cl = ob.modifiers.new('cloth', 'CLOTH'); s = cl.settings
    s.vertex_group_mass = 'pin'; s.quality = 8; s.mass = 0.4; s.tension_stiffness = 20; s.compression_stiffness = 20; s.bending_stiffness = 1.2; s.air_damping = 1.5
    cl.collision_settings.use_self_collision = False; cl.collision_settings.distance_min = 0.008
    cl.point_cache.frame_start = 1; cl.point_cache.frame_end = frames
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.modifier_apply(modifier='cloth'); ob.select_set(False)
    s2 = ob.modifiers.new('thick', 'SOLIDIFY'); s2.thickness = 0.006
    ob.modifiers.new('sub', 'SUBSURF').levels = 1
    for p in ob.data.polygons: p.use_smooth = True
    if mat: set_mat(ob, mat)
    sc.frame_set(1)
    return ob

def lathe(name, prof, mat=None, seg=96, center=Vector((0, 0, 0)), folds=0.0, nf=18, sx=1.0, sy=1.0):
    bm = bmesh.new(); rings = []
    for j, (r, z) in enumerate(prof):
        ring = []
        for i in range(seg):
            a = 2 * math.pi * i / seg; t = j / max(1, len(prof) - 1)
            rr = r * (1 + folds * t * math.sin(a * nf) + folds * 0.4 * t * math.sin(a * nf * 0.5 + 1.3))
            ring.append(bm.verts.new((center.x + math.cos(a) * rr * sx, center.y + math.sin(a) * rr * sy, z)))
        rings.append(ring)
    for j in range(len(rings) - 1):
        for i in range(seg): bm.faces.new((rings[j][i], rings[j][(i + 1) % seg], rings[j + 1][(i + 1) % seg], rings[j + 1][i]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    ob.modifiers.new('sub', 'SUBSURF').levels = 1
    if mat: set_mat(ob, mat)
    return ob

def stars(name, host, n, mat, size=0.006, seed=1):
    """Scatter small star glints over the surface of `host` (evaluated)."""
    random.seed(seed)
    dg = bpy.context.evaluated_depsgraph_get(); ev = host.evaluated_get(dg); me = ev.to_mesh()
    bm = bmesh.new(); tris = [p for p in me.polygons]
    areas = [p.area for p in tris]; tot = sum(areas)
    for k in range(n):
        r = random.random() * tot; acc = 0
        for p, a in zip(tris, areas):
            acc += a
            if acc >= r: break
        c = host.matrix_world @ (p.center + p.normal * 0.004)
        bmesh.ops.create_icosphere(bm, subdivisions=0, radius=size * random.uniform(0.6, 1.3), matrix=Matrix.Translation(c))
    ev.to_mesh_clear()
    me2 = bpy.data.meshes.new(name); bm.to_mesh(me2); bm.free()
    ob = bpy.data.objects.new(name, me2); bpy.context.scene.collection.objects.link(ob); set_mat(ob, mat)
    return ob

# ---------------- export ----------------
def export(path, objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    for im in bpy.data.images:
        if im.size[0] > 1024: im.scale(1024, max(1, int(im.size[1] * 1024 / im.size[0])))
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_skins=False, export_animations=False,
                              export_image_format='JPEG', export_jpeg_quality=82, export_yup=True, export_materials='EXPORT', export_extras=False)
    print('EXPORTED', path, os.path.getsize(path) // 1024, 'KB')

def preview(path, objs, cam_loc=(0, -4.6, 1.0), look=(0, 0, 1.0), lens=50):
    sc = bpy.context.scene
    cam = bpy.data.objects.get('pcam') or bpy.data.objects.new('pcam', bpy.data.cameras.new('pcam'))
    if cam.name not in sc.collection.objects: sc.collection.objects.link(cam)
    cam.location = cam_loc; d = Vector(look) - Vector(cam_loc); cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = lens
    sc.camera = cam
    if not bpy.data.objects.get('key'):
        for nm, loc, en in [('key', (2.5, -3, 3.2), 900), ('rim', (-2, 2.5, 2.6), 700), ('fill', (-3, -2, 1), 150)]:
            L = bpy.data.objects.new(nm, bpy.data.lights.new(nm, 'AREA')); L.data.energy = en; L.data.size = 2; L.location = loc
            L.rotation_euler = (Vector((0, 0, 1.1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(L)
    sc.render.engine = 'BLENDER_EEVEE_NEXT'; sc.render.resolution_x = 720; sc.render.resolution_y = 960
    sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.018, 0.016, 1)
    for o in bpy.data.objects:
        if o.type == 'MESH': o.hide_render = o not in objs
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)

# ---------------- characters ----------------
MAT = {}
def mats():
    MAT['black_velvet'] = principled('black_velvet', color=(0.012, 0.010, 0.010, 1), rough=0.82, sheen=0.35)
    MAT['cloak_lining'] = principled('cloak_lining', color=(0.012, 0.010, 0.010, 1), rough=0.85, sheen=0.6)
    MAT['white_silk'] = principled('white_silk', color=(0.86, 0.84, 0.80, 1), rough=0.45, sheen=0.6)
    MAT['star'] = principled('star', color=(1, 0.96, 0.85, 1), rough=0.2, metal=0.6, emit=(1, 0.92, 0.75, 3.0))
    MAT['red_velvet'] = principled('red_velvet', color=(0.32, 0.015, 0.012, 1), rough=0.8, sheen=0.9)
    MAT['gold'] = principled('gold', color=(0.85, 0.62, 0.25, 1), rough=0.3, metal=1.0)
    MAT['bone'] = principled('bone', color=(0.82, 0.77, 0.66, 1), rough=0.5)


def base(macro, skin_name, eyes='brown', brows='eyebrow001', lashes='eyelashes01'):
    body = HumanService.create_human(macro_detail_dict=macro); body.name = 'body'
    rig = HumanService.add_builtin_rig(body, 'game_engine')
    skin(body, skin_name)
    parts = [body, add('high-poly', body, 'Eyes', mhmat=eyes), add(brows, body, 'Eyebrows'), add(lashes, body, 'Eyelashes')]
    return body, rig, parts

def center_scale(o, sc):
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY', center='BOUNDS'); o.select_set(False)
    o.scale = sc

MALE = {"gender": 1.0, "age": 0.55, "muscle": 0.5, "weight": 0.38, "proportions": 0.85, "height": 0.85, "cupsize": 0.5, "firmness": 0.5, "race": {"asian": 0, "caucasian": 1, "african": 0}}
FEMALE = {"gender": 0.0, "age": 0.42, "muscle": 0.35, "weight": 0.38, "proportions": 0.85, "height": 0.5, "cupsize": 0.45, "firmness": 0.6, "race": {"asian": 0, "caucasian": 1, "african": 0}}

def run(name, body, parts, rig, poses, POSE, extra=None, cam=None):
    for pn in poses:
        pose(rig, POSE[pn])
        made = extra(pn) if extra else []
        objs = parts + made
        export(f'{OUT}/{name}_{pn}.glb', objs)
        preview(f'{OUT}/{name}_{pn}.png', objs, **(cam or {}))
        for o in made: bpy.data.objects.remove(o)

def build_phantom(poses):
    poses = poses or ['beckon']
    mats()
    body, rig, parts = base(MALE, 'young_caucasian_male', eyes='brownlight')
    parts.append(add('short02', body, 'Hair', tint=(0.1, 0.08, 0.06, 1)))
    parts.append(add('toigo_suit_with_jacket_and_bowtie', body, tint=(0.09, 0.09, 0.1, 1)))
    parts.append(add('toigo_gloves_medium', body, tint=(0.12, 0.12, 0.12, 1)))
    hat = add('fedora01', body, tint=(0.06, 0.055, 0.06, 1)); center_scale(hat, (1.22, 1.22, 1.08)); parts.append(hat)
    parts.append(add('shoes04', body))
    mask = half_mask(body, rig); parts.append(mask)
    POSE = {
        'beckon': {'ik': {'hand_l': ((0.34, -0.66, 1.42), 2, None), 'hand_r': ((-0.26, -0.2, 1.0), 2, None)}},
        'stand': {'ik': {'hand_l': ((0.16, -0.16, 0.96), 2, None), 'hand_r': ((-0.16, -0.16, 0.96), 2, None)}},
        'pole': {'ik': {'hand_r': ((-0.24, -0.3, 1.38), 2, None), 'hand_l': ((-0.14, -0.34, 1.02), 2, None)}},
        'organ': {'ik': {'hand_l': ((0.2, -0.42, 1.12), 2, None), 'hand_r': ((-0.2, -0.42, 1.12), 2, None)}},
        'spread': {'ik': {'hand_l': ((0.62, -0.25, 1.45), 2, None), 'hand_r': ((-0.62, -0.25, 1.45), 2, None)}},
    }
    def extra(pn):
        nk = joint(body, 'joint-neck', True); shl = joint(body, 'joint-l-shoulder', True); ank = joint(body, 'joint-l-ankle', True)
        top = Vector((0.0, nk.y + 0.015, shl.z + 0.02))
        col = collar(Vector((0, nk.y + 0.02, nk.z - 0.04)), 0.11, 0.085, 0.17, 0.9, 'collar', MAT['black_velvet'])
        ck = cloak([body] + [p for p in parts if p.name.startswith('toigo')], top, abs(shl.x) + 0.05, 0.15, (top.z - ank.z) * 0.86, 2.6, open_front=1.0, mat=MAT['black_velvet'], name='cloak')
        return [col, ck]
    run('phantom', body, parts, rig, poses, POSE, extra)


def skirt_bell(waist, hem_r, mat, folds=0.035, tiers=True, name='crinoline'):
    """Crinoline: a bell from the waist to the floor, with ruffled tiers."""
    wz = waist.z; prof = []
    for k in range(14):
        t = k / 13; z = wz - t * (wz - 0.01)
        r = 0.15 + (hem_r - 0.15) * (math.sin(t * math.pi / 2) ** 1.25)
        prof.append((r, z))
    sk = lathe(name, prof, mat, seg=128, center=Vector((0, waist.y + 0.01, 0)), folds=folds, nf=22, sy=0.92)
    out = [sk]
    if tiers:
        for k, t in enumerate([0.32, 0.55, 0.78, 0.97]):
            z = wz - t * (wz - 0.01); r = 0.15 + (hem_r - 0.15) * (math.sin(t * math.pi / 2) ** 1.25)
            band = lathe(f'{name}_tier{k}', [(r * 1.015, z + 0.035), (r * 1.06, z - 0.01), (r * 1.03, z - 0.05)], mat, seg=160, center=Vector((0, waist.y + 0.01, 0)), folds=0.05, nf=60, sy=0.92)
            out.append(band)
    return out

def build_christine(poses):
    mats()
    body, rig, parts = base(FEMALE, 'young_caucasian_female', eyes='bluegreen', brows='eyebrow010', lashes='eyelashes02')
    parts.append(add('elvs_adrienne_hair', body, 'Hair', tint=(0.12, 0.075, 0.05, 1)))
    shoes = add('toigo_ballet_flats', body, tint=(0.9, 0.88, 0.84, 1)); parts.append(shoes)
    POSE = {
        'sing': {'ik': {'hand_l': ((0.42, -0.36, 1.2), 2, None), 'hand_r': ((-0.3, -0.28, 0.98), 2, None)}},
        'reach': {'ik': {'hand_l': ((0.3, -0.55, 1.22), 2, None), 'hand_r': ((-0.1, -0.2, 1.18), 2, None)}},
        'clasp': {'ik': {'hand_l': ((0.03, -0.24, 1.14), 2, None), 'hand_r': ((-0.03, -0.24, 1.12), 2, None)}},
        'lean': {'ik': {'hand_l': ((0.09, -0.26, 1.26), 2, None), 'hand_r': ((-0.09, -0.26, 1.24), 2, None)}},
    }
    outfit = POSES[0].split(':')[0] if POSES else 'star'
    ps = [q.split(':')[1] for q in POSES] if POSES else ['sing']
    if outfit == 'star':
        parts.append(add('toigo_bodice_dress_with_lace_ruffle_skirt', body, mat=MAT['white_silk']))
    else:
        parts.append(add('elvs_goddess_dress3', body, mat=MAT['white_silk']))
    if outfit == 'veil':
        parts.append(add('elvs_charity_veil1', body, 'Clothes', tint=(1, 1, 1, 1), alpha=True))
    def extra(pn):
        made = []
        if outfit == 'star':
            hip = joint(body, 'joint-pelvis', True); sp = joint(body, 'joint-spine-3', True)
            waist = Vector((0, hip.y, (hip.z + sp.z) / 2 + 0.03))
            made += skirt_bell(waist, 0.62, MAT['white_silk'])
            made.append(stars('stars', made[0], 160, MAT['star'], 0.006))
            head = joint(body, 'joint-head-2', True)
            hs = bpy.data.meshes.new('hairstars'); bm = bmesh.new()
            for k in range(9):
                a = -0.9 + k * 0.22; c = Vector((math.sin(a) * 0.085, head.y - 0.01 + (1 - math.cos(a)) * 0.05, head.z - 0.03 + math.cos(a) * 0.02))
                bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.009, matrix=Matrix.Translation(c))
            bm.to_mesh(hs); bm.free(); ho = bpy.data.objects.new('hairstars', hs); bpy.context.scene.collection.objects.link(ho); set_mat(ho, MAT['star']); made.append(ho)
        return made
    run(f'christine_{outfit}', body, parts, rig, ps, POSE, extra)

def build_raoul(poses):
    mats()
    m = dict(MALE); m.update({"age": 0.45, "muscle": 0.55, "weight": 0.45, "height": 0.8})
    body, rig, parts = base(m, 'young_caucasian_male', eyes='blue')
    parts.append(add('short02', body, 'Hair', tint=(0.62, 0.48, 0.3, 1)))
    parts.append(add('toigo_male_suit_3', body, tint=(0.35, 0.35, 0.42, 1)))
    parts.append(add('shoes04', body))
    POSE = {
        'hold': {'ik': {'hand_l': ((0.16, -0.4, 1.16), 2, None), 'hand_r': ((-0.16, -0.42, 1.2), 2, None)}},
        'stand': {'ik': {'hand_l': ((0.2, -0.1, 0.92), 2, None), 'hand_r': ((-0.2, -0.1, 0.92), 2, None)}},
    }
    navy = principled('navy', color=(0.03, 0.035, 0.06, 1), rough=0.8, sheen=0.3)
    def extra(pn):
        nk = joint(body, 'joint-neck', True); shl = joint(body, 'joint-l-shoulder', True); ank = joint(body, 'joint-l-ankle', True)
        top = Vector((0.0, nk.y + 0.015, shl.z + 0.02))
        ck = cloak([body] + [p for p in parts if p.name.startswith('toigo')], top, abs(shl.x) + 0.05, 0.15, (top.z - ank.z) * 0.62, 1.8, open_front=1.3, mat=navy, name='cape')
        return [ck]
    run('raoul', body, parts, rig, poses or ['hold'], POSE, extra)

def build_reddeath(poses):
    mats()
    body, rig, parts = base(MALE, 'young_caucasian_male')
    parts.append(add('toigo_male_suit_3', body, mat=MAT['red_velvet']))
    parts.append(add('toigo_gloves_medium', body, mat=MAT['red_velvet']))
    parts.append(add('shoes04', body, mat=MAT['red_velvet']))
    parts.append(add('culturalibre_heroine_mask_1', body, mat=MAT['bone']))
    hat = add('culturalibre_cl_don_quixote_hat', body, mat=MAT['red_velvet']); center_scale(hat, (1.15, 1.15, 1.0)); parts.append(hat)
    POSE = {'spread': {'ik': {'hand_l': ((0.6, -0.3, 1.5), 2, None), 'hand_r': ((-0.6, -0.3, 1.5), 2, None)}}}
    def extra(pn):
        nk = joint(body, 'joint-neck', True); shl = joint(body, 'joint-l-shoulder', True); ank = joint(body, 'joint-l-ankle', True); hd = joint(body, 'joint-head-2', True)
        top = Vector((0.0, nk.y + 0.015, shl.z + 0.02))
        ck = cloak([body] + parts[4:], top, abs(shl.x) + 0.06, 0.16, (top.z - ank.z) * 0.98, 3.2, open_front=1.1, mat=MAT['red_velvet'], name='cloak')
        # plumes curling from the hat
        pl = []
        for k in range(5):
            a = -0.5 + k * 0.25
            c = bpy.data.curves.new(f'plume{k}', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 0.012 - k * 0.001; c.bevel_resolution = 2
            sp = c.splines.new('BEZIER'); sp.bezier_points.add(2)
            pts = [Vector((0.06, hd.y + 0.02, hd.z + 0.02)), Vector((0.16 + k * 0.02, hd.y + 0.08 + a * 0.1, hd.z + 0.16)), Vector((0.3 + k * 0.03, hd.y + 0.18 + a * 0.2, hd.z + 0.08))]
            for bp, pt in zip(sp.bezier_points, pts): bp.co = pt; bp.handle_left_type = bp.handle_right_type = 'AUTO'
            o = bpy.data.objects.new(f'plume{k}', c); bpy.context.scene.collection.objects.link(o); c.materials.append(MAT['red_velvet'] if k % 2 else MAT['gold']); pl.append(o)
        return [ck] + pl
    run('reddeath', body, parts, rig, ['spread'], POSE, extra)

def build_dancer(poses):
    mats()
    sex = POSES[0] if POSES else 'm'
    if sex == 'm':
        body, rig, parts = base(MALE, 'young_caucasian_male')
        parts.append(add('short02', body, 'Hair', tint=(0.15, 0.1, 0.07, 1)))
        parts.append(add('male_elegantsuit01', body, tint=(0.12, 0.12, 0.13, 1)))
        parts.append(add('shoes04', body))
        parts.append(add('culturalibre_hero_mask_2', body, mat=MAT['gold']))
        POSE = {'waltz': {'ik': {'hand_r': ((-0.38, -0.32, 1.38), 2, None), 'hand_l': ((0.08, -0.36, 1.15), 2, None)}}}
        run('dancer_m', body, parts, rig, ['waltz'], POSE)
    else:
        body, rig, parts = base(FEMALE, 'young_caucasian_female', eyes='brown', brows='eyebrow010', lashes='eyelashes02')
        parts.append(add('elvs_50s_updo', body, 'Hair', tint=(0.35, 0.22, 0.12, 1)))
        parts.append(add('toigo_bodice_dress_with_lace_ruffle_skirt', body, mat=MAT['white_silk']))
        parts.append(add('culturalibre_hero_mask_2', body, mat=MAT['gold']))
        POSE = {'waltz': {'ik': {'hand_l': ((0.36, -0.3, 1.36), 2, None), 'hand_r': ((-0.12, -0.34, 1.32), 2, None)}}}
        def extra(pn):
            hip = joint(body, 'joint-pelvis', True); sp = joint(body, 'joint-spine-3', True)
            return skirt_bell(Vector((0, hip.y, (hip.z + sp.z) / 2 + 0.03)), 0.55, MAT['white_silk'], tiers=True)
        run('dancer_f', body, parts, rig, ['waltz'], POSE, extra)

def build_mask_only(poses):
    """The hero mask on its own, centred, for close-ups and the title screen."""
    mats()
    body, rig, parts = base(MALE, 'young_caucasian_male')
    mk = half_mask(body, rig)
    E = joint(body, 'joint-r-eye')
    bpy.context.view_layer.objects.active = mk; mk.select_set(True)
    mw = mk.matrix_world.copy(); mk.parent = None; mk.matrix_world = mw
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    mk.location = (0.0, -E.y, -E.z); bpy.ops.object.transform_apply(location=True)
    mk.modifiers['sub'].levels = 1
    export(f'{OUT}/mask.glb', [mk])

{'phantom': build_phantom, 'christine': build_christine, 'raoul': build_raoul, 'reddeath': build_reddeath, 'dancer': build_dancer, 'mask': build_mask_only}[CHAR](POSES)
