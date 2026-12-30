# Renders the exported car with Blender's path tracer.
#   Blender -b -P studio/render.py -- car.glb place.hdr out.png view [key=value ...]
# car.glb comes from studio/export.mjs. The place is Poly Haven's "Crosswalk" (CC0, https://polyhaven.com/a/crosswalk).
# Car space in millimetres (s back from the bumper, h above the road, z to the driver's side), as in landing/body-shape.js.
import bpy, sys, math, numpy as np
from mathutils import Vector, Matrix
A = sys.argv[sys.argv.index('--') + 1:]
glb, hdr, out, view = A[:4]
opt = dict(a.split('=', 1) for a in A[4:])
num = lambda k, d: float(opt.get(k, d))
VIEWS = {
    'lampclose': dict(at=(-900, 800, -1500), to=(230, 600, -560), fov=22, u=.10, stop=16, focus=(230, 600, -560)),
    'mirrors': dict(at=(2470, 1168, 370), to=(1850, 1130, 420), fov=62, u=.13, stop=16, focus=(1750, 940, 370), sun=.4, ev=3.2, look='AgX - Base Contrast'),
    'pillar': dict(at=(2470, 1168, 370), to=(1650, 1150, 830), fov=50, u=.0, stop=16, focus=(1750, 1000, 700), sun=.4, ev=3.2, look='AgX - Base Contrast'),
    'cowl': dict(at=(500, 1300, -2000), to=(1420, 850, -740), fov=20, u=.10, stop=16, focus=(1420, 850, -740)),
    'flank': dict(at=(1100, 800, -2600), to=(1700, 600, -830), fov=26, u=.10, stop=16, focus=(1700, 600, -830)),
    'seam': dict(at=(500, 900, -3500), to=(1500, 650, -800), fov=16, u=.10, stop=16, focus=(1400, 650, -800)),
    'match': dict(at=(-7346, 906, -4727), to=(-4695, 871, -3322), fov=13.84, u=.10, stop=5.6, focus=(700, 500, -800)),
    'front': dict(at=(-3000, 1080, 3300), to=(2050, 600, -100), fov=25, u=.155, ev=1.1, stop=5.6, focus=(600, 500, 800)),
    'back': dict(at=(7600, 1050, 3600), to=(2650, 600, 0), fov=26, u=.845, ev=1.3, stop=5.6, focus=(4300, 600, 700)),
    'f34': dict(at=(-3300, 1150, 3700), to=(2050, 560, -150), fov=30, u=.86, stop=5.6, focus=(600, 500, 800)),
    'driver': dict(at=(2470, 1168, 370), to=(1300, 830, 340), fov=66, u=.13, stop=16, focus=(1750, 940, 370), sun=.4, ev=3.2, look='AgX - Base Contrast'),
    'cabin': dict(at=(2700, 1230, 40), to=(1500, 860, 150), fov=60, u=.13, stop=16, focus=(1750, 900, 100), sun=.4, ev=3.2, look='AgX - Base Contrast'),
    'rearclose': dict(at=(6300, 950, -2300), to=(4450, 650, -350), fov=22, u=.10, stop=11, focus=(4500, 650, -500)),
    'profile': dict(at=(2350, 950, -9500), to=(2350, 660, 0), fov=20, u=.2, stop=5.6, focus=(2350, 660, -840)),
    'corner': dict(at=(-300, 900, 1500), to=(330, 640, 700), fov=24, u=.86, stop=16, focus=(300, 640, 700)),
}
V = VIEWS[view]
P = lambda s, h, z: Vector(((s - 800) / 1000, -(z - 130) / 1000, (h - 330) / 1000))

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=glb)

# ---------------------------------------------------------------- materials
class Nodes:
    def __init__(self, m):
        self.t = m.node_tree if hasattr(m, 'node_tree') else m
        self.t.nodes.clear()
    def __call__(self, kind, inputs={}, **props):
        n = self.t.nodes.new('ShaderNode' + kind)
        for k, v in props.items(): setattr(n, k, v)
        for k, v in inputs.items():
            if isinstance(v, bpy.types.NodeSocket): self.t.links.new(v, n.inputs[k])
            else: n.inputs[k].default_value = v
        return n
def rgb(h, a=1): # sRGB hex to linear
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (a,)

