# Renders the exported car with Blender's path tracer.
#   Blender -b -P studio/render.py -- car.glb place.hdr out.png view [key=value ...]
# car.glb comes from studio/export.mjs. The place is Poly Haven's "Crosswalk" (CC0, https://polyhaven.com/a/crosswalk).
# Car space in millimetres (s back from the bumper, h above the road, z to the driver's side), as in landing/body-shape.js.
import bpy, sys, math, numpy as np
from mathutils import Vector
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from finish import Nodes, dress
A = sys.argv[sys.argv.index('--') + 1:]
glb, hdr, out, view = A[:4]
opt = dict(a.split('=', 1) for a in A[4:])
num = lambda k, d: float(opt.get(k, d))
VIEWS = {
    'cl_lamp': dict(at=(-1050, 900, -1750), to=(260, 560, -600), fov=24, u=.10, stop=16, focus=(230, 600, -560)),
    'cl_tail': dict(at=(6100, 860, -900), to=(4600, 700, -520), fov=24, u=.10, stop=16, focus=(4560, 760, -600)),
    'cl_wheel': dict(at=(3300, 520, -2700), to=(3640, 330, -850), fov=26, u=.10, stop=16, focus=(3645, 304, -830)),
    'cl_flank': dict(at=(5900, 1000, -2600), to=(4000, 720, -780), fov=26, u=.10, stop=16, focus=(4000, 720, -820)),
    'cl_flankL': dict(at=(5900, 1000, 2700), to=(3950, 720, 780), fov=26, u=.86, stop=16, focus=(4000, 720, 820)),
    'cl_door': dict(at=(2300, 900, 330), to=(1880, 800, 740), fov=48, u=.33, stop=16, focus=(1800, 790, 730), sun=.4, ev=4.6, look='AgX - Medium High Contrast'),
    'cl_dash': dict(at=(2560, 1240, -330), to=(1690, 780, 60), fov=52, u=.13, stop=16, focus=(1790, 850, 100), sun=.4, ev=4.6, look='AgX - Medium High Contrast'),
    'cl_knob': dict(at=(2420, 900, 200), to=(1960, 590, 0), fov=34, u=.13, stop=11, focus=(1953, 640, 10), sun=.4, ev=4.6, look='AgX - Medium High Contrast'),
    'cl_seat': dict(at=(1500, 1230, 1500), to=(2520, 700, 100), fov=44, u=.4, stop=16, focus=(2400, 700, 300), sun=.6, ev=3.8, look='AgX - Medium High Contrast'),
    'lampclose': dict(at=(-900, 800, -1500), to=(230, 600, -560), fov=22, u=.10, stop=16, focus=(230, 600, -560)),
    'mirrors': dict(at=(2470, 1168, 370), to=(1850, 1130, 420), fov=62, u=.13, stop=16, focus=(1750, 940, 370), sun=.4, ev=4.6, look='AgX - Medium High Contrast'),
    'pillar': dict(at=(2470, 1168, 370), to=(1650, 1150, 830), fov=50, u=.0, stop=16, focus=(1750, 1000, 700), sun=.4, ev=4.6, look='AgX - Medium High Contrast'),
    'cowl': dict(at=(500, 1300, -2000), to=(1420, 850, -740), fov=20, u=.10, stop=16, focus=(1420, 850, -740)),
    'flank': dict(at=(1100, 800, -2600), to=(1700, 600, -830), fov=26, u=.10, stop=16, focus=(1700, 600, -830)),
    'seam': dict(at=(500, 900, -3500), to=(1500, 650, -800), fov=16, u=.10, stop=16, focus=(1400, 650, -800)),
    'match': dict(at=(-7346, 906, -4727), to=(-4695, 871, -3322), fov=13.84, u=.10, stop=5.6, focus=(700, 500, -800)),
    'front': dict(at=(-3000, 1080, 3300), to=(2050, 600, -100), fov=25, u=.155, stop=5.6, focus=(600, 500, 800)),
    'back': dict(at=(7600, 1050, 3600), to=(2650, 600, 0), fov=26, u=.845, stop=5.6, focus=(4300, 600, 700)),
    'f34': dict(at=(-3300, 1150, 3700), to=(2050, 560, -150), fov=30, u=.86, stop=5.6, focus=(600, 500, 800)),
    'driver': dict(at=(2470, 1168, 370), to=(1300, 830, 340), fov=66, u=.13, stop=16, focus=(1750, 940, 370), sun=.4, ev=4.6, look='AgX - Medium High Contrast'),
    'cabin': dict(at=(2700, 1230, 40), to=(1500, 860, 150), fov=60, u=.13, stop=16, focus=(1750, 900, 100), sun=.4, ev=4.6, look='AgX - Medium High Contrast'),
    'rearclose': dict(at=(6300, 950, -2300), to=(4450, 650, -350), fov=22, u=.10, stop=11, focus=(4500, 650, -500)),
    'profile': dict(at=(2350, 950, -9500), to=(2350, 660, 0), fov=20, u=.2, stop=5.6, focus=(2350, 660, -840)),
    'corner': dict(at=(-300, 900, 1500), to=(330, 640, 700), fov=24, u=.86, stop=16, focus=(300, 640, 700)),
}
V = VIEWS[view]
P = lambda s, h, z: Vector(((s - 800) / 1000, -(z - 130) / 1000, (h - 330) / 1000))

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=glb)

