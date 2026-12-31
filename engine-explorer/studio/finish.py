# What the car is made of, for Blender: metallic paint with road dust, grained vinyl, knitted cloth, carpet, lamp glass.
# Everything is worked out from positions, so there are no pictures to wrap around the parts.
# The exported parts are modelled in millimetres and shrunk by a thousand, so `made` brings them back to metres:
# every size below (cells per metre, depths) is a real size on the car.
import math
import bpy


class Nodes:
    """N('Kind', {input: value or socket}, property=value) adds a shader node and wires it up"""
    def __init__(self, m):
        self.t = m.node_tree if hasattr(m, 'node_tree') else m
        self.t.nodes.clear()
        self.known = {}

    def __call__(self, kind, inputs={}, **props):
        n = self.t.nodes.new('ShaderNode' + kind)
        for k, v in props.items(): setattr(n, k, v)
        for k, v in inputs.items():
            if isinstance(v, bpy.types.NodeSocket): self.t.links.new(v, n.inputs[k])
            else: n.inputs[k].default_value = v
        return n

    def math(self, op, a, b=0., clamp=False): return self('Math', {0: a, 1: b}, operation=op, use_clamp=clamp).outputs[0]
    def add(self, a, b): return self.math('ADD', a, b)
    def mul(self, a, b): return self.math('MULTIPLY', a, b)
    def step(self, x, lo, hi, a=0., b=1.): return self('MapRange', {0: x, 1: lo, 2: hi, 3: a, 4: b}, interpolation_type='SMOOTHSTEP').outputs[0]
    def color(self, k, a, b): return self('Mix', {0: k, 6: a, 7: b}, data_type='RGBA').outputs[2]
    def mix(self, k, a, b): return self('MixShader', {0: k, 1: a, 2: b}).outputs[0]
    def bump(self, height, depth, normal=None): return self('Bump', {'Height': height, 'Strength': 1., 'Distance': depth, **({'Normal': normal} if normal else {})}).outputs[0]
    def out(self, shader): self('OutputMaterial', {'Surface': shader})

    @property
    def made(self):
        """where a point is on its own part, in metres"""
        if 'made' not in self.known: self.known['made'] = self('VectorMath', {0: self('TexCoord').outputs['Object'], 'Scale': .001}, operation='SCALE').outputs[0]
        return self.known['made']

    @property
    def height(self):
        """height above the road, in metres"""
        if 'height' not in self.known: self.known['height'] = self.add(self('SeparateXYZ', {0: self('NewGeometry').outputs['Position']}).outputs[2], .33)
        return self.known['height']

    def noise(self, scale, detail=2., rough=.5): return self('TexNoise', {'Vector': self.made, 'Scale': scale, 'Detail': detail, 'Roughness': rough}).outputs[0]
    def cells(self, scale, feature='F1', vector=None): return self('TexVoronoi', {'Vector': vector or self.made, 'Scale': scale}, feature=feature)
    def axis(self, i): return self('SeparateXYZ', {0: self.made}).outputs[i]


def rgb(h, a=1):
    """sRGB hex to linear"""
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c) + (a,)


# ---------------------------------------------------------------- what the road leaves behind
def dusty(N, shader, much=1.):
    """a film of dust, thickest low down and patchy like the real thing"""
    low = N.step(N.height, .15, .95, 1., .0); patch = N.step(N.noise(7., 5., .65), .3, .75, .25, 1.)
    k = N.math('ADD', N.mul(N.mul(N.mul(low, low), patch), .085 * much), .004 * much, clamp=True)
    return N.mix(k, shader, N('BsdfDiffuse', {0: rgb('8d8273')}).outputs[0])