def principled(m, color, rough, metal=0, bump=None, **more):
    N = Nodes(m); q = {'Base Color': color, 'Roughness': rough, 'Metallic': metal}
    q.update({k.replace('_', ' '): v for k, v in more.items()})
    if bump: q['Normal'] = bump(N)
    b = N('BsdfPrincipled', q); N('OutputMaterial', {'Surface': b.outputs[0]}); return N, b
def grain(scale, depth, detail=2):
    def f(N):
        c = N('TexCoord'); t = N('TexVoronoi', {'Vector': c.outputs['Object'], 'Scale': scale}, feature='SMOOTH_F1'); n = N('TexNoise', {'Vector': c.outputs['Object'], 'Scale': scale * .7, 'Detail': detail})
        s = N('Math', {0: t.outputs['Distance'], 1: n.outputs[0]}, operation='ADD')
        return N('Bump', {'Height': s.outputs[0], 'Strength': 1, 'Distance': depth}).outputs[0]
    return f
def flutes(axis, pitch, depth):
    def f(N):
        c = N('TexCoord'); x = N('SeparateXYZ', {0: c.outputs['Object']}); s = N('Math', {0: x.outputs[axis], 1: 2 * math.pi / pitch}, operation='MULTIPLY')
        return N('Bump', {'Height': N('Math', {0: s.outputs[0]}, operation='SINE').outputs[0], 'Strength': 1, 'Distance': depth}).outputs[0]
    return f
def through(N, shader, tint):
    """light and shadow rays pass a pane, so what is behind it is lit without hunting for caustics"""
    lp = N('LightPath'); k = N('Math', {0: lp.outputs['Is Shadow Ray'], 1: lp.outputs['Is Diffuse Ray']}, operation='MAXIMUM')
    return N('MixShader', {0: k.outputs[0], 1: shader, 2: N('BsdfTransparent', {0: tint}).outputs[0]}).outputs[0]

def paint(m):
    N = Nodes(m); c = N('TexCoord'); v = N('TexVoronoi', {'Vector': c.outputs['Object'], 'Scale': 1500.}); w = N('TexWhiteNoise', {0: v.outputs['Position']}, noise_dimensions='3D')
    geo = N('NewGeometry'); lean = N('VectorMath', {0: w.outputs['Color'], 1: (.5, .5, .5)}, operation='SUBTRACT'); lean = N('VectorMath', {0: lean.outputs[0], 'Scale': num('flake', .22)}, operation='SCALE')
    n = N('VectorMath', {0: geo.outputs['Normal'], 1: lean.outputs[0]}, operation='ADD'); n = N('VectorMath', {0: n.outputs[0]}, operation='NORMALIZE')
    # a trace of orange peel in the lacquer
    peel = N('Bump', {'Height': N('TexNoise', {'Vector': c.outputs['Object'], 'Scale': 420., 'Detail': 0.}).outputs[0], 'Strength': 1, 'Distance': .0000035})
    lw = N('LayerWeight', {0: .35}); col = N('Mix', {0: lw.outputs['Facing'], 6: rgb(opt.get('paint', '6f0b2a')), 7: rgb(opt.get('edge', '2a0414'))}, data_type='RGBA')
    b = N('BsdfPrincipled', {'Base Color': col.outputs[2], 'Metallic': num('metal', .75), 'Roughness': .36, 'Normal': n.outputs[0], 'Coat Weight': 1, 'Coat Roughness': .012, 'Coat IOR': 1.5, 'Coat Normal': peel.outputs[0]})
    N('OutputMaterial', {'Surface': b.outputs[0]})
def pane(m, tint=(.93, .955, .945, 1), bump=None):
    N = Nodes(m); ior = N('MapRange', {0: N('NewGeometry').outputs['Backfacing'], 3: 1.52, 4: 1 / 1.52}); fr = N('Fresnel', {'IOR': ior.outputs[0], **({'Normal': bump(N)} if bump else {})}); two = N('Math', {0: fr.outputs[0], 1: 1.}, operation='MULTIPLY', use_clamp=True)
    g = N('BsdfAnisotropic', {'Color': (1, 1, 1, 1), 'Roughness': .0}); mix = N('MixShader', {0: two.outputs[0], 1: N('BsdfTransparent', {0: tint}).outputs[0], 2: g.outputs[0]})
    N('OutputMaterial', {'Surface': through(N, mix.outputs[0], tint)})
