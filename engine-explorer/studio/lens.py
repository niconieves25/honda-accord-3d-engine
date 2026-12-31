# What a real lens and sensor add to a finished render: a soft glow round bright spots, darker corners, a hair of
# colour fringing towards the edges, and grain that is strongest in the mid tones.
import bpy
import numpy as np


def blur(a, r):
    """three box blurs, close to a Gaussian"""
    for _ in range(3):
        for ax in (0, 1):
            pad = [(0, 0)] * a.ndim; pad[ax] = (r + 1, r); c = np.cumsum(np.pad(a, pad, mode='edge'), axis=ax, dtype=np.float64)
            hi = np.take(c, range(2 * r + 1, c.shape[ax]), axis=ax); lo = np.take(c, range(0, c.shape[ax] - 2 * r - 1), axis=ax); a = ((hi - lo) / (2 * r + 1)).astype(np.float32)
    return a


def develop(path, w, h, much=1.):
    if not much: return
    img = bpy.data.images.load(path, check_existing=False); px = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(px); a = px.reshape(h, w, 4)[:, :, :3].copy(); k = w / 2560
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); u, v = (x - w / 2) / (w / 2), (y - h / 2) / (w / 2); d = u * u + v * v
    for c, s in ((0, .00035), (2, -.00035)): # fringing
        xi = np.clip((x + u * d * s * w * much).round(), 0, w - 1).astype(int); yi = np.clip((y + v * d * s * w * much).round(), 0, h - 1).astype(int); a[:, :, c] = a[yi, xi, c]
    lum = a.mean(2, keepdims=True); hot = a * np.clip((lum - .80) / .2, 0, 1) ** 2; glow = blur(hot, max(1, int(5 * k))) * .6 + blur(hot, max(1, int(28 * k))) * .4
    a = 1 - (1 - np.clip(a, 0, 1)) * (1 - .14 * much * glow); a *= 1 - .13 * much * np.clip(d, 0, 1.4)[:, :, None]
    rng = np.random.default_rng(7); n = rng.normal(0, 1, (h, w)).astype(np.float32); n = n * .55 + blur(rng.normal(0, 1, (h, w)).astype(np.float32), 1) * 1.4; tint = rng.normal(0, .25, (h, w, 3)).astype(np.float32)
    a = np.clip(a, 0, 1); a = a + (a * a * (3 - 2 * a) - a) * .55 * much; lum = a.mean(2, keepdims=True); a = lum + (a - lum) * (1 + .10 * much) # the print's own contrast
    a += (n[:, :, None] + tint) * .011 * much * (.35 + 2.6 * lum * (1 - lum)); px.reshape(h, w, 4)[:, :, :3] = np.clip(a, 0, 1)
    img.pixels.foreach_set(px); img.update(); img.filepath_raw = path; img.file_format = 'PNG' if path.endswith('png') else 'JPEG'; bpy.context.scene.render.image_settings.quality = 95; img.save(quality=95)