def paint(m, base='6a0a2c', edge='28040f'):
    N = Nodes(m); geo = N('NewGeometry')
    flake = N('TexWhiteNoise', {0: N.cells(2400.).outputs['Position']}, noise_dimensions='3D').outputs['Color']
    lean = N('VectorMath', {0: N('VectorMath', {0: flake, 1: (.5, .5, .5)}, operation='SUBTRACT').outputs[0], 'Scale': .15}, operation='SCALE').outputs[0]
    n = N('VectorMath', {0: N('VectorMath', {0: geo.outputs['Normal'], 1: lean}, operation='ADD').outputs[0]}, operation='NORMALIZE').outputs[0]
    facing = N('LayerWeight', {0: .35}).outputs['Facing']; col = N.color(facing, rgb(base), rgb(edge))
    # stone chips on the nose
    chip = N.cells(75.); rare = N.math('GREATER_THAN', N('SeparateColor', {0: chip.outputs['Color']}).outputs[0], .985); dot = N.step(chip.outputs['Distance'], .05, .09, 1., 0.); x = N('SeparateXYZ', {0: geo.outputs['Position']}).outputs[0]
    col = N.color(N.mul(N.mul(rare, dot), N.step(x, -.62, -.30, 1., 0.)), col, rgb('a89c94'))
    # the lacquer: orange peel, wash swirls, and dried drops on what faces up
    peel = N.bump(N.noise(150., 0.), .000012); ring = N.cells(70.); r = N.math('ABSOLUTE', N.add(ring.outputs['Distance'], -.24)); some = N.math('GREATER_THAN', N('SeparateColor', {0: ring.outputs['Color']}).outputs[1], .80)
    up = N.step(N('SeparateXYZ', {0: geo.outputs['Normal']}).outputs[2], .6, .95); drops = N.mul(N.mul(N.step(r, .015, .06, 1., 0.), some), up)
    rough = N.add(N.step(N.noise(9., 4., .7), .35, .75, .012, .034), N.mul(drops, .10))
    b = N('BsdfPrincipled', {'Base Color': col, 'Metallic': .75, 'Roughness': .34, 'Normal': n, 'Coat Weight': 1., 'Coat Roughness': rough, 'Coat IOR': 1.5, 'Coat Normal': peel}).outputs[0]
    N.out(dusty(N, b))


# ---------------------------------------------------------------- the cabin
def hide(m, color, cells=470., depth=.00020, rough=.46, dust=0.):
    """moulded vinyl with a leather grain: raised islands between fine creases"""
    N = Nodes(m); bend = N('TexNoise', {'Vector': N.made, 'Scale': cells * .5, 'Detail': 1.}).outputs['Color']
    p = N('VectorMath', {0: N.made, 1: N('VectorMath', {0: bend, 'Scale': 1.1 / cells}, operation='SCALE').outputs[0]}, operation='ADD').outputs[0]
    big = N.step(N.cells(cells, 'DISTANCE_TO_EDGE', p).outputs[0], 0., .22); small = N.step(N.cells(cells * 2.3, 'DISTANCE_TO_EDGE', p).outputs[0], 0., .2)
    h = N.add(big, N.mul(small, .28)); tone = N.step(N.noise(5., 3.), .3, .7, .90, 1.10); c = N.color(N.step(big, 0., .8), rgb('08090a'), rgb(color))
    c = N('HueSaturation', {'Color': N.color(.72, c, rgb(color)), 'Value': tone}).outputs[0]
    b = N('BsdfPrincipled', {'Base Color': c, 'Roughness': N.add(N.mul(big, -.10), rough + .10), 'Specular IOR Level': .42, 'Normal': N.bump(h, depth)}).outputs[0]
    N.out(dusty(N, b, dust) if dust else b)


def plastic(m, color, rough=.45, cells=1500., depth=.00004, dust=0., **more):
    """hard plastic with the fine pitting of its mould"""
    N = Nodes(m); h = N.add(N.cells(cells, 'SMOOTH_F1').outputs['Distance'], N.noise(cells * .7)); worn = N.step(N.noise(14., 5., .7), .3, .75, rough * .85, rough * 1.12)
    b = N('BsdfPrincipled', {'Base Color': rgb(color), 'Roughness': worn, 'Normal': N.bump(h, depth), **{k.replace('_', ' '): v for k, v in more.items()}}).outputs[0]
    N.out(dusty(N, b, dust) if dust else b)


def cloth(m, light, dark, cells=620., depth=.0006, rib=0.):
    """knitted cloth: every loop has its own shade, some thread runs lighter"""
    N = Nodes(m); q = N.cells(cells); own = N('SeparateColor', {0: q.outputs['Color']}).outputs[0]; loop = N.step(q.outputs['Distance'], .1, .75, 1., 0.)
    slub = N.noise(55., 4., .7); k = N.add(N.add(N.mul(own, .55), N.mul(loop, .30)), N.mul(slub, .35)); h = loop
    if rib: h = N.add(loop, N.mul(N.math('SINE', N.mul(N.axis(1), 2 * math.pi / rib)), .6))
    b = N('BsdfPrincipled', {'Base Color': N.color(N.step(k, .15, 1.0), rgb(dark), rgb(light)), 'Roughness': 1., 'Specular IOR Level': .1, 'Sheen Weight': .35, 'Sheen Roughness': .5, 'Normal': N.bump(h, depth)}).outputs[0]
    N.out(b)