def lens(m, tint, bump, rough=.0):
    N = Nodes(m); b = N('BsdfGlass', {'Color': tint, 'Roughness': rough, 'IOR': 1.49, 'Normal': bump(N)}); N('OutputMaterial', {'Surface': through(N, b.outputs[0], tint)})
def lit_plastic(m, color, glow, bump):
    N = Nodes(m); n = bump(N); b = N('BsdfPrincipled', {'Base Color': color, 'Roughness': .08, 'Normal': n, 'Subsurface Weight': 0, 'Transmission Weight': .55, 'IOR': 1.49, 'Coat Weight': 1, 'Coat Roughness': .02}); N('OutputMaterial', {'Surface': through(N, b.outputs[0], glow)})
def cloth(m, color, scale):
    def b(N):
        c = N('TexCoord'); n = N('TexNoise', {'Vector': c.outputs['Object'], 'Scale': scale, 'Detail': 3.}); return N('Bump', {'Height': n.outputs[0], 'Strength': .8, 'Distance': .0006}).outputs[0]
    principled(m, color, .95, 0, b, Sheen_Weight=.5, Sheen_Roughness=.4)

MAT = {
    '5a0a20': paint, '06100d': pane, '0b0d0e': lambda m: pane(m, (.985, .99, .99, 1), flutes(1, .0145, .0005)),
    'P0b0d0e': lambda m: principled(m, rgb('08090a'), .05, 0, Coat_Weight=1.), 'dfe3e5': lambda m: principled(m, (.88, .89, .90, 1), .07, 1),
    'Pe0560a': lambda m: lit_plastic(m, (.95, .22, .01, 1), (.95, .35, .05, 1), flutes(1, .0055, .0004)), 'P9c0a14': lambda m: lit_plastic(m, (.62, .008, .012, 1), (.7, .03, .03, 1), flutes(1, .0055, .0004)),
    'c4cacc': lambda m: principled(m, (.82, .84, .85, 1), .0, 1), 'e6e8ea': lambda m: principled(m, (.80, .81, .82, 1), .06, 1), 'c6c9cd': lambda m: principled(m, (.62, .63, .64, 1), .16, 1),
    'c9c4ba': lambda m: principled(m, rgb('b9b7b0'), .32, .85, Coat_Weight=.6, Coat_Roughness=.08), '26272a': lambda m: principled(m, rgb('1a1a1b'), .72, 0, grain(900, .0002)),
    '202225': lambda m: principled(m, rgb('151617'), .42, 0, grain(1400, .00006)), '0c0d0e': lambda m: principled(m, rgb('0a0a0b'), .55), '34373a': lambda m: principled(m, rgb('232425'), .7),
    '27282b': lambda m: principled(m, rgb('1b1c1e'), .5, 0, grain(700, .00016)), '414346': lambda m: principled(m, rgb('303236'), .62, 0, grain(620, .00018)), '484a4e': lambda m: principled(m, rgb('34363a'), .6, 0, grain(620, .00018)),
    '74767a': lambda m: principled(m, rgb('6e7073'), .8, 0, grain(700, .0001)), 'a9aaab': lambda m: cloth(m, rgb('a5a5a3'), 900), '7f8288': lambda m: cloth(m, rgb('7f8186'), 1400), '8f9298': lambda m: cloth(m, rgb('8f9196'), 1400),
    '3b3d41': lambda m: cloth(m, rgb('36383b'), 900), '43454a': lambda m: cloth(m, rgb('3d3f43'), 900), 'dcdcd8': lambda m: principled(m, rgb('dcdcd8'), .4),
}
for m in list(bpy.data.materials):
    key = m.name.split('_')[-1].split('.')[0]; f = MAT.get(('P' if 'Physical' in m.name else '') + key) or MAT.get(key)
    m.use_nodes = True
    if f: f(m)