dress(bpy.data.materials)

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
pos = N('NewGeometry').outputs['Position']; inside = 'sun' in V; eye = cam_at if inside else Vector((1.5, 0, -.33 + num('tall', 1.7))) # from the seat the photo is seen from its own point, so nothing in it leans
d = N('VectorMath', {0: pos, 1: eye}, operation='SUBTRACT'); d = N('Mapping', {0: d.outputs[0], 'Rotation': (0, 0, turn)}); t = N('TexEnvironment', {0: d.outputs[0]}); t.image = img
al = N('VectorMath', {0: t.outputs[0], 'Scale': num('albedo', .5)}, operation='SCALE')
fine = N('TexNoise', {'Vector': pos, 'Scale': 260., 'Detail': 4.}); grit = N('MapRange', {0: fine.outputs[0], 1: .3, 2: .7, 3: .72, 4: 1.28}); al = N('VectorMath', {0: al.outputs[0], 'Scale': grit.outputs[0]}, operation='SCALE')
bs = N('BsdfPrincipled', {'Base Color': al.outputs[0], 'Roughness': .9, 'Normal': N('Bump', {'Height': fine.outputs[0], 'Strength': .6, 'Distance': .003}).outputs[0]}); far = N('VectorMath', {0: pos, 1: (1.5, 0, -.33)}, operation='DISTANCE'); k = N('MapRange', {0: far.outputs['Value'], 1: 9., 2: 24.}, interpolation_type='SMOOTHSTEP')
N('OutputMaterial', {'Surface': N('MixShader', {0: k.outputs[0], 1: bs.outputs[0], 2: N('Emission', {0: t.outputs[0]}).outputs[0]}).outputs[0]})

# the floor pan closes the gaps between the parts underneath, so no sun leaks through the car's shadow
for long, wide, z, deep in ((4.1, 1.52, -.06, .1), (4.26, 1.1, -.06, .1), (4.5, 1.2, -.135, .01)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(1.55, .13, z)); pan = bpy.context.object; pan.scale = (long, wide, deep)
    for q in ('camera', 'diffuse', 'glossy', 'transmission'): setattr(pan, 'visible_' + q, False)

# ---------------------------------------------------------------- camera and render
cam = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o); sc.camera = o
o.location = cam_at; o.rotation_euler = fwd.to_track_quat('-Z', 'Y').to_euler(); cam.clip_start = .02; cam.clip_end = 500
W, H = int(num('w', 1264)), int(num('h', 711)); cam.sensor_fit = 'VERTICAL'; cam.angle_y = math.radians(num('fov', V['fov']))
cam.dof.use_dof = True; cam.dof.focus_distance = (P(*V['focus']) - cam_at).dot(fwd); cam.dof.aperture_fstop = num('stop', V['stop'])
r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = W, H; r.filepath = out; r.image_settings.file_format = 'PNG' if out.endswith('png') else 'JPEG'; r.image_settings.quality = 94
pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(x, 'use', x.type == 'METAL') for x in pr.devices]
c = sc.cycles; c.device = 'GPU'; c.samples = int(num('spp', 96)); c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 14; c.transparent_max_bounces = 24; c.sample_clamp_indirect = 8; c.caustics_reflective = False; c.caustics_refractive = False; c.blur_glossy = .4
sc.view_settings.view_transform = opt.get('tone', 'AgX'); sc.view_settings.look = opt.get('look', V.get('look', 'AgX - Punchy')); sc.view_settings.exposure = num('ev', V.get('ev', 2.3))
if 'sun' in V: sc.view_settings.use_white_balance = True; sc.view_settings.white_balance_temperature = num('kelvin', 7600) # a camera indoors corrects for the blue of the sky
bpy.ops.render.render(write_still=True)
from lens import develop
develop(out, W, H, num('film', 1))
if opt.get('save'): bpy.ops.wm.save_as_mainfile(filepath=opt['save'])