def pile(m, light, dark):
    """tufted carpet with trodden patches"""
    N = Nodes(m); tuft = N.noise(520., 3., .7); lie = N.noise(16., 4., .6); k = N.add(N.mul(tuft, .8), N.mul(lie, .5)); h = N.add(tuft, N.mul(N.cells(300.).outputs['Distance'], .7))
    N.out(N('BsdfPrincipled', {'Base Color': N.color(N.step(k, .42, .92), rgb(dark), rgb(light)), 'Roughness': 1., 'Specular IOR Level': .05, 'Sheen Weight': .3, 'Normal': N.bump(h, .0030)}).outputs[0])


def leather(m, color):
    """the soft skin of the wheel, the knob and the lever's boot"""
    hide(m, color, 780., .00009, .34)


# ---------------------------------------------------------------- glass and lamps
def through(N, shader, tint):
    """light and shadow rays pass a pane, so what is behind it is lit without hunting for caustics"""
    lp = N('LightPath'); return N.mix(N.math('MAXIMUM', lp.outputs['Is Shadow Ray'], lp.outputs['Is Diffuse Ray']), shader, N('BsdfTransparent', {0: tint}).outputs[0])


def mirror_part(N, normal=None):
    """how much a pane reflects, from either side"""
    ior = N('MapRange', {0: N('NewGeometry').outputs['Backfacing'], 3: 1.52, 4: 1 / 1.52}).outputs[0]; return N('Fresnel', {'IOR': ior, **({'Normal': normal} if normal else {})}).outputs[0]


def window(m, tint=(.93, .955, .945, 1)):
    N = Nodes(m); g = N('BsdfAnisotropic', {'Color': (1, 1, 1, 1), 'Roughness': 0.}).outputs[0]; clear = N.mix(mirror_part(N), N('BsdfTransparent', {0: tint}).outputs[0], g)
    film = N.step(N.noise(5., 5., .7), .35, .8, .002, .012); N.out(through(N, N.mix(film, clear, N('BsdfDiffuse', {0: rgb('b5ada0')}).outputs[0]), tint))


def headlamp(m):
    """clear glass with upright flutes in blocks, so the mirror behind breaks up into bands"""
    N = Nodes(m); y = N.axis(1); z = N.axis(2); block = N('TexWhiteNoise', {1: N.math('FLOOR', N.mul(y, 1 / .042))}, noise_dimensions='1D').outputs[0]
    top = N.step(N.height, .632, .640); on = N.math('MAXIMUM', N.mul(top, .9), N.mul(N.math('GREATER_THAN', block, .75), .5)); flute = N.math('SINE', N.mul(y, 2 * math.pi / .0085))
    back = N.step(N('SeparateXYZ', {0: N('NewGeometry').outputs['Position']}).outputs[0], 2.9, 3.); on = N.math('MAXIMUM', on, N.mul(back, 2.5)) # the reversing lamp is fluted all over
    n = N.bump(N.mul(flute, on), .00022); bent = N('BsdfRefraction', {'Color': (.985, .99, .99, 1), 'Roughness': 0., 'IOR': 1.12, 'Normal': n}).outputs[0]
    lens = N.mix(N.math('MINIMUM', on, 1.), N('BsdfTransparent', {0: (.985, .99, .99, 1)}).outputs[0], bent); g = N('BsdfAnisotropic', {'Color': (1, 1, 1, 1), 'Roughness': .015}).outputs[0]
    N.out(through(N, dusty(N, N.mix(mirror_part(N), lens, g), .5), (.985, .99, .99, 1)))


def colored(m, deep, glow, line=.0070):
    """moulded red or amber lens: clear outside, prisms inside, with a groove every few millimetres"""
    N = Nodes(m); y, z = N.axis(1), N.axis(2); wave = lambda v, w: N.math('SINE', N.mul(v, 2 * math.pi / w))
    prism = wave(y, .0060); groove = N.step(N.math('ABSOLUTE', N.add(N.math('FRACT', N.mul(z, 1 / line)), -.5)), .32, .48, 0., 1.)
    inner = N.bump(N.add(prism, N.mul(groove, -1.)), .00040); c = N.color(N.mul(groove, .45), deep, tuple(q * .3 for q in deep[:3]) + (1,))
    body = N('BsdfPrincipled', {'Base Color': c, 'Roughness': .16, 'Normal': inner, 'Transmission Weight': .72, 'IOR': 1.2, 'Coat Weight': 1., 'Coat Roughness': .015, 'Coat IOR': 1.5}).outputs[0]
    N.out(through(N, dusty(N, body, .5), glow))


def polished(m, color, rough, metal=1., facet=None):
    N = Nodes(m); more = {}
    if facet:
        y, z = N.axis(1), N.axis(2); more['Normal'] = N.bump(N.add(N.math('PINGPONG', y, facet), N.mul(N.math('PINGPONG', z, facet * 1.6), .7)), .30)
    N.out(N('BsdfPrincipled', {'Base Color': color, 'Roughness': rough, 'Metallic': metal, **more}).outputs[0])