# ---------------------------------------------------------------- the place
img = bpy.data.images.load(hdr); w, h = img.size
px = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(px); lum = px.reshape(h, w, 4)[:, :, :3].mean(2); j, i = np.unravel_index(lum.argmax(), lum.shape)
haze = num('sun', V.get('sun', 1))
if haze < 1: hot = lum > 40; px.reshape(h, w, 4)[hot, :3] *= haze; img.pixels.foreach_set(px); img.update()
print('SUN u %.3f elevation %.1f peak %.0f' % (i / w, (j / h - .5) * 180, lum.max()))
cam_at, cam_to = P(*V['at']), P(*V['to']); fwd = (cam_to - cam_at).normalized()
u = num('u', V['u']); turn = -(u - .5) * 2 * math.pi - math.atan2(fwd.y, fwd.x)
wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; N = Nodes(wd)
v = N('Mapping', {0: N('TexCoord').outputs['Generated'], 'Rotation': (0, 0, turn)}); e = N('TexEnvironment', {0: v.outputs[0]}); e.image = img
N('OutputWorld', {'Surface': N('Background', {0: e.outputs[0], 1: 1.}).outputs[0]}); wd.cycles.sampling_method = 'MANUAL'; wd.cycles.sample_map_resolution = 4096

# the photographed road, laid flat under the car: it takes the car's shadow close by and is the photo itself further off
bpy.ops.mesh.primitive_circle_add(vertices=128, radius=60, fill_type='NGON', location=(1.5, 0, -.33)); road = bpy.context.object
m = bpy.data.materials.new('road'); m.use_nodes = True; road.data.materials.append(m); N = Nodes(m)
pos = N('NewGeometry').outputs['Position']; eye = Vector((1.5, 0, -.33 + num('tall', 1.7)))
d = N('VectorMath', {0: pos, 1: eye}, operation='SUBTRACT'); d = N('Mapping', {0: d.outputs[0], 'Rotation': (0, 0, turn)}); t = N('TexEnvironment', {0: d.outputs[0]}); t.image = img
al = N('VectorMath', {0: t.outputs[0], 'Scale': num('albedo', .5)}, operation='SCALE')
fine = N('TexNoise', {'Vector': pos, 'Scale': 260., 'Detail': 4.}); grit = N('MapRange', {0: fine.outputs[0], 1: .3, 2: .7, 3: .72, 4: 1.28}); al = N('VectorMath', {0: al.outputs[0], 'Scale': grit.outputs[0]}, operation='SCALE')
bs = N('BsdfPrincipled', {'Base Color': al.outputs[0], 'Roughness': .9, 'Normal': N('Bump', {'Height': fine.outputs[0], 'Strength': .6, 'Distance': .003}).outputs[0]}); far = N('VectorMath', {0: pos, 1: (1.5, 0, -.33)}, operation='DISTANCE'); k = N('MapRange', {0: far.outputs['Value'], 1: 9., 2: 24.}, interpolation_type='SMOOTHSTEP')
N('OutputMaterial', {'Surface': N('MixShader', {0: k.outputs[0], 1: bs.outputs[0], 2: N('Emission', {0: t.outputs[0]}).outputs[0]}).outputs[0]})

# ---------------------------------------------------------------- camera and render
cam = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o); sc.camera = o
o.location = cam_at; o.rotation_euler = fwd.to_track_quat('-Z', 'Y').to_euler(); cam.clip_start = .02; cam.clip_end = 500
W, H = int(num('w', 1264)), int(num('h', 711)); cam.sensor_fit = 'VERTICAL'; cam.angle_y = math.radians(num('fov', V['fov']))
cam.dof.use_dof = True; cam.dof.focus_distance = (P(*V['focus']) - cam_at).dot(fwd); cam.dof.aperture_fstop = num('stop', V['stop'])
r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = W, H; r.filepath = out; r.image_settings.file_format = 'PNG' if out.endswith('png') else 'JPEG'; r.image_settings.quality = 94
pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(x, 'use', x.type == 'METAL') for x in pr.devices]
c = sc.cycles; c.device = 'GPU'; c.samples = int(num('spp', 96)); c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 14; c.transparent_max_bounces = 24; c.sample_clamp_indirect = 8; c.caustics_reflective = False; c.caustics_refractive = False; c.blur_glossy = .4
sc.view_settings.view_transform = opt.get('tone', 'AgX'); sc.view_settings.look = opt.get('look', V.get('look', 'AgX - Medium High Contrast')); sc.view_settings.exposure = num('ev', V.get('ev', 0))
bpy.ops.render.render(write_still=True)
if opt.get('save'): bpy.ops.wm.save_as_mainfile(filepath=opt['save'])