# ---------------------------------------------------------------- wheels
def alloy(m):
    """machined face under clear lacquer, painted walls in the slots"""
    N = Nodes(m); nz = N.math('ABSOLUTE', N('SeparateXYZ', {0: N('TexCoord').outputs['Normal']}).outputs[1]); face = N.step(nz, .80, .95); x, z = N.axis(0), N.axis(2)
    r = N.math('SQRT', N.add(N.mul(x, x), N.mul(z, z))); turned = N.bump(N.math('SINE', N.mul(r, 2 * math.pi / .0009)), .000010); t = N('Tangent', direction_type='RADIAL', axis='Y').outputs[0]
    c = N.color(face, rgb('8f8e8b'), (.88, .865, .83, 1)); b = N('BsdfPrincipled', {'Base Color': c, 'Metallic': N.step(nz, .8, .95, .5, .86), 'Roughness': N.step(nz, .8, .95, .46, .33), 'Anisotropic': .55, 'Tangent': t, 'Normal': turned, 'Coat Weight': .7, 'Coat Roughness': .06}).outputs[0]
    grime = N.mul(N.mul(N.step(nz, .55, .95, 1., .12), N.step(N.noise(35., 5., .7), .3, .75, .3, 1.)), .34); N.out(N.mix(grime, b, N('BsdfDiffuse', {0: rgb('4c4037')}).outputs[0]))


def tyre(m):
    N = Nodes(m); x, z = N.axis(0), N.axis(2); r = N.math('SQRT', N.add(N.mul(x, x), N.mul(z, z))); fine = N.add(N.mul(N.math('SINE', N.mul(r, 2 * math.pi / .0022)), .35), N.noise(900.))
    used = N.step(r, .286, .300); scuff = N.step(N.noise(30., 6., .7), .35, .75); b = N('BsdfPrincipled', {'Base Color': N.color(used, rgb('151515'), rgb('262523')), 'Roughness': N.add(.62, N.mul(used, .25)), 'Specular IOR Level': .4, 'Normal': N.bump(fine, .00012)}).outputs[0]
    N.out(N.mix(N.mul(scuff, N.add(.07, N.mul(used, .22))), b, N('BsdfDiffuse', {0: rgb('857867')}).outputs[0]))


RED, AMBER = (.62, .008, .014, 1), (.95, .20, .012, 1)
FINISH = {
    '5a0a20': paint, '06100d': window, '0b0d0e': headlamp, 'P0b0d0e': lambda m: plastic(m, '08090a', .05, 90., .000002, Coat_Weight=1.),
    'P9c0a14': lambda m: colored(m, RED, (.7, .03, .03, 1)), 'Pe0560a': lambda m: colored(m, AMBER, (.95, .35, .05, 1), .0098),
    'dfe3e5': lambda m: polished(m, (.94, .95, .95, 1), .11, 1., .021), 'c4cacc': lambda m: polished(m, (.82, .84, .85, 1), .0), 'e6e8ea': lambda m: polished(m, (.80, .81, .82, 1), .06), 'c6c9cd': lambda m: polished(m, (.62, .63, .64, 1), .16),
    'c9c4ba': alloy, '26272a': tyre,
    '202225': lambda m: plastic(m, '121315', .40, 1500., .00005, .6), '0c0d0e': lambda m: plastic(m, '070708', .55), '34373a': lambda m: plastic(m, '1b1c1d', .62, 1100., .00008), '6c7073': lambda m: plastic(m, '55585a', .5),
    '414346': lambda m: hide(m, '232527', 600.), '484a4e': lambda m: hide(m, '2c2e31', 600.), '74767a': lambda m: hide(m, '75767a', 900., .00006, .62), '27282b': lambda m: leather(m, '141516'),
    '7f8288': lambda m: cloth(m, '83868b', '4a4d52', 820., .0004), '8f9298': lambda m: cloth(m, 'b4b1ac', '6f6f70', 820., .00045, .0065), 'a9aaab': lambda m: cloth(m, 'b2b0ab', '8f8d89', 1000., .0003),
    '3b3d41': lambda m: pile(m, '4a4c50', '141517'), '43454a': lambda m: pile(m, '53555a', '17181a'), 'dcdcd8': lambda m: plastic(m, 'dcdcd8', .35, 1500., .00001),
}


def dress(materials):
    for m in list(materials):
        key = m.name.split('_')[-1].split('.')[0]; f = FINISH.get(('P' if 'Physical' in m.name else '') + key) or FINISH.get(key); m.use_nodes = True
        if f: f(m)
